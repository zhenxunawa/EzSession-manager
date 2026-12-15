window.__ModuleLoader__.load({
  id: 'dsh-session-archive-manager',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useRef, useCallback } = React

    const PACKAGE = 'dsh-session-archive-manager'
    const NS = 'sessionManager'

    // ------------------------------------------------------------------ remote contract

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
      return {
        id: `${PACKAGE}#${NS}/${method}`,
        service: 'sessionManager',
        namespace: NS,
        method,
        invocation: { kind: 'direct' },
        result: codec(`${method}Result`),
        parameters: parameterName
          ? [{ name: parameterName, wire: parameterName, source: 'json', codec: codec(`${method}Input`) }]
          : [],
      }
    }

    const DESCRIPTORS = [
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
    ]

    async function call(api, method, ...args) {
      if (!api) throw new Error('会话管理服务尚未连接，请刷新页面重试')
      const response = await api[method](...args)
      if (response && response.ok) return response.value
      const message = response && response.error && response.error.message
      throw new Error(typeof message === 'string' && message ? message : '请求失败')
    }

    function errorText(error) {
      return error instanceof Error ? error.message : String(error)
    }

    // ------------------------------------------------------------------ theme tokens & styles

    const C = {
      text: 'var(--dsw-alias-label-primary, #1f2328)',
      muted: 'var(--dsw-alias-label-secondary, #59636e)',
      faint: 'var(--dsw-alias-label-tertiary, #818b98)',
      bg: 'var(--dsw-alias-bg-layer-1, #ffffff)',
      bg2: 'var(--dsw-alias-bg-layer-2, #f6f8fa)',
      bg3: 'var(--dsw-alias-bg-layer-3, #eef1f4)',
      border: 'var(--dsw-alias-border-l2, rgba(127,127,127,.28))',
      borderStrong: 'var(--dsw-alias-border-l3, rgba(127,127,127,.45))',
      error: 'var(--dsw-alias-state-error-primary, #d1242f)',
      success: 'var(--dsw-alias-state-success-primary, #1a7f37)',
      warn: 'var(--dsw-alias-state-warn-tertiary, #9a6700)',
    }

    const card = {
      background: C.bg,
      border: `1px solid ${C.border}`,
      borderRadius: '12px',
    }

    const btnBase = {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '6px',
      height: '32px',
      padding: '0 12px',
      borderRadius: '8px',
      border: `1px solid ${C.border}`,
      background: C.bg2,
      color: C.text,
      fontSize: '13px',
      lineHeight: 1,
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    }

    const primaryBtn = {
      ...btnBase,
      border: `1px solid ${C.text}`,
      background: C.text,
      color: C.bg,
      fontWeight: 600,
    }

    const dangerBtn = {
      ...btnBase,
      border: `1px solid ${C.error}`,
      background: C.error,
      color: '#ffffff',
      fontWeight: 600,
    }

    const disabledStyle = { opacity: 0.45, cursor: 'not-allowed' }

    function withDisabled(style, disabled) {
      return disabled ? { ...style, ...disabledStyle } : style
    }

    const textBtn = {
      border: 'none',
      background: 'transparent',
      color: C.muted,
      fontSize: '12px',
      padding: '4px 6px',
      borderRadius: '6px',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    }

    const inputStyle = {
      height: '32px',
      padding: '0 10px',
      borderRadius: '8px',
      border: `1px solid ${C.border}`,
      background: C.bg,
      color: C.text,
      fontSize: '13px',
      outline: 'none',
      boxSizing: 'border-box',
    }

    const tabBase = {
      height: '32px',
      padding: '0 14px',
      borderRadius: '8px',
      border: '1px solid transparent',
      background: 'transparent',
      color: C.muted,
      fontSize: '13px',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    }

    const tabActive = {
      ...tabBase,
      background: C.text,
      color: C.bg,
      fontWeight: 600,
    }

    // ------------------------------------------------------------------ helpers

    function fmtTime(ms) {
      if (!Number.isFinite(ms) || ms <= 0) return '—'
      const d = new Date(ms)
      const pad = (n) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    }

    function refreshClientSessions(ctx) {
      try {
        const sessions = typeof ctx.get === 'function' ? ctx.get('sessions') : ctx.sessions
        if (sessions && typeof sessions.refresh === 'function') {
          Promise.resolve(sessions.refresh()).catch(() => {})
        }
      } catch (error) {
        // refresh is best-effort
      }
    }

    function makeNotice(verb, result) {
      const done = Array.isArray(result && result.done) ? result.done.length : 0
      const skipped = Array.isArray(result && result.skipped) ? result.skipped : []
      const warnings = Array.isArray(result && result.warnings) ? result.warnings : []
      const details = skipped.map((item) => `${item.title || item.id}：${item.reason}`)
      for (const warning of warnings) details.push(warning.message)
      let type = 'ok'
      if (details.length > 0) type = 'warn'
      if (done === 0 && skipped.length > 0) type = 'error'
      return {
        type,
        title: `已${verb} ${done} 个会话${skipped.length ? `，跳过 ${skipped.length} 个` : ''}`,
        details,
      }
    }

    // ------------------------------------------------------------------ small components

    function Badge({ color, children }) {
      return h('span', {
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          height: '20px',
          padding: '0 7px',
          borderRadius: '999px',
          border: `1px solid ${color}`,
          color,
          fontSize: '11px',
          lineHeight: 1,
          whiteSpace: 'nowrap',
        },
      }, children)
    }

    function NoticeCard({ notice, onClose }) {
      if (!notice) return null
      const color = notice.type === 'ok' ? C.success : notice.type === 'error' ? C.error : C.warn
      return h('div', {
        role: 'status',
        style: {
          ...card,
          borderLeft: `4px solid ${color}`,
          padding: '12px 16px',
          marginBottom: '12px',
        },
      },
        h('div', { style: { display: 'flex', alignItems: 'flex-start', gap: '12px' } },
          h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
            h('div', { style: { fontSize: '13px', fontWeight: 600, color: C.text } }, notice.title),
            notice.details && notice.details.length > 0
              ? h('ul', { style: { margin: '6px 0 0', paddingLeft: '18px', color: C.muted, fontSize: '12px', lineHeight: '1.7' } },
                notice.details.map((line, index) => h('li', { key: index }, line)))
              : null
          ),
          h('button', { type: 'button', style: textBtn, onClick: onClose, 'aria-label': '关闭提示' }, '关闭')
        )
      )
    }

    function ConfirmDialog({ title, children, confirmLabel, onCancel, onConfirm, busy, requireAck, ackLabel, confirmDisabled }) {
      const [acked, setAcked] = useState(!requireAck)
      useEffect(() => {
        setAcked(!requireAck)
      }, [requireAck])
      const blocked = Boolean(busy || confirmDisabled || (requireAck && !acked))
      return h('div', {
        style: {
          position: 'fixed',
          inset: 0,
          zIndex: 10001,
          background: 'rgba(0,0,0,.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        },
      },
        h('div', {
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': title,
          style: {
            width: 'min(520px, 100%)',
            maxHeight: '80vh',
            overflow: 'auto',
            background: C.bg,
            border: `1px solid ${C.border}`,
            borderRadius: '14px',
            boxShadow: '0 20px 60px rgba(0,0,0,.35)',
            padding: '22px 24px',
            color: C.text,
            boxSizing: 'border-box',
          },
        },
          h('h3', { style: { margin: '0 0 10px', fontSize: '17px', fontWeight: 600 } }, title),
          children,
          requireAck
            ? h('label', {
              style: {
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                marginTop: '14px',
                padding: '10px 12px',
                borderRadius: '10px',
                background: C.bg2,
                border: `1px solid ${C.border}`,
                color: C.text,
                fontSize: '13px',
                lineHeight: '1.6',
                cursor: busy ? 'default' : 'pointer',
              },
            },
              h('input', {
                type: 'checkbox',
                checked: acked,
                disabled: busy,
                style: { marginTop: '3px', accentColor: C.error, cursor: busy ? 'default' : 'pointer' },
                onChange: (event) => setAcked(event.target.checked),
              }),
              h('span', null, ackLabel || '我已知晓此操作不可恢复，确认继续')
            )
            : null,
          h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' } },
            h('button', { type: 'button', style: withDisabled(btnBase, busy), disabled: busy, onClick: onCancel }, '取消'),
            h('button', { type: 'button', style: withDisabled(dangerBtn, blocked), disabled: blocked, onClick: onConfirm }, busy ? '处理中…' : (confirmLabel || '永久删除'))
          )
        )
      )
    }

    // ------------------------------------------------------------------ main page

    function MainPage({ ctx, api }) {
      const [snap, setSnap] = useState({ sessions: [], workspaces: [], trash: [] })
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [tab, setTab] = useState('active')
      const [workspaceFilter, setWorkspaceFilter] = useState('all')
      const [timeRange, setTimeRange] = useState('all')
      const [timeField, setTimeField] = useState('updatedAt')
      const [customSince, setCustomSince] = useState('')
      const [customUntil, setCustomUntil] = useState('')
      const [keyword, setKeyword] = useState('')
      const [contentIds, setContentIds] = useState(null)
      const [searching, setSearching] = useState(false)
      const [searchAvailable, setSearchAvailable] = useState(true)
      const [selected, setSelected] = useState(() => new Set())
      const [busy, setBusy] = useState(false)
      const [notice, setNotice] = useState(null)
      const [confirm, setConfirm] = useState(null)
      const [skipTrash, setSkipTrash] = useState(false)

      const load = useCallback(async () => {
        setLoading(true)
        try {
          const value = await call(api, 'snapshot')
          setSnap({
            sessions: Array.isArray(value && value.sessions) ? value.sessions : [],
            workspaces: Array.isArray(value && value.workspaces) ? value.workspaces : [],
            trash: Array.isArray(value && value.trash) ? value.trash : [],
          })
          setLoadError('')
        } catch (error) {
          setLoadError(errorText(error))
        } finally {
          setLoading(false)
        }
      }, [api])

      useEffect(() => {
        void load()
      }, [load])

      // Drop selected ids that no longer exist after a refresh.
      useEffect(() => {
        setSelected((previous) => {
          const valid = new Set([
            ...snap.sessions.map((session) => session.id),
            ...(snap.trash || []).map((session) => session.id),
          ])
          const next = new Set(Array.from(previous).filter((id) => valid.has(id)))
          return next.size === previous.size ? previous : next
        })
      }, [snap])

      // Changing a filter clears the selection so hidden rows are never acted on by accident.
      useEffect(() => {
        setSelected(new Set())
      }, [tab, workspaceFilter, timeRange, customSince, customUntil, keyword])

      // Content search (title matching stays local and instant).
      useEffect(() => {
        const q = keyword.trim()
        if (!q) {
          setContentIds(null)
          setSearchAvailable(true)
          setSearching(false)
          return undefined
        }
        let active = true
        setSearching(true)
        const timer = setTimeout(async () => {
          try {
            const result = await call(api, 'search', q)
            if (!active) return
            setContentIds(new Set(Array.isArray(result && result.ids) ? result.ids : []))
            setSearchAvailable(result && result.available !== false)
          } catch (error) {
            if (!active) return
            setContentIds(new Set())
            setSearchAvailable(false)
          } finally {
            if (active) setSearching(false)
          }
        }, 250)
        return () => {
          active = false
          clearTimeout(timer)
        }
      }, [keyword, api])

      const counts = useMemo(() => {
        let archived = 0
        let active = 0
        for (const session of snap.sessions) {
          if (session.archived) archived += 1
          else active += 1
        }
        const trashed = (snap.trash || []).length
        return { total: snap.sessions.length + trashed, archived, active, trashed }
      }, [snap])

      const workspaceOptions = useMemo(() => {
        const seen = new Set()
        const options = []
        for (const workspace of snap.workspaces) {
          if (!workspace || !workspace.id || seen.has(workspace.id)) continue
          seen.add(workspace.id)
          options.push(workspace)
        }
        // Sessions whose workspace is not in the registry (or has no workspace) are still selectable.
        for (const session of [...snap.sessions, ...(snap.trash || [])]) {
          if (session.workspaceId && !seen.has(session.workspaceId)) {
            seen.add(session.workspaceId)
            options.push({ id: session.workspaceId, title: session.workspaceTitle || '未知工作区' })
          }
        }
        return options
      }, [snap])

      const filtered = useMemo(() => {
        const now = Date.now()
        let since = null
        let until = null
        if (timeRange === '24h') since = now - 24 * 60 * 60 * 1000
        else if (timeRange === '7d') since = now - 7 * 24 * 60 * 60 * 1000
        else if (timeRange === '30d') since = now - 30 * 24 * 60 * 60 * 1000
        else if (timeRange === 'custom') {
          if (customSince) {
            const t = new Date(`${customSince}T00:00:00`).getTime()
            if (Number.isFinite(t)) since = t
          }
          if (customUntil) {
            const t = new Date(`${customUntil}T23:59:59.999`).getTime()
            if (Number.isFinite(t)) until = t
          }
        }
        const q = keyword.trim().toLowerCase()
        const source = tab === 'trash' ? (snap.trash || []) : snap.sessions
        return source
          .filter((session) => {
            if (tab === 'trash') return true
            return tab === 'archived' ? session.archived : !session.archived
          })
          .filter((session) => workspaceFilter === 'all' || session.workspaceId === workspaceFilter)
          .filter((session) => {
            if (since === null) return true
            const value = Number(session[timeField])
            return Number.isFinite(value) && value >= since
          })
          .filter((session) => {
            if (until === null) return true
            const value = Number(session[timeField])
            return Number.isFinite(value) && value <= until
          })
          .filter((session) => {
            if (!q) return true
            const titleHit = String(session.title || '').toLowerCase().includes(q)
            return titleHit || (contentIds !== null && contentIds.has(session.id))
          })
          .sort((a, b) => (tab === 'trash'
            ? (Number(b.trashedAt) || 0) - (Number(a.trashedAt) || 0)
            : b.updatedAt - a.updatedAt))
      }, [snap, tab, workspaceFilter, timeRange, timeField, customSince, customUntil, keyword, contentIds])

      const selectedSessions = useMemo(() => {
        const source = tab === 'trash' ? (snap.trash || []) : snap.sessions
        return source.filter((session) => selected.has(session.id))
      }, [snap, tab, selected])
      const selectedActive = tab === 'active' ? selectedSessions : []
      const selectedArchived = tab === 'archived' ? selectedSessions : []
      const selectedTrash = tab === 'trash' ? selectedSessions : []

      const allVisibleSelected = filtered.length > 0 && filtered.every((session) => selected.has(session.id))

      function toggleOne(id) {
        setSelected((previous) => {
          const next = new Set(previous)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          return next
        })
      }

      function toggleAllVisible() {
        setSelected((previous) => {
          const next = new Set(previous)
          if (allVisibleSelected) {
            for (const session of filtered) next.delete(session.id)
          } else {
            for (const session of filtered) next.add(session.id)
          }
          return next
        })
      }

      async function runArchive(ids) {
        if (!ids.length) return
        setBusy(true)
        setNotice(null)
        try {
          const result = await call(api, 'archive', { ids })
          setNotice(makeNotice('归档', result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: `归档失败：${errorText(error)}`, details: [] })
        } finally {
          setBusy(false)
        }
      }

      async function runUnarchive(ids) {
        if (!ids.length) return
        setBusy(true)
        setNotice(null)
        try {
          const result = await call(api, 'unarchive', { ids })
          setNotice(makeNotice('取消归档', result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: `取消归档失败：${errorText(error)}`, details: [] })
        } finally {
          setBusy(false)
        }
      }

      async function runDelete(ids, permanent) {
        if (!ids.length) return
        const direct = permanent === true
        const label = direct ? '永久删除' : '移入回收站'
        setBusy(true)
        setNotice(null)
        try {
          const result = await call(api, 'delete', { ids, permanent: direct })
          setNotice(makeNotice(label, result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: `${label}失败：${errorText(error)}`, details: [] })
        } finally {
          setBusy(false)
        }
      }

      async function runArchiveAndDelete(ids, permanent) {
        if (!ids.length) return
        const direct = permanent === true
        const label = direct ? '归档并永久删除' : '归档并移入回收站'
        setBusy(true)
        setNotice(null)
        try {
          const result = await call(api, 'archiveAndDelete', { ids, permanent: direct })
          setNotice(makeNotice(label, result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: `${label}失败：${errorText(error)}`, details: [] })
        } finally {
          setBusy(false)
        }
      }

      async function runRestoreTrash(ids) {
        if (!ids.length) return
        setBusy(true)
        setNotice(null)
        try {
          const result = await call(api, 'restoreTrash', { ids })
          setNotice(makeNotice('从回收站恢复', result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: `恢复失败：${errorText(error)}`, details: [] })
        } finally {
          setBusy(false)
        }
      }

      async function runPurgeTrash(ids) {
        if (!ids.length) return
        setBusy(true)
        setNotice(null)
        try {
          const result = await call(api, 'purgeTrash', { ids })
          setNotice(makeNotice('永久删除', result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: `永久删除失败：${errorText(error)}`, details: [] })
        } finally {
          setBusy(false)
        }
      }

      function openArchiveDeleteConfirm(sessions) {
        const list = sessions.filter((session) => !session.archived)
        if (!list.length) return
        setConfirm({
          type: 'archive-delete',
          ids: list.map((session) => session.id),
          titles: list.map((session) => session.title),
          permanent: skipTrash,
        })
      }

      function openDeleteConfirm(sessions) {
        const list = sessions.filter((session) => session.archived)
        const ids = list.map((session) => session.id)
        if (!ids.length) return
        setConfirm({
          type: 'delete',
          ids,
          titles: list.map((session) => session.title),
          ignored: sessions.filter((session) => !session.archived).length,
          permanent: skipTrash,
        })
      }

      function openPurgeConfirm(sessions) {
        const trashed = new Set((snap.trash || []).map((session) => session.id))
        const list = sessions.filter((session) => trashed.has(session.id))
        const ids = list.map((session) => session.id)
        if (!ids.length) return
        setConfirm({
          type: 'purge',
          ids,
          titles: list.map((session) => session.title),
        })
      }

      const hasActiveFilters = tab !== 'active' || workspaceFilter !== 'all' || timeRange !== 'all' || keyword.trim() !== ''

      function resetFilters() {
        setTab('active')
        setWorkspaceFilter('all')
        setTimeRange('all')
        setTimeField('updatedAt')
        setCustomSince('')
        setCustomUntil('')
        setKeyword('')
      }

      const statusTabs = [
        ['active', '未归档', counts.active],
        ['archived', '已归档', counts.archived],
        ['trash', '回收站', counts.trashed],
      ]

      // ---------------- render pieces

      const header = h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: '18px' } },
        h('div', null,
          h('h1', { style: { margin: '0 0 6px', fontSize: '24px', fontWeight: 600, color: C.text } }, '会话管理'),
          h('p', { style: { margin: 0, fontSize: '13px', color: C.muted, lineHeight: '1.6' } },
            '批量归档、取消归档、删除已归档会话，或将未归档会话归档后删除。已删除和归档并删除的会话会进入回收站，可在回收站中恢复或永久删除。正在运行任务的会话会被自动跳过。')
        ),
        h('button', { type: 'button', style: withDisabled(btnBase, loading || busy), disabled: loading || busy, onClick: () => void load() },
          loading ? '刷新中…' : '刷新')
      )

      const stats = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '14px' } },
        [
          ['全部会话', counts.total, C.text],
          ['未归档', counts.active, C.success],
          ['已归档', counts.archived, '#E94359'],
          ['回收站', counts.trashed, '#D29922'],
        ].map(([label, value, color]) => h('div', { key: label, style: { ...card, padding: '14px 16px' } },
          h('div', { style: { fontSize: '12px', color: C.muted, marginBottom: '6px' } }, label),
          h('div', { style: { fontSize: '24px', fontWeight: 600, color, lineHeight: 1.1 } }, String(value))
        ))
      )

      const filters = h('div', { style: { ...card, padding: '14px 16px', marginBottom: '12px' } },
        h('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' } },
          h('div', { style: { display: 'inline-flex', gap: '2px', padding: '3px', borderRadius: '10px', background: C.bg2, border: `1px solid ${C.border}` } },
            statusTabs.map(([value, label, count]) => h('button', {
              key: value,
              type: 'button',
              style: value === tab ? tabActive : tabBase,
              onClick: () => setTab(value),
            }, `${label} ${count}`))
          ),
          h('select', {
            style: { ...inputStyle, minWidth: '150px' },
            value: workspaceFilter,
            'aria-label': '按工作区筛选',
            onChange: (event) => setWorkspaceFilter(event.target.value),
          },
            h('option', { value: 'all' }, '全部工作区'),
            workspaceOptions.map((workspace) => h('option', { key: workspace.id, value: workspace.id }, workspace.title || '未命名工作区'))
          ),
          h('select', {
            style: { ...inputStyle, minWidth: '120px' },
            value: timeField,
            'aria-label': '按创建或更新时间筛选',
            onChange: (event) => setTimeField(event.target.value),
          },
            h('option', { value: 'updatedAt' }, '按更新时间'),
            h('option', { value: 'createdAt' }, '按创建时间')
          ),
          h('select', {
            style: { ...inputStyle, minWidth: '130px' },
            value: timeRange,
            'aria-label': '按时间范围筛选',
            onChange: (event) => setTimeRange(event.target.value),
          },
            h('option', { value: 'all' }, '全部时间'),
            h('option', { value: '24h' }, '最近 24 小时'),
            h('option', { value: '7d' }, '最近 7 天'),
            h('option', { value: '30d' }, '最近 30 天'),
            h('option', { value: 'custom' }, '自定义日期')
          ),
          h('input', {
            type: 'search',
            style: { ...inputStyle, flex: '1 1 200px', minWidth: '180px' },
            placeholder: '搜索标题或会话内容…',
            value: keyword,
            'aria-label': '搜索会话',
            onChange: (event) => setKeyword(event.target.value),
          }),
          hasActiveFilters
            ? h('button', { type: 'button', style: textBtn, onClick: resetFilters }, '重置筛选')
            : null
        ),
        timeRange === 'custom'
          ? h('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '10px', fontSize: '12px', color: C.muted } },
            h('span', null, timeField === 'createdAt' ? '创建时间从' : '更新时间从'),
            h('input', { type: 'date', style: inputStyle, value: customSince, 'aria-label': '开始日期', onChange: (event) => setCustomSince(event.target.value) }),
            h('span', null, '到'),
            h('input', { type: 'date', style: inputStyle, value: customUntil, 'aria-label': '结束日期', onChange: (event) => setCustomUntil(event.target.value) })
          )
          : null,
        keyword.trim()
          ? h('div', { style: { marginTop: '8px', fontSize: '12px', color: (searchAvailable || tab === 'trash') ? C.faint : C.warn } },
            searching
              ? '正在搜索…'
              : (tab === 'trash'
                ? '回收站中关键词仅匹配会话标题。'
                : (searchAvailable ? '关键词同时匹配会话标题与会话内容。' : '内容搜索暂不可用，当前仅按标题匹配。'))
          )
          : null
      )

      const optionsRow = tab !== 'trash'
        ? h('div', { style: { ...card, padding: '9px 14px', marginBottom: '12px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' } },
          h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '13px', color: C.text, cursor: busy ? 'default' : 'pointer', fontWeight: 500 } },
            h('input', {
              type: 'checkbox',
              checked: skipTrash,
              disabled: busy,
              style: { width: '15px', height: '15px', margin: 0, cursor: busy ? 'default' : 'pointer', accentColor: C.error },
              onChange: (event) => setSkipTrash(event.target.checked),
            }),
            '不放入回收站,直接删除'
          ),
          h('span', { style: { fontSize: '12px', color: C.faint } }, '一次性选项，退出会话管理页面后自动关闭。')
        )
        : null

      const actionBar = h('div', { style: { ...card, padding: '10px 14px', marginBottom: '12px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' } },
        h('div', { style: { flex: '1 1 auto', fontSize: '13px', color: C.muted, minWidth: '160px' } },
          `已选 ${selectedSessions.length} 个 · 当前显示 ${filtered.length} 个`
        ),
        h('button', {
          type: 'button',
          style: withDisabled(btnBase, busy || filtered.length === 0),
          disabled: busy || filtered.length === 0,
          onClick: toggleAllVisible,
        }, allVisibleSelected ? '取消全选' : `全选（${filtered.length}）`),
        tab === 'active'
          ? h(React.Fragment, null,
            h('button', {
              type: 'button',
              style: withDisabled(btnBase, busy || selectedActive.length === 0),
              disabled: busy || selectedActive.length === 0,
              onClick: () => void runArchive(selectedActive.map((session) => session.id)),
            }, `归档所选${selectedActive.length ? `（${selectedActive.length}）` : ''}`),
            h('button', {
              type: 'button',
              style: withDisabled(dangerBtn, busy || selectedActive.length === 0),
              disabled: busy || selectedActive.length === 0,
              onClick: () => openArchiveDeleteConfirm(selectedActive),
            }, `归档并删除${selectedActive.length ? `（${selectedActive.length}）` : ''}`)
          )
          : null,
        tab === 'archived'
          ? h(React.Fragment, null,
            h('button', {
              type: 'button',
              style: withDisabled(btnBase, busy || selectedArchived.length === 0),
              disabled: busy || selectedArchived.length === 0,
              onClick: () => void runUnarchive(selectedArchived.map((session) => session.id)),
            }, `取消归档${selectedArchived.length ? `（${selectedArchived.length}）` : ''}`),
            h('button', {
              type: 'button',
              style: withDisabled(dangerBtn, busy || selectedArchived.length === 0),
              disabled: busy || selectedArchived.length === 0,
              onClick: () => openDeleteConfirm(selectedSessions),
            }, `删除已归档${selectedArchived.length ? `（${selectedArchived.length}）` : ''}`)
          )
          : null,
        tab === 'trash'
          ? h(React.Fragment, null,
            h('button', {
              type: 'button',
              style: withDisabled(btnBase, busy || selectedTrash.length === 0),
              disabled: busy || selectedTrash.length === 0,
              onClick: () => void runRestoreTrash(selectedTrash.map((session) => session.id)),
            }, `恢复所选${selectedTrash.length ? `（${selectedTrash.length}）` : ''}`),
            h('button', {
              type: 'button',
              style: withDisabled(dangerBtn, busy || selectedTrash.length === 0),
              disabled: busy || selectedTrash.length === 0,
              onClick: () => openPurgeConfirm(selectedSessions),
            }, `永久删除${selectedTrash.length ? `（${selectedTrash.length}）` : ''}`)
          )
          : null
      )

      const columnCount = 6
      const table = h('div', { style: { ...card, overflow: 'hidden' } },
        h('div', { style: { overflowX: 'auto' } },
          h('table', { style: { width: '100%', minWidth: '920px', borderCollapse: 'collapse', fontSize: '13px', color: C.text } },
            h('thead', null,
              h('tr', { style: { background: C.bg2, color: C.muted, fontSize: '12px', textAlign: 'left' } },
                h('th', { style: { width: '40px', padding: '10px 12px' } },
                  h('input', {
                    type: 'checkbox',
                    checked: allVisibleSelected,
                    disabled: filtered.length === 0,
                    'aria-label': '全选当前筛选结果',
                    style: { accentColor: C.text, cursor: 'pointer' },
                    onChange: toggleAllVisible,
                  })
                ),
                h('th', { style: { padding: '10px 12px', fontWeight: 500 } }, '会话标题'),
                h('th', { style: { padding: '10px 12px', fontWeight: 500, width: '170px' } }, '工作区'),
                h('th', { style: { padding: '10px 12px', fontWeight: 500, width: '150px' } }, tab === 'trash' ? '移入回收站' : '更新时间'),
                h('th', { style: { padding: '10px 12px', fontWeight: 500, width: '115px' } }, '状态'),
                h('th', { style: { padding: '10px 12px', fontWeight: 500, width: '150px' } }, '操作')
              )
            ),
            h('tbody', null,
              loading && snap.sessions.length === 0 && (snap.trash || []).length === 0
                ? h('tr', null, h('td', { colSpan: columnCount, style: { padding: '36px 16px', textAlign: 'center', color: C.muted } }, '正在加载会话…'))
                : filtered.length === 0
                  ? h('tr', null, h('td', { colSpan: columnCount, style: { padding: '36px 16px', textAlign: 'center', color: C.muted } },
                    loadError ? `加载失败：${loadError}` : (tab === 'trash' ? '回收站是空的' : '没有符合条件的会话')))
                  : filtered.map((session) => {
                    const isSelected = selected.has(session.id)
                    return h('tr', {
                      key: session.id,
                      style: { borderTop: `1px solid ${C.border}`, background: isSelected ? C.bg2 : 'transparent' },
                    },
                      h('td', { style: { padding: '10px 12px', verticalAlign: 'top' } },
                        h('input', {
                          type: 'checkbox',
                          checked: isSelected,
                          'aria-label': `选择会话 ${session.title}`,
                          style: { accentColor: C.text, cursor: 'pointer' },
                          onChange: () => toggleOne(session.id),
                        })
                      ),
                      h('td', { style: { padding: '10px 12px', verticalAlign: 'top' } },
                        h('div', { style: { fontWeight: 500, lineHeight: '1.5', wordBreak: 'break-word' } }, session.title || '未命名会话'),
                        h('div', { style: { marginTop: '4px', fontSize: '11px', color: C.faint, lineHeight: '1.5', wordBreak: 'break-all' } },
                          session.cwd || '未记录工作目录')
                      ),
                      h('td', { style: { padding: '10px 12px', verticalAlign: 'top', color: C.muted } },
                        session.workspaceTitle || (session.workspaceId ? '未知工作区' : '未分组')
                      ),
                      h('td', { style: { padding: '10px 12px', verticalAlign: 'top', color: C.muted, whiteSpace: 'nowrap' } },
                        fmtTime(tab === 'trash' ? session.trashedAt : session.updatedAt)),
                      h('td', { style: { padding: '10px 12px', verticalAlign: 'top' } },
                        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px' } },
                          tab === 'trash'
                            ? h(Badge, { color: C.warn }, '回收站')
                            : h(React.Fragment, null,
                              session.archived
                                ? h(Badge, { color: C.warn }, '已归档')
                                : h(Badge, { color: C.success }, '未归档'),
                              session.running ? h(Badge, { color: C.error }, '运行中') : null,
                              session.pinned && !session.archived ? h(Badge, { color: C.faint }, '置顶') : null
                            )
                        )
                      ),
                      h('td', { style: { padding: '10px 12px', verticalAlign: 'top' } },
                        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '2px' } },
                          tab === 'trash'
                            ? h(React.Fragment, null,
                              h('button', { type: 'button', style: textBtn, disabled: busy, onClick: () => void runRestoreTrash([session.id]) }, '恢复'),
                              h('button', { type: 'button', style: { ...textBtn, color: C.error }, disabled: busy, onClick: () => openPurgeConfirm([session]) }, '永久删除')
                            )
                            : h(React.Fragment, null,
                              tab === 'archived'
                                ? h('button', { type: 'button', style: textBtn, disabled: busy, onClick: () => void runUnarchive([session.id]) }, '恢复')
                                : h('button', { type: 'button', style: textBtn, disabled: busy, onClick: () => void runArchive([session.id]) }, '归档'),
                              tab === 'archived'
                                ? h('button', { type: 'button', style: { ...textBtn, color: C.error }, disabled: busy, onClick: () => openDeleteConfirm([session]) }, '删除')
                                : null
                            )
                        )
                      )
                    )
                  })
            )
          )
        )
      )

      const confirmDialog = confirm
        ? h(ConfirmDialog, {
          title: confirm.type === 'archive-delete'
            ? (confirm.permanent ? '归档并永久删除会话' : '归档并移入回收站')
            : confirm.type === 'purge'
              ? '永久删除回收站会话'
              : (confirm.permanent ? '永久删除已归档会话' : '删除已归档会话'),
          confirmLabel: confirm.type === 'archive-delete'
            ? '归档并删除'
            : confirm.type === 'purge'
              ? '永久删除'
              : (confirm.permanent ? '永久删除' : '移入回收站'),
          busy,
          requireAck: true,
          ackLabel: confirm.type === 'archive-delete'
            ? (confirm.permanent
              ? '我已知晓：上述会话将被归档并永久删除，此操作不可恢复'
              : '我已知晓：上述会话将被归档并移入回收站')
            : confirm.type === 'purge'
              ? '我已知晓：此操作不可恢复，确认永久删除上述会话'
              : (confirm.permanent
                ? '我已知晓：此操作不可恢复，确认永久删除上述会话'
                : '我已知晓：上述会话将被移入回收站'),
          onCancel: () => { if (!busy) setConfirm(null) },
          onConfirm: () => {
            if (confirm.type === 'archive-delete') void runArchiveAndDelete(confirm.ids, confirm.permanent)
            else if (confirm.type === 'purge') void runPurgeTrash(confirm.ids)
            else void runDelete(confirm.ids, confirm.permanent)
          },
        },
          h('p', { style: { margin: '0 0 10px', fontSize: '13px', color: C.muted, lineHeight: '1.7' } },
            confirm.type === 'archive-delete'
              ? (confirm.permanent
                ? `将先归档以下 ${confirm.ids.length} 个未归档会话，随后永久删除它们。此操作不可恢复，会话数据和工作区中的引用都会被清理：`
                : `将先归档以下 ${confirm.ids.length} 个未归档会话，随后移入回收站。移入回收站后可在回收站中恢复或永久删除：`)
              : confirm.type === 'purge'
                ? `将永久删除以下 ${confirm.ids.length} 个回收站会话。此操作不可恢复，会话数据会被彻底清理：`
                : (confirm.permanent
                  ? `将永久删除以下 ${confirm.ids.length} 个已归档会话。此操作不可恢复，会话数据和工作区中的引用都会被清理：`
                  : `将把以下 ${confirm.ids.length} 个已归档会话移入回收站，可在回收站中恢复或永久删除：`)),
          h('ul', { style: { margin: '0 0 10px', paddingLeft: '18px', maxHeight: '220px', overflow: 'auto', fontSize: '13px', lineHeight: '1.8' } },
            confirm.titles.map((title, index) => h('li', { key: index }, title))),
          confirm.type === 'archive-delete'
            ? h('p', { style: { margin: 0, fontSize: '12px', color: C.faint, lineHeight: '1.7' } },
              confirm.permanent
                ? '正在运行任务的会话会在归档时被跳过，不会被删除。'
                : '正在运行任务的会话会在归档时被跳过，不会被移入回收站。')
            : null,
          confirm.type === 'delete' && confirm.ignored > 0
            ? h('p', { style: { margin: '0 0 8px', fontSize: '12px', color: C.warn } },
              confirm.permanent
                ? `另外 ${confirm.ignored} 个未归档的已选会话不会被删除。`
                : `另外 ${confirm.ignored} 个未归档的已选会话不会进入回收站。`)
            : null,
          confirm.type === 'delete'
            ? h('p', { style: { margin: 0, fontSize: '12px', color: C.faint, lineHeight: '1.7' } },
              confirm.permanent
                ? '永久删除后无法恢复；正在运行任务的会话即使已勾选也会被跳过并提示。'
                : '正在运行任务的会话即使已勾选也会被跳过并提示。')
            : confirm.type === 'purge'
              ? h('p', { style: { margin: 0, fontSize: '12px', color: C.faint, lineHeight: '1.7' } },
                '永久删除后无法恢复。')
            : null
        )
        : null

      return h('div', { style: { height: '100%', overflow: 'auto', padding: '24px 28px', boxSizing: 'border-box', color: C.text } },
        h('div', { style: { maxWidth: '1240px', margin: '0 auto' } },
          header,
          loadError && snap.sessions.length > 0
            ? h('div', { role: 'alert', style: { ...card, borderLeft: `4px solid ${C.error}`, padding: '10px 14px', marginBottom: '12px', color: C.error, fontSize: '13px' } },
              `刷新失败：${loadError}`)
            : null,
          stats,
          filters,
          optionsRow,
          actionBar,
          h(NoticeCard, { notice, onClose: () => setNotice(null) }),
          table,
          confirmDialog
        )
      )
    }

    // ------------------------------------------------------------------ always-mounted overlay (Agent delete confirmation)

    function ConfirmOverlay({ ctx, api }) {
      const [items, setItems] = useState([])
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [toast, setToast] = useState(null)
      const toastTimer = useRef(null)

      useEffect(() => {
        let stopped = false
        async function tick() {
          if (!api) return
          try {
            const value = await call(api, 'pending')
            if (stopped) return
            const next = Array.isArray(value && value.items) ? value.items : []
            setItems((previous) => {
              if (previous.length === next.length && previous.every((item, index) => item.id === next[index].id)) return previous
              return next
            })
          } catch (error) {
            // host may still be loading
          }
        }
        void tick()
        const timer = setInterval(() => { void tick() }, 1500)
        return () => {
          stopped = true
          clearInterval(timer)
          if (toastTimer.current) clearTimeout(toastTimer.current)
        }
      }, [ctx, api])

      function showToast(type, text) {
        setToast({ type, text })
        if (toastTimer.current) clearTimeout(toastTimer.current)
        toastTimer.current = setTimeout(() => setToast(null), 5000)
      }

      async function onConfirm() {
        const current = items[0]
        if (!current || busy) return
        setBusy(true)
        setError('')
        try {
          const result = await call(api, 'confirmPending', { id: current.id })
          setItems((previous) => previous.filter((item) => item.id !== current.id))
          refreshClientSessions(ctx)
          const done = Array.isArray(result && result.done) ? result.done.length : 0
          const skipped = Array.isArray(result && result.skipped) ? result.skipped : []
          showToast(skipped.length ? 'warn' : 'ok', `已移入回收站 ${done} 个会话${skipped.length ? `，跳过 ${skipped.length} 个（${skipped.map((item) => item.reason).join('；')}）` : ''}。`)
        } catch (err) {
          setError(errorText(err))
        } finally {
          setBusy(false)
        }
      }

      async function onCancel() {
        const current = items[0]
        if (!current || busy) return
        setBusy(true)
        setError('')
        try {
          await call(api, 'cancelPending', { id: current.id })
          setItems((previous) => previous.filter((item) => item.id !== current.id))
          showToast('ok', '已取消操作，未改动任何会话。')
        } catch (err) {
          setError(errorText(err))
        } finally {
          setBusy(false)
        }
      }

      const current = items[0]
      const toastColor = toast && toast.type === 'ok' ? C.success : C.warn

      return h(React.Fragment, null,
        toast
          ? h('div', {
            role: 'status',
            style: {
              position: 'fixed',
              right: '24px',
              bottom: '24px',
              zIndex: 10002,
              maxWidth: '420px',
              padding: '12px 16px',
              borderRadius: '10px',
              border: `1px solid ${C.border}`,
              borderLeft: `4px solid ${toastColor}`,
              background: C.bg,
              color: C.text,
              fontSize: '13px',
              lineHeight: '1.6',
              boxShadow: '0 12px 36px rgba(0,0,0,.28)',
            },
          }, toast.text)
          : null,
        current
          ? h(ConfirmDialog, {
            title: '确认移入回收站',
            confirmLabel: '移入回收站',
            busy,
            requireAck: true,
            ackLabel: '我已知晓：上述会话将被移入回收站',
            onCancel: () => void onCancel(),
            onConfirm: () => void onConfirm(),
          },
            h('p', { style: { margin: '0 0 10px', fontSize: '13px', color: C.muted, lineHeight: '1.7' } },
              `Agent 请求将以下 ${current.sessions.length} 个已归档会话移入回收站。必须由你确认后才会执行；移入后可在回收站中恢复或永久删除：`),
            h('ul', { style: { margin: '0 0 10px', paddingLeft: '18px', maxHeight: '220px', overflow: 'auto', fontSize: '13px', lineHeight: '1.8' } },
              current.sessions.map((session) => h('li', { key: session.id }, session.title || session.id))),
            current.skipped && current.skipped.length > 0
              ? h('p', { style: { margin: '0 0 8px', fontSize: '12px', color: C.warn, lineHeight: '1.7' } },
                `以下 ${current.skipped.length} 个会话不会进入回收站：${current.skipped.map((item) => `${item.title}（${item.reason}）`).join('；')}`)
              : null,
            h('p', { style: { margin: 0, fontSize: '12px', color: C.faint, lineHeight: '1.7' } },
              '点击“取消”或等待超时，不会改动任何会话。'),
            error ? h('p', { style: { margin: '8px 0 0', fontSize: '12px', color: C.error } }, `操作失败：${error}`) : null
          )
          : null
      )
    }

    // ------------------------------------------------------------------ sidebar icon

    function PanelIcon(props) {
      const size = (props && props.size) || 20
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
        h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }),
        h('path', { d: 'M7 9h10M7 13h10M7 17h6' })
      )
    }

    // ------------------------------------------------------------------ plugin entry

    async function apply(ctx) {
      let api
      try {
        const remote = ctx.get('remote')
        await remote.$mount({ package: PACKAGE, descriptors: DESCRIPTORS })
        api = ctx.get('remote.sessionManager')
      } catch (error) {
        console.error('[session-manager] failed to mount remote API:', error)
      }

      ctx.slots.inject('main', function* () {
        yield ctx.slots.register({
          name: 'main',
          key: 'dsh-session-archive-manager',
        }, () => h(MainPage, { ctx, api }))
      })

      ctx.slots.inject('sidebar.panellist', function* () {
        yield ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'dsh-session-archive-manager',
          order: 10,
          label: () => '会话管理',
        }, PanelIcon)
      })

      ctx.slots.inject('shell.overlay', function* () {
        yield ctx.slots.register({
          name: 'shell.overlay',
          id: 'dsh-session-archive-manager.confirm',
        }, () => h(ConfirmOverlay, { ctx, api }))
      })
    }

    return {
      name: 'dsh-session-archive-manager',
      inject: ['slots', 'remote'],
      apply,
    }
  },
})
