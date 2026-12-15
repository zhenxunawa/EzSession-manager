/**
 * session-manager host entry.
 *
 * Public surfaces:
 *  - `sessionManager` Cordis service with batch archive / unarchive / trash / restore / purge.
 *  - Typert remote invocations under `remote.sessionManager` for the Web UI.
 *  - Four Agent tools (`session_manager_*`); Agent deletion waits for a UI confirmation.
 *
 * Only Node built-ins are imported so the bundle does not depend on the profile
 * exposing `@deepseek-ai/*` packages.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { randomUUID } from 'node:crypto'

export const name = 'dsh-session-archive-manager'
export const inject = ['tools', 'sessionController', 'sessionPersistence', 'workspaceRegistry', 'typert']

const PACKAGE = 'dsh-session-archive-manager'
const NS = 'sessionManager'
const CONFIRM_TIMEOUT_MS = 180_000
const DELETE_CONFIRM_TIMEOUT_MS = 180_000

function dshHome() {
  return process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
}

function trashRoot() {
  return path.join(dshHome(), 'session-manager-trash')
}

async function exists(target) {
  try {
    await fs.access(target)
    return true
  } catch {
    return false
  }
}

function workspaceTableOf(registry) {
  if (!registry) return undefined
  try {
    return registry.table ?? (typeof registry.requireTable === 'function' ? registry.requireTable() : undefined)
  } catch {
    return undefined
  }
}

function errMsg(error) {
  return error instanceof Error ? error.message : String(error)
}

function normalizePath(value) {
  return String(value ?? '')
    .replace(/\\/g, '/')
    .replace(/\/+$/, '')
    .toLowerCase()
}

function titleOf(session) {
  const candidates = [
    session?.projections?.values?.title,
    session?.title,
  ]
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim() !== '') return candidate.trim()
  }
  return '未命名会话'
}

function normalizeIds(input) {
  const list = Array.isArray(input) ? input : []
  const out = []
  const seen = new Set()
  for (const raw of list) {
    if (typeof raw !== 'string') continue
    const id = raw.trim()
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  return out
}

function codec(name) {
  return {
    mode: 'strict',
    typeSymbol: `${PACKAGE}#${name}`,
    create() {
      return { parse(value) { return value } }
    },
  }
}

function invocation(method, parameterName) {
  const result = codec(`${method}Result`)
  return {
    id: `${PACKAGE}#${NS}/${method}`,
    service: 'sessionManager',
    namespace: NS,
    method,
    invocation: { kind: 'direct' },
    result,
    parameters: parameterName
      ? [{ name: parameterName, wire: parameterName, source: 'json', codec: codec(`${method}Input`) }]
      : [],
  }
}

const DESCRIPTORS = Object.freeze([
  invocation('snapshot'),
  invocation('search', 'query'),
  invocation('archive', 'input'),
  invocation('archiveAndDelete', 'input'),
  invocation('unarchive', 'input'),
  invocation('delete', 'input'),
  invocation('restoreTrash', 'input'),
  invocation('purgeTrash', 'input'),
  invocation('pending'),
  invocation('confirmPending', 'input'),
  invocation('cancelPending', 'input'),
])

const OUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ok: { type: 'boolean' },
    message: { type: 'string' },
    data: { type: 'string' },
  },
  required: ['ok', 'message', 'data'],
}

function renderToolResult(_args, value) {
  const data = value && typeof value.data === 'string' && value.data !== '{}' ? `\n${value.data}` : ''
  return [{ type: 'text', text: `${value?.message ?? ''}${data}` }]
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

class SessionManagerService {
  constructor(ctx) {
    this.ctx = ctx
    this.pendingRequests = new Map()
    this.typertRemote = Object.freeze({
      service: this,
      serviceKey: 'sessionManager',
      namespace: 'sessionManager',
    })
  }

  // ---------------------------------------------------------------- data loading

  async loadBase() {
    const controller = this.ctx.get('sessionController')
    const persistence = this.ctx.get('sessionPersistence')
    const registry = this.ctx.get('workspaceRegistry')

    const [listResult, headers, workspaces] = await Promise.all([
      controller.list({}, AbortSignal.timeout(15_000)).catch(error => {
        this.ctx.logger?.warn?.(`session-manager: list sessions failed: ${errMsg(error)}`)
        return { items: [] }
      }),
      persistence.list().catch(error => {
        this.ctx.logger?.warn?.(`session-manager: list headers failed: ${errMsg(error)}`)
        return []
      }),
      Promise.resolve(registry.list()).catch(error => {
        this.ctx.logger?.warn?.(`session-manager: list workspaces failed: ${errMsg(error)}`)
        return []
      }),
    ])

    const headerById = new Map()
    for (const header of Array.isArray(headers) ? headers : []) {
      if (header && typeof header.id === 'string') headerById.set(header.id, header)
    }

    const workspaceList = (Array.isArray(workspaces) ? workspaces : []).map(ws => ({
      id: String(ws?.id ?? ''),
      title: String(ws?.title ?? ws?.path ?? '未命名工作区'),
      path: String(ws?.path ?? ''),
      normalizedPath: normalizePath(ws?.path),
    }))

    const archived = new Set(Array.isArray(registry.archivedSessionIds) ? registry.archivedSessionIds : [])
    const pinned = new Set(Array.isArray(registry.pinnedSessionIds) ? registry.pinnedSessionIds : [])

    const items = Array.isArray(listResult?.items) ? listResult.items : []
    const sessions = []
    const byId = new Map()

    for (const item of items) {
      const id = String(item?.sessionId ?? '')
      if (!id) continue
      const header = headerById.get(id)
      const cwd = String(item?.cwd ?? header?.cwd ?? '')
      const normalizedCwd = normalizePath(cwd)
      const ws = normalizedCwd
        ? workspaceList.find(candidate => candidate.normalizedPath === normalizedCwd)
        : undefined
      const updatedAt = Number.isFinite(item?.updatedAt)
        ? item.updatedAt
        : (Number.isFinite(header?.updatedAt) ? header.updatedAt : 0)
      const createdAt = Number.isFinite(header?.createdAt)
        ? header.createdAt
        : (Number.isFinite(item?.createdAt) ? item.createdAt : updatedAt)
      const session = {
        id,
        title: titleOf(item),
        cwd,
        workspaceId: ws ? ws.id : null,
        workspaceTitle: ws ? ws.title : null,
        createdAt,
        updatedAt,
        origin: String(item?.origin ?? header?.origin ?? 'unknown'),
        archived: archived.has(id),
        pinned: pinned.has(id),
        running: item?.running === true,
      }
      sessions.push(session)
      byId.set(id, session)
    }

    return { sessions, byId, workspaces: workspaceList.map(({ normalizedPath: _drop, ...rest }) => rest) }
  }

  // ---------------------------------------------------------------- remote methods

  async snapshot() {
    const base = await this.loadBase()
    return {
      sessions: base.sessions,
      workspaces: base.workspaces,
      trash: await this.listTrash(),
      generatedAt: Date.now(),
    }
  }

  async search(query) {
    const q = typeof query === 'string' ? query.trim() : ''
    if (!q) return { ids: [], available: true }
    try {
      const controller = this.ctx.get('sessionController')
      const result = await controller.search({ query: q }, AbortSignal.timeout(10_000))
      const ids = []
      for (const item of Array.isArray(result?.items) ? result.items : []) {
        if (typeof item?.sessionId === 'string') ids.push(item.sessionId)
      }
      return { ids: [...new Set(ids)], available: true }
    } catch (error) {
      this.ctx.logger?.warn?.(`session-manager: content search failed: ${errMsg(error)}`)
      return { ids: [], available: false }
    }
  }

  async archive(input) {
    const ids = normalizeIds(input?.ids)
    const base = await this.loadBase()
    const registry = this.ctx.get('workspaceRegistry')
    const done = []
    const skipped = []
    const warnings = []

    for (const id of ids) {
      const session = base.byId.get(id)
      if (!session) {
        skipped.push({ id, title: '未知会话', reason: '未找到该会话' })
        continue
      }
      if (session.archived) {
        skipped.push({ id, title: session.title, reason: '已经归档' })
        continue
      }
      if (session.running) {
        skipped.push({ id, title: session.title, reason: '会话正在运行，已跳过' })
        continue
      }
      try {
        await registry.archiveSession(id)
        done.push({ id, title: session.title })
      } catch (error) {
        skipped.push({ id, title: session.title, reason: `归档失败：${errMsg(error)}` })
      }
    }

    return { status: 'ok', done, skipped, warnings }
  }

  async unarchive(input) {
    const ids = normalizeIds(input?.ids)
    const base = await this.loadBase()
    const registry = this.ctx.get('workspaceRegistry')
    const done = []
    const skipped = []
    const warnings = []

    for (const id of ids) {
      const session = base.byId.get(id)
      if (!session) {
        skipped.push({ id, title: '未知会话', reason: '未找到该会话' })
        continue
      }
      if (!session.archived) {
        skipped.push({ id, title: session.title, reason: '尚未归档' })
        continue
      }
      try {
        await registry.unarchiveSession(id)
        done.push({ id, title: session.title })
      } catch (error) {
        skipped.push({ id, title: session.title, reason: `取消归档失败：${errMsg(error)}` })
      }
    }

    return { status: 'ok', done, skipped, warnings }
  }

  async archiveAndDelete(input) {
    const ids = normalizeIds(input?.ids)
    const base = await this.loadBase()
    const registry = this.ctx.get('workspaceRegistry')
    const skipped = []
    const archivedIds = []

    for (const id of ids) {
      const session = base.byId.get(id)
      if (!session) {
        skipped.push({ id, title: '未知会话', reason: '未找到该会话' })
        continue
      }
      if (session.archived) {
        skipped.push({ id, title: session.title, reason: '已经是已归档会话' })
        continue
      }
      if (session.running) {
        skipped.push({ id, title: session.title, reason: '会话正在运行，已跳过' })
        continue
      }
      try {
        await registry.archiveSession(id)
        archivedIds.push(id)
      } catch (error) {
        skipped.push({ id, title: session.title, reason: `归档失败：${errMsg(error)}` })
      }
    }

    if (archivedIds.length === 0) {
      return { status: 'ok', done: [], skipped, warnings: [] }
    }

    const result = input?.permanent === true
      ? await this.performPermanentDelete({ ids: archivedIds }, 'user')
      : await this.performTrash({ ids: archivedIds }, 'user')
    return {
      status: result.status || 'ok',
      done: Array.isArray(result.done) ? result.done : [],
      skipped: [...skipped, ...(Array.isArray(result.skipped) ? result.skipped : [])],
      warnings: Array.isArray(result.warnings) ? result.warnings : [],
    }
  }

  async delete(input) {
    return input?.permanent === true
      ? this.performPermanentDelete(input, 'user')
      : this.performTrash(input, 'user')
  }

  // ---------------------------------------------------------------- recycle bin

  async findSessionDirs(sessionId) {
    const root = path.join(dshHome(), 'sessions')
    const dirs = []
    let entries = []
    try {
      entries = await fs.readdir(root, { withFileTypes: true })
    } catch {
      return dirs
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      const candidate = path.join(root, entry.name, sessionId)
      try {
        const stat = await fs.stat(candidate)
        if (stat.isDirectory()) dirs.push(candidate)
      } catch {
        // not present under this encoded-cwd directory
      }
    }
    return dirs
  }

  async cleanupWorkspaceRef(registry, sessionId) {
    if (!registry) return
    const run = async () => {
      const table = workspaceTableOf(registry)
      if (table && typeof table.entries === 'function') {
        for (const [workspaceId, record] of [...table.entries()]) {
          if (!record || !Array.isArray(record.sessionIds) || !record.sessionIds.includes(sessionId)) continue
          await table.put(workspaceId, {
            ...record,
            sessionIds: record.sessionIds.filter(id => id !== sessionId),
            updatedAt: Date.now(),
          })
        }
      }
      if (typeof registry.rebuildEntities === 'function') registry.rebuildEntities()
      const state = typeof registry.requireState === 'function' ? registry.requireState() : undefined
      if (state) {
        const archived = Array.isArray(state.archivedSessionIds) ? state.archivedSessionIds : []
        const pinned = Array.isArray(state.pinnedSessionIds) ? state.pinnedSessionIds : []
        const nextArchived = archived.filter(id => id !== sessionId)
        const nextPinned = pinned.filter(id => id !== sessionId)
        if (nextArchived.length !== archived.length || nextPinned.length !== pinned.length) {
          await registry.setState({ ...state, archivedSessionIds: nextArchived, pinnedSessionIds: nextPinned })
        }
      }
    }
    if (typeof registry.enqueueOperation === 'function') await registry.enqueueOperation(run)
    else await run()
  }

  async listTrash() {
    const root = trashRoot()
    let entries = []
    try {
      entries = await fs.readdir(root, { withFileTypes: true })
    } catch {
      return []
    }
    const items = []
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      const dir = path.join(root, entry.name)
      try {
        const meta = JSON.parse(await fs.readFile(path.join(dir, 'meta.json'), 'utf8'))
        if (!meta || typeof meta.id !== 'string') continue
        items.push({
          id: meta.id,
          title: typeof meta.title === 'string' && meta.title.trim() !== '' ? meta.title : '未命名会话',
          cwd: typeof meta.cwd === 'string' ? meta.cwd : '',
          workspaceId: typeof meta.workspaceId === 'string' ? meta.workspaceId : null,
          workspaceTitle: typeof meta.workspaceTitle === 'string' ? meta.workspaceTitle : null,
          createdAt: Number(meta.createdAt) || 0,
          updatedAt: Number(meta.updatedAt) || 0,
          archived: Boolean(meta.archived),
          pinned: Boolean(meta.pinned),
          trashedAt: Number(meta.trashedAt) || 0,
          mode: typeof meta.mode === 'string' ? meta.mode : 'user',
        })
      } catch {
        // ignore incomplete trash entries
      }
    }
    return items.sort((a, b) => b.trashedAt - a.trashedAt)
  }

  async findTrashMeta(sessionId) {
    const root = trashRoot()
    let entries = []
    try {
      entries = await fs.readdir(root, { withFileTypes: true })
    } catch {
      return null
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      const dir = path.join(root, entry.name)
      try {
        const meta = JSON.parse(await fs.readFile(path.join(dir, 'meta.json'), 'utf8'))
        if (meta && meta.id === sessionId) return { dir, meta }
      } catch {
        // ignore incomplete trash entries
      }
    }
    return null
  }

  liveSessionDisposers(sessionId) {
    // DSH has no public "delete session" API. A removed session file otherwise
    // stays in the live SessionStore and keeps showing up in the sidebar.
    // Locate the owner effect that the official AgentHandle.dispose() would
    // dispose, so teardown cancels the agent, closes data, and detaches both
    // the agent and session before any files are moved or removed.
    const label = `agentLoop.lifecycle(${sessionId})`
    const disposers = []
    const seen = new Set()
    const root = this.ctx[Symbol.for('cordis.root')] ?? this.ctx
    const registry = root.registry ?? this.ctx.registry
    if (!registry || typeof registry.values !== 'function') return disposers
    for (const runtime of registry.values()) {
      const fibers = runtime?.fibers
      if (!fibers || typeof fibers[Symbol.iterator] !== 'function') continue
      for (const fiber of fibers) {
        const list = fiber?._disposables
        if (!list || typeof list[Symbol.iterator] !== 'function') continue
        for (const dispose of list) {
          if (typeof dispose !== 'function' || seen.has(dispose)) continue
          const meta = dispose[Symbol.for('cordis.effect')]
          if (meta && meta.label === label) {
            seen.add(dispose)
            disposers.push(dispose)
          }
        }
      }
    }
    return disposers
  }

  async disposeLiveSession(sessionId) {
    const disposers = this.liveSessionDisposers(sessionId)
    let disposed = 0
    for (const dispose of disposers) {
      await dispose()
      disposed += 1
    }
    const agents = this.ctx.get('agents')
    const sessions = this.ctx.get('sessions')
    if (typeof agents?.get === 'function' && agents.get(sessionId)) {
      throw new Error('会话仍处于活动状态，无法安全删除')
    }
    if (typeof sessions?.get === 'function' && sessions.get(sessionId)) {
      throw new Error('会话仍处于活动状态，无法安全删除')
    }
    return disposed
  }

  async performTrash(input, mode) {
    const ids = normalizeIds(input?.ids)
    const base = await this.loadBase()
    const registry = this.ctx.get('workspaceRegistry')
    const root = trashRoot()
    const done = []
    const skipped = []
    const warnings = []

    for (const id of ids) {
      const session = base.byId.get(id)
      if (!session) {
        skipped.push({ id, title: '未知会话', reason: '未找到该会话' })
        continue
      }
      if (!session.archived) {
        skipped.push({ id, title: session.title, reason: '仅已归档会话可以删除' })
        continue
      }
      if (session.running) {
        skipped.push({ id, title: session.title, reason: '会话正在运行，已跳过' })
        continue
      }
      try {
        await this.disposeLiveSession(id)
      } catch (error) {
        skipped.push({ id, title: session.title, reason: `关闭会话失败：${errMsg(error)}` })
        continue
      }

      let itemDir = path.join(root, id)
      if (await exists(itemDir)) itemDir = path.join(root, `${id}-${Date.now()}`)
      const moved = []
      let movedCache = false
      try {
        await fs.mkdir(itemDir, { recursive: true })
        const dirs = await this.findSessionDirs(id)
        for (const dir of dirs) {
          const rel = path.relative(path.join(dshHome(), 'sessions'), dir)
          const dest = path.join(itemDir, 'files', rel)
          await fs.mkdir(path.dirname(dest), { recursive: true })
          await fs.rename(dir, dest)
          moved.push({ from: dir, to: dest, rel })
        }

        const cache = path.join(dshHome(), 'storages', 'session_projcache', 'sessions', `${id}.json`)
        if (await exists(cache)) {
          try {
            await fs.rename(cache, path.join(itemDir, 'cache.json'))
            movedCache = true
          } catch {
            // the projection cache is disposable; trashing can continue without it
          }
        }

        let workspaceIndex = -1
        if (session.workspaceId) {
          const table = workspaceTableOf(registry)
          const record = table && typeof table.get === 'function' ? table.get(session.workspaceId) : undefined
          if (record && Array.isArray(record.sessionIds)) workspaceIndex = record.sessionIds.indexOf(id)
        }

        const meta = {
          id,
          title: session.title,
          cwd: session.cwd,
          workspaceId: session.workspaceId || null,
          workspaceTitle: session.workspaceTitle || null,
          createdAt: session.createdAt,
          updatedAt: session.updatedAt,
          archived: Boolean(session.archived),
          pinned: Boolean(session.pinned),
          trashedAt: Date.now(),
          mode,
          workspaceIndex,
          hasCache: movedCache,
          dirs: moved.map(item => item.rel),
        }
        await fs.writeFile(path.join(itemDir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8')
      } catch (error) {
        for (const item of [...moved].reverse()) {
          try {
            await fs.mkdir(path.dirname(item.from), { recursive: true })
            await fs.rename(item.to, item.from)
          } catch {
            // best-effort rollback
          }
        }
        if (movedCache) {
          try {
            await fs.mkdir(path.join(dshHome(), 'storages', 'session_projcache', 'sessions'), { recursive: true })
            await fs.rename(path.join(itemDir, 'cache.json'), path.join(dshHome(), 'storages', 'session_projcache', 'sessions', `${id}.json`))
          } catch {
            // cache is disposable
          }
        }
        await fs.rm(itemDir, { recursive: true, force: true }).catch(() => {})
        skipped.push({ id, title: session.title, reason: `移入回收站失败：${errMsg(error)}` })
        continue
      }

      try {
        if (typeof registry.unarchiveSession === 'function') await registry.unarchiveSession(id)
        await this.cleanupWorkspaceRef(registry, id)
      } catch (error) {
        warnings.push({ id, title: session.title, message: `会话已移入回收站，但清理工作区索引失败：${errMsg(error)}` })
      }

      done.push({ id, title: session.title })
    }

    return { status: 'ok', mode, done, skipped, warnings }
  }

  async performPermanentDelete(input, mode) {
    const ids = normalizeIds(input?.ids)
    const base = await this.loadBase()
    const registry = this.ctx.get('workspaceRegistry')
    const done = []
    const skipped = []
    const warnings = []

    for (const id of ids) {
      const session = base.byId.get(id)
      if (!session) {
        skipped.push({ id, title: '未知会话', reason: '未找到该会话' })
        continue
      }
      if (!session.archived) {
        skipped.push({ id, title: session.title, reason: '仅已归档会话可以删除' })
        continue
      }
      if (session.running) {
        skipped.push({ id, title: session.title, reason: '会话正在运行，已跳过' })
        continue
      }
      try {
        await this.disposeLiveSession(id)
      } catch (error) {
        skipped.push({ id, title: session.title, reason: `关闭会话失败：${errMsg(error)}` })
        continue
      }
      try {
        const dirs = await this.findSessionDirs(id)
        for (const dir of dirs) await fs.rm(dir, { recursive: true, force: true })
        const cache = path.join(dshHome(), 'storages', 'session_projcache', 'sessions', `${id}.json`)
        await fs.rm(cache, { force: true }).catch(() => {})
      } catch (error) {
        skipped.push({ id, title: session.title, reason: `永久删除失败：${errMsg(error)}` })
        continue
      }
      try {
        if (typeof registry.unarchiveSession === 'function') await registry.unarchiveSession(id)
        await this.cleanupWorkspaceRef(registry, id)
      } catch (error) {
        warnings.push({ id, title: session.title, message: `会话文件已删除，但清理工作区索引失败：${errMsg(error)}` })
      }
      done.push({ id, title: session.title })
    }

    return { status: 'ok', mode, done, skipped, warnings }
  }

  async addWorkspaceRef(registry, meta) {
    if (!registry) return
    const sessionId = meta.id
    const run = async () => {
      const table = workspaceTableOf(registry)
      if (table && meta.workspaceId && typeof table.get === 'function') {
        const record = table.get(meta.workspaceId)
        if (record && Array.isArray(record.sessionIds) && !record.sessionIds.includes(sessionId)) {
          const next = [...record.sessionIds]
          const index = Number.isInteger(meta.workspaceIndex) && meta.workspaceIndex >= 0
            ? Math.min(meta.workspaceIndex, next.length)
            : next.length
          next.splice(index, 0, sessionId)
          const updated = { ...record, sessionIds: next, updatedAt: Date.now() }
          if (typeof table.update === 'function') await table.update(meta.workspaceId, () => updated)
          else if (typeof table.put === 'function') await table.put(meta.workspaceId, updated)
        }
      }
      if (typeof registry.rebuildEntities === 'function') registry.rebuildEntities()
      const state = typeof registry.requireState === 'function' ? registry.requireState() : undefined
      if (state) {
        const archived = new Set(Array.isArray(state.archivedSessionIds) ? state.archivedSessionIds : [])
        const pinned = new Set(Array.isArray(state.pinnedSessionIds) ? state.pinnedSessionIds : [])
        if (meta.archived) {
          archived.add(sessionId)
          pinned.delete(sessionId)
        } else {
          archived.delete(sessionId)
          if (meta.pinned) pinned.add(sessionId)
          else pinned.delete(sessionId)
        }
        await registry.setState({
          ...state,
          archivedSessionIds: [...archived],
          pinnedSessionIds: [...pinned],
        })
      }
    }
    if (typeof registry.enqueueOperation === 'function') await registry.enqueueOperation(run)
    else await run()
  }

  async restoreTrash(input) {
    const ids = normalizeIds(input?.ids)
    const registry = this.ctx.get('workspaceRegistry')
    const sessionsRoot = path.join(dshHome(), 'sessions')
    const cacheRoot = path.join(dshHome(), 'storages', 'session_projcache', 'sessions')
    const done = []
    const skipped = []
    const warnings = []

    for (const id of ids) {
      const found = await this.findTrashMeta(id)
      if (!found) {
        skipped.push({ id, title: '未知会话', reason: '回收站中未找到该会话' })
        continue
      }
      const { dir, meta } = found
      const title = typeof meta.title === 'string' && meta.title.trim() !== '' ? meta.title : '未命名会话'
      const base = await this.loadBase()
      if (base.byId.get(id)?.running) {
        skipped.push({ id, title, reason: '会话正在运行，已跳过' })
        continue
      }
      try {
        await this.disposeLiveSession(id)
      } catch (error) {
        skipped.push({ id, title, reason: `关闭会话失败：${errMsg(error)}` })
        continue
      }
      const rels = Array.isArray(meta.dirs) ? meta.dirs.filter(rel => typeof rel === 'string' && rel) : []
      const moved = []
      try {
        for (const rel of rels) {
          if (await exists(path.join(sessionsRoot, rel))) throw new Error('原会话位置已存在同名会话')
        }
        for (const rel of rels) {
          const src = path.join(dir, 'files', rel)
          if (!(await exists(src))) continue
          const dest = path.join(sessionsRoot, rel)
          await fs.mkdir(path.dirname(dest), { recursive: true })
          await fs.rename(src, dest)
          moved.push({ src, dest })
        }
        if (meta.hasCache) {
          const srcCache = path.join(dir, 'cache.json')
          if (await exists(srcCache)) {
            await fs.mkdir(cacheRoot, { recursive: true })
            await fs.rename(srcCache, path.join(cacheRoot, `${id}.json`))
          }
        }
      } catch (error) {
        for (const item of [...moved].reverse()) {
          try {
            await fs.mkdir(path.dirname(item.src), { recursive: true })
            await fs.rename(item.dest, item.src)
          } catch {
            // best-effort rollback
          }
        }
        skipped.push({ id, title, reason: `恢复失败：${errMsg(error)}` })
        continue
      }

      try {
        await this.addWorkspaceRef(registry, meta)
      } catch (error) {
        warnings.push({ id, title, message: `会话文件已恢复，但写回工作区索引失败：${errMsg(error)}` })
      }
      try {
        await fs.rm(dir, { recursive: true, force: true })
      } catch (error) {
        warnings.push({ id, title, message: `会话已恢复，但清理回收站条目失败：${errMsg(error)}` })
      }
      done.push({ id, title })
    }

    return { status: 'ok', done, skipped, warnings }
  }

  async purgeTrash(input) {
    const ids = normalizeIds(input?.ids)
    const done = []
    const skipped = []
    const warnings = []

    for (const id of ids) {
      const found = await this.findTrashMeta(id)
      if (!found) {
        skipped.push({ id, title: '未知会话', reason: '回收站中未找到该会话' })
        continue
      }
      const title = typeof found.meta.title === 'string' && found.meta.title.trim() !== '' ? found.meta.title : '未命名会话'
      const base = await this.loadBase()
      if (base.byId.get(id)?.running) {
        skipped.push({ id, title, reason: '会话正在运行，已跳过' })
        continue
      }
      try {
        await this.disposeLiveSession(id)
      } catch (error) {
        skipped.push({ id, title, reason: `关闭会话失败：${errMsg(error)}` })
        continue
      }
      try {
        await fs.rm(found.dir, { recursive: true, force: true })
        done.push({ id, title })
      } catch (error) {
        skipped.push({ id, title, reason: `永久删除失败：${errMsg(error)}` })
      }
    }

    return { status: 'ok', done, skipped, warnings }
  }

  // ---------------------------------------------------------------- Agent confirmation queue

  async pendingList() {
    return {
      items: [...this.pendingRequests.values()].map(request => ({
        id: request.id,
        sessions: request.sessions,
        skipped: request.skipped,
        createdAt: request.createdAt,
        source: 'agent',
      })),
    }
  }

  async pending() {
    return this.pendingList()
  }

  async confirmPending(input) {
    const id = typeof input?.id === 'string' ? input.id : ''
    const request = this.pendingRequests.get(id)
    if (!request) return { ok: false, message: '确认请求不存在或已处理', done: [], skipped: [], warnings: [] }
    this.pendingRequests.delete(id)
    let result
    try {
      result = await this.performTrash({ ids: request.sessions.map(item => item.id) }, 'agent')
    } catch (error) {
      result = { status: 'error', mode: 'agent', done: [], skipped: [], warnings: [], message: errMsg(error) }
    }
    request.resolve(result)
    return { ok: true, ...result }
  }

  async cancelPending(input) {
    const id = typeof input?.id === 'string' ? input.id : ''
    const request = this.pendingRequests.get(id)
    if (!request) return { ok: false, message: '确认请求不存在或已处理' }
    this.pendingRequests.delete(id)
    request.resolve({ status: 'cancelled', mode: 'agent', done: [], skipped: [], warnings: [] })
    return { ok: true, message: '已取消删除' }
  }

  async requestAgentDelete(input) {
    const ids = normalizeIds(input?.ids)
    const base = await this.loadBase()
    const candidates = []
    const skipped = []
    for (const id of ids) {
      const session = base.byId.get(id)
      if (!session) {
        skipped.push({ id, title: '未知会话', reason: '未找到该会话' })
        continue
      }
      if (!session.archived) {
        skipped.push({ id, title: session.title, reason: '仅已归档会话可以删除' })
        continue
      }
      if (session.running) {
        skipped.push({ id, title: session.title, reason: '会话正在运行，已跳过' })
        continue
      }
      candidates.push({ id, title: session.title })
    }

    if (candidates.length === 0) {
      return { status: 'rejected', done: [], skipped, warnings: [], message: '没有可提交确认的已归档且未运行的会话' }
    }

    const requestId = `sdel-${randomUUID()}`
    const promise = new Promise(resolve => {
      this.pendingRequests.set(requestId, {
        id: requestId,
        sessions: candidates,
        skipped,
        createdAt: Date.now(),
        settled: false,
        resolve: value => {
          if (this.pendingRequests.get(requestId)?.settled) return
          const entry = this.pendingRequests.get(requestId)
          if (entry) entry.settled = true
          resolve(value)
        },
      })
    })

    const signal = input?.signal
    let outcome
    if (signal?.aborted) {
      outcome = { type: 'aborted' }
    } else {
      let onAbort
      const aborted = new Promise(resolve => {
        if (!signal || typeof signal.addEventListener !== 'function') return
        onAbort = () => resolve({ type: 'aborted' })
        signal.addEventListener('abort', onAbort, { once: true })
      })
      let timer
      const timeout = new Promise(resolve => {
        timer = setTimeout(() => resolve({ type: 'timeout' }), DELETE_CONFIRM_TIMEOUT_MS)
        timer.unref?.()
      })
      outcome = await Promise.race([
        promise.then(value => ({ type: 'result', value })),
        timeout,
        aborted,
      ])
      clearTimeout(timer)
      if (onAbort && signal?.removeEventListener) signal.removeEventListener('abort', onAbort)
    }

    if (outcome.type === 'result') return outcome.value

    const stillPending = this.pendingRequests.get(requestId)
    if (stillPending && !stillPending.settled) {
      this.pendingRequests.delete(requestId)
      stillPending.settled = true
      return {
        status: outcome.type === 'timeout' ? 'timeout' : 'aborted',
        done: [],
        skipped,
        warnings: [],
        message: outcome.type === 'timeout'
          ? '等待用户确认超时，未删除任何会话'
          : '等待用户确认期间操作被取消，未删除任何会话',
      }
    }

    if (stillPending && stillPending.settled) return await promise
    return { status: 'cancelled', done: [], skipped, warnings: [] }
  }
}

// ------------------------------------------------------------------ Agent tools

function toolParameters(properties, required) {
  return {
    type: 'object',
    properties,
    required,
    additionalProperties: false,
  }
}

function listTool(service) {
  return {
    name: 'session_manager_list',
    description: '列出 DSH 会话并支持筛选（归档状态、工作区、关键词、更新时间范围）。关键词匹配标题和会话内容。返回会话 ID、标题、工作区、归档/运行状态与更新时间。',
    parameters: toolParameters({
      status: { type: 'string', enum: ['active', 'archived', 'all'], description: '归档状态过滤：active=未归档，archived=已归档，all=全部。默认 active。' },
      workspace: { type: 'string', description: '工作区标题或路径片段（不区分大小写）。' },
      keyword: { type: 'string', description: '关键词，匹配标题或会话内容。' },
      since: { type: 'number', description: '最早更新时间（Unix 毫秒时间戳）。' },
      until: { type: 'number', description: '最晚更新时间（Unix 毫秒时间戳）。' },
      limit: { type: 'number', description: '最多返回多少条，默认 100，最大 500。' },
    }, []),
    output: { schema: OUT_SCHEMA, render: renderToolResult },
    async execute(args) {
      const status = ['active', 'archived', 'all'].includes(args?.status) ? args.status : 'active'
      const keyword = typeof args?.keyword === 'string' ? args.keyword.trim().toLowerCase() : ''
      const workspace = typeof args?.workspace === 'string' ? args.workspace.trim().toLowerCase() : ''
      const since = Number.isFinite(args?.since) ? args.since : null
      const until = Number.isFinite(args?.until) ? args.until : null
      const limit = Number.isFinite(args?.limit) ? Math.max(1, Math.min(500, Math.floor(args.limit))) : 100

      const snap = await service.snapshot()
      let contentIds = null
      if (keyword) {
        const found = await service.search(keyword)
        contentIds = new Set(found.ids)
      }
      const sessions = snap.sessions
        .filter(session => status === 'all' || (status === 'archived') === session.archived)
        .filter(session => !workspace || `${session.workspaceTitle ?? ''} ${session.cwd}`.toLowerCase().includes(workspace))
        .filter(session => since === null || session.updatedAt >= since)
        .filter(session => until === null || session.updatedAt <= until)
        .filter(session => !keyword || session.title.toLowerCase().includes(keyword) || contentIds?.has(session.id))
        .sort((a, b) => b.updatedAt - a.updatedAt)
      const total = sessions.length
      const page = sessions.slice(0, limit).map(session => ({
        id: session.id,
        title: session.title,
        workspace: session.workspaceTitle ?? session.cwd ?? '',
        archived: session.archived,
        running: session.running,
        updatedAt: session.updatedAt,
      }))
      return {
        ok: true,
        message: `共 ${total} 个会话${total > page.length ? `，显示前 ${page.length} 个` : ''}。`,
        data: JSON.stringify({ total, sessions: page }),
      }
    },
  }
}

function archiveTool(service) {
  return {
    name: 'session_manager_archive',
    description: '批量归档指定会话。正在运行任务的会话会被跳过并在结果中说明。归档不会删除会话，可用 session_manager_unarchive 恢复。',
    parameters: toolParameters({
      sessionIds: { type: 'array', items: { type: 'string' }, description: '要归档的会话 ID 列表。' },
    }, ['sessionIds']),
    output: { schema: OUT_SCHEMA, render: renderToolResult },
    async execute(args) {
      const ids = normalizeIds(args?.sessionIds)
      if (ids.length === 0) return { ok: false, message: 'sessionIds 不能为空', data: '{}' }
      const result = await service.archive({ ids })
      const skippedText = result.skipped.length
        ? `；跳过 ${result.skipped.length} 个（${result.skipped.map(item => `${item.title}：${item.reason}`).join('；')}）`
        : ''
      return {
        ok: true,
        message: `已归档 ${result.done.length} 个会话${skippedText}。`,
        data: JSON.stringify(result),
      }
    },
  }
}

function unarchiveTool(service) {
  return {
    name: 'session_manager_unarchive',
    description: '批量取消归档指定会话，恢复未归档状态。',
    parameters: toolParameters({
      sessionIds: { type: 'array', items: { type: 'string' }, description: '要取消归档的会话 ID 列表。' },
    }, ['sessionIds']),
    output: { schema: OUT_SCHEMA, render: renderToolResult },
    async execute(args) {
      const ids = normalizeIds(args?.sessionIds)
      if (ids.length === 0) return { ok: false, message: 'sessionIds 不能为空', data: '{}' }
      const result = await service.unarchive({ ids })
      return {
        ok: true,
        message: `已取消归档 ${result.done.length} 个会话。`,
        data: JSON.stringify(result),
      }
    },
  }
}

function deleteTool(service) {
  return {
    name: 'session_manager_delete',
    description: '将指定已归档会话移入回收站（可在回收站中恢复或永久删除）。调用后会在 DSH Web 界面弹出确认框，必须由用户在界面中确认后才会移入回收站；等待确认最长约 3 分钟，超时或取消则不处理。正在运行或未归档的会话会被跳过。',
    parameters: toolParameters({
      sessionIds: { type: 'array', items: { type: 'string' }, description: '要移入回收站的会话 ID 列表（必须已归档）。' },
    }, ['sessionIds']),
    output: { schema: OUT_SCHEMA, render: renderToolResult },
    async execute(args, exec) {
      const ids = normalizeIds(args?.sessionIds)
      if (ids.length === 0) return { ok: false, message: 'sessionIds 不能为空', data: '{}' }
      const result = await service.requestAgentDelete({ ids, signal: exec?.signal })
      const done = Array.isArray(result.done) ? result.done.length : 0
      const skipped = Array.isArray(result.skipped) ? result.skipped : []
      const warnings = Array.isArray(result.warnings) ? result.warnings : []
      let message
      switch (result.status) {
        case 'ok':
          message = `用户已确认，已将 ${done} 个会话移入回收站，可在回收站中恢复或永久删除。`
          break
        case 'cancelled':
          message = '用户取消了操作，未删除任何会话。'
          break
        case 'timeout':
          message = '等待用户确认超时，未删除任何会话。'
          break
        case 'aborted':
          message = '等待用户确认期间操作被取消，未删除任何会话。'
          break
        case 'rejected':
          message = result.message || '没有可删除的会话。'
          break
        default:
          message = result.message || '删除操作未完成。'
      }
      if (skipped.length) message += ` 跳过 ${skipped.length} 个：${skipped.map(item => `${item.title}（${item.reason}）`).join('；')}。`
      if (warnings.length) message += ` 注意：${warnings.map(item => item.message).join('；')}。`
      return { ok: result.status === 'ok', message, data: JSON.stringify(result) }
    },
  }
}

// ------------------------------------------------------------------ plugin entry

export function apply(ctx) {
  const service = new SessionManagerService(ctx)
  ctx.provide('sessionManager', service)

  const typert = ctx.get('typert')
  if (typert && typeof typert.register === 'function') {
    typert.register({
      package: PACKAGE,
      face: 'host',
      schemas: [],
      model: { services: [], events: [], objects: [] },
      invocations: DESCRIPTORS,
    })
  } else {
    ctx.logger?.warn?.('session-manager: typert service unavailable; Web UI remote API will not work')
  }

  const tools = ctx.get('tools') ?? ctx.tools
  if (tools && typeof tools.register === 'function') {
    const definitions = [listTool(service), archiveTool(service), unarchiveTool(service), deleteTool(service)]
    for (const definition of definitions) {
      try {
        tools.register(definition)
      } catch (error) {
        ctx.logger?.warn?.(`session-manager: register tool ${definition.name} failed: ${errMsg(error)}`)
      }
    }
  } else {
    ctx.logger?.warn?.('session-manager: tools service unavailable; Agent tools will not be registered')
  }

  ctx.logger?.info?.('session-manager: host ready')
}

export default { name, inject, apply }
