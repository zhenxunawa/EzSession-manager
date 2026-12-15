window.__ModuleLoader__.load({
  id: 'ezsession-manager',
  factory: (require) => {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useRef, useCallback } = React

    const PACKAGE = 'ezsession-manager'
    const NS = 'sessionManager'
    const LANG_STORAGE_KEY = 'ezsession-manager.locale'

    // ------------------------------------------------------------------ localization

    const ZH = {
      'meta.tag': 'zh',
      'nav.title': '会话管理',
      'error.serviceDisconnected': '会话管理服务尚未连接，请刷新页面重试',
      'error.requestFailed': '请求失败',
      'notice.closeAria': '关闭提示',
      'notice.close': '关闭',
      'notice.skippedPart': '，跳过 {count} 个',
      'notice.reason': '{title}：{reason}',
      'notice.archive': '已归档 {done} 个会话',
      'notice.unarchive': '已取消归档 {done} 个会话',
      'notice.moveToTrash': '已移入回收站 {done} 个会话',
      'notice.permanentDelete': '已永久删除 {done} 个会话',
      'notice.archiveTrash': '已归档并移入回收站 {done} 个会话',
      'notice.archivePurge': '已归档并永久删除 {done} 个会话',
      'notice.restoreTrash': '已从回收站恢复 {done} 个会话',
      'notice.purge': '已永久删除 {done} 个会话',
      'notice.archiveFailed': '归档失败：{error}',
      'notice.unarchiveFailed': '取消归档失败：{error}',
      'notice.moveToTrashFailed': '移入回收站失败：{error}',
      'notice.permanentDeleteFailed': '永久删除失败：{error}',
      'notice.archiveTrashFailed': '归档并移入回收站失败：{error}',
      'notice.archivePurgeFailed': '归档并永久删除失败：{error}',
      'notice.restoreTrashFailed': '恢复失败：{error}',
      'notice.purgeFailed': '永久删除失败：{error}',
      'confirm.defaultAck': '我已知晓此操作不可恢复，确认继续',
      'confirm.cancel': '取消',
      'confirm.processing': '处理中…',
      'confirm.permanentDelete': '永久删除',
      'confirm.archivePurgeTitle': '归档并永久删除会话',
      'confirm.archiveTrashTitle': '归档并移入回收站',
      'confirm.purgeTitle': '永久删除回收站会话',
      'confirm.deletePermanentTitle': '永久删除已归档会话',
      'confirm.deleteTrashTitle': '删除已归档会话',
      'confirm.archiveDeleteLabel': '归档并删除',
      'confirm.moveToTrashLabel': '移入回收站',
      'confirm.ackArchivePurge': '我已知晓：上述会话将被归档并永久删除，此操作不可恢复',
      'confirm.ackArchiveTrash': '我已知晓：上述会话将被归档并移入回收站',
      'confirm.ackPurge': '我已知晓：此操作不可恢复，确认永久删除上述会话',
      'confirm.ackDeletePermanent': '我已知晓：此操作不可恢复，确认永久删除上述会话',
      'confirm.ackDeleteTrash': '我已知晓：上述会话将被移入回收站',
      'confirm.bodyArchivePurge': '将先归档以下 {count} 个未归档会话，随后永久删除它们。此操作不可恢复，会话数据和工作区中的引用都会被清理：',
      'confirm.bodyArchiveTrash': '将先归档以下 {count} 个未归档会话，随后移入回收站。移入回收站后可在回收站中恢复或永久删除：',
      'confirm.bodyPurge': '将永久删除以下 {count} 个回收站会话。此操作不可恢复，会话数据会被彻底清理：',
      'confirm.bodyDeletePermanent': '将永久删除以下 {count} 个已归档会话。此操作不可恢复，会话数据和工作区中的引用都会被清理：',
      'confirm.bodyDeleteTrash': '将把以下 {count} 个已归档会话移入回收站，可在回收站中恢复或永久删除：',
      'confirm.noteArchiveRunningPermanent': '正在运行任务的会话会在归档时被跳过，不会被删除。',
      'confirm.noteArchiveRunningTrash': '正在运行任务的会话会在归档时被跳过，不会移入回收站。',
      'confirm.noteIgnoredPermanent': '另外 {count} 个未归档的已选会话不会被删除。',
      'confirm.noteIgnoredTrash': '另外 {count} 个未归档的已选会话不会进入回收站。',
      'confirm.footnoteDeletePermanent': '永久删除后无法恢复；正在运行任务的会话即使已勾选也会被跳过并提示。',
      'confirm.footnoteDeleteTrash': '正在运行任务的会话即使已勾选也会被跳过并提示。',
      'confirm.footnotePurge': '永久删除后无法恢复。',
      'main.title': '会话管理',
      'main.subtitle': '批量归档、取消归档、删除已归档会话，或将未归档会话归档后删除。已删除和归档并删除的会话会进入回收站，可在回收站中恢复或永久删除。正在运行任务的会话会被自动跳过。',
      'main.refresh': '刷新',
      'main.refreshing': '刷新中…',
      'stats.total': '全部会话',
      'stats.active': '未归档',
      'stats.archived': '已归档',
      'stats.trash': '回收站',
      'tabs.active': '未归档',
      'tabs.archived': '已归档',
      'tabs.trash': '回收站',
      'lang.label': '语言',
      'lang.zh': '中文',
      'lang.en': 'English',
      'filter.workspaceAria': '按工作区筛选',
      'filter.allWorkspaces': '全部工作区',
      'filter.unnamedWorkspace': '未命名工作区',
      'filter.timeFieldAria': '按创建或更新时间筛选',
      'filter.byUpdated': '按更新时间',
      'filter.byCreated': '按创建时间',
      'filter.timeRangeAria': '按时间范围筛选',
      'filter.allTime': '全部时间',
      'filter.last24h': '最近 24 小时',
      'filter.last7d': '最近 7 天',
      'filter.last30d': '最近 30 天',
      'filter.custom': '自定义日期',
      'filter.searchPlaceholder': '搜索标题或会话内容…',
      'filter.searchAria': '搜索会话',
      'filter.reset': '重置筛选',
      'filter.sinceCreated': '创建时间从',
      'filter.sinceUpdated': '更新时间从',
      'filter.to': '到',
      'filter.startDate': '开始日期',
      'filter.endDate': '结束日期',
      'filter.searching': '正在搜索…',
      'filter.trashSearchHint': '回收站中关键词仅匹配会话标题。',
      'filter.searchHint': '关键词同时匹配会话标题与会话内容。',
      'filter.searchUnavailableHint': '内容搜索暂不可用，当前仅按标题匹配。',
      'workspace.unknown': '未知工作区',
      'workspace.ungrouped': '未分组',
      'session.unnamed': '未命名会话',
      'session.noCwd': '未记录工作目录',
      'options.skipTrash': '不放入回收站,直接删除',
      'options.skipTrashHint': '一次性选项，退出会话管理页面后自动关闭。',
      'selection.summary': '已选 {selected} 个 · 当前显示 {shown} 个',
      'selection.clearAll': '取消全选',
      'selection.selectAll': '全选（{count}）',
      'selection.selectAllAria': '全选当前筛选结果',
      'action.archive': '归档所选',
      'action.archiveDelete': '归档并删除',
      'action.unarchive': '取消归档',
      'action.deleteArchived': '删除已归档',
      'action.restore': '恢复所选',
      'action.purge': '永久删除',
      'action.count': '（{count}）',
      'table.checkboxAria': '选择会话 {title}',
      'table.session': '会话标题',
      'table.workspace': '工作区',
      'table.movedToTrash': '移入回收站',
      'table.updatedAt': '更新时间',
      'table.status': '状态',
      'table.actions': '操作',
      'table.loading': '正在加载会话…',
      'table.loadFailed': '加载失败：{error}',
      'table.emptyTrash': '回收站是空的',
      'table.emptyFiltered': '没有符合条件的会话',
      'table.refreshFailed': '刷新失败：{error}',
      'status.archived': '已归档',
      'status.active': '未归档',
      'status.running': '运行中',
      'status.pinned': '置顶',
      'status.trash': '回收站',
      'row.archive': '归档',
      'row.restore': '恢复',
      'row.unarchive': '恢复',
      'row.delete': '删除',
      'row.permanentDelete': '永久删除',
      'overlay.title': '确认移入回收站',
      'overlay.ack': '我已知晓：上述会话将被移入回收站',
      'overlay.body': 'Agent 请求将以下 {count} 个已归档会话移入回收站。必须由你确认后才会执行；移入后可在回收站中恢复或永久删除：',
      'overlay.skippedIntro': '以下 {count} 个会话不会进入回收站：{items}',
      'overlay.skippedItem': '{title}（{reason}）',
      'overlay.reasonSep': '；',
      'overlay.timeoutNote': '点击“取消”或等待超时，不会改动任何会话。',
      'overlay.error': '操作失败：{error}',
      'overlay.toastSkippedPart': '，跳过 {count} 个（{reasons}）',
      'overlay.cancelled': '已取消操作，未改动任何会话。',
      'overlay.period': '。',
      'reason.unknownSession': '未知会话',
      'reason.notFound': '未找到该会话',
      'reason.alreadyArchived': '已经归档',
      'reason.runningSkipped': '会话正在运行，已跳过',
      'reason.notArchived': '尚未归档',
      'reason.alreadyArchivedSession': '已经是已归档会话',
      'reason.deleteOnlyArchived': '仅已归档会话可以删除',
      'reason.trashNotFound': '回收站中未找到该会话',
      'reason.stillActive': '会话仍处于活动状态，无法安全删除',
      'reason.duplicateLocation': '原会话位置已存在同名会话',
      'reason.requestGone': '确认请求不存在或已处理',
      'reason.nothingToConfirm': '没有可提交确认的已归档且未运行的会话',
      'reason.archiveFailed': '归档失败：{error}',
      'reason.unarchiveFailed': '取消归档失败：{error}',
      'reason.closeFailed': '关闭会话失败：{error}',
      'reason.trashFailed': '移入回收站失败：{error}',
      'reason.purgeFailed': '永久删除失败：{error}',
      'reason.restoreFailed': '恢复失败：{error}',
      'reason.trashWarning': '会话已移入回收站，但清理工作区索引失败：{error}',
      'reason.purgeWarning': '会话文件已删除，但清理工作区索引失败：{error}',
      'reason.restoreRefsWarning': '会话文件已恢复，但写回工作区索引失败：{error}',
      'reason.restoreCleanupWarning': '会话已恢复，但清理回收站条目失败：{error}',
    }

    const EN = {
      'meta.tag': 'en',
      'nav.title': 'Session Manager',
      'error.serviceDisconnected': 'Session Manager service is not connected yet. Please refresh the page and try again',
      'error.requestFailed': 'Request failed',
      'notice.closeAria': 'Dismiss notice',
      'notice.close': 'Close',
      'notice.skippedPart': ', skipped {count}',
      'notice.reason': '{title}: {reason}',
      'notice.archive': 'Archived {done} session(s)',
      'notice.unarchive': 'Unarchived {done} session(s)',
      'notice.moveToTrash': 'Moved {done} session(s) to recycle bin',
      'notice.permanentDelete': 'Permanently deleted {done} session(s)',
      'notice.archiveTrash': 'Archived and moved {done} session(s) to recycle bin',
      'notice.archivePurge': 'Archived and permanently deleted {done} session(s)',
      'notice.restoreTrash': 'Restored {done} session(s) from recycle bin',
      'notice.purge': 'Permanently deleted {done} session(s)',
      'notice.archiveFailed': 'Archive failed: {error}',
      'notice.unarchiveFailed': 'Unarchive failed: {error}',
      'notice.moveToTrashFailed': 'Move to recycle bin failed: {error}',
      'notice.permanentDeleteFailed': 'Permanent delete failed: {error}',
      'notice.archiveTrashFailed': 'Archive and move to recycle bin failed: {error}',
      'notice.archivePurgeFailed': 'Archive and permanently delete failed: {error}',
      'notice.restoreTrashFailed': 'Restore failed: {error}',
      'notice.purgeFailed': 'Permanent delete failed: {error}',
      'confirm.defaultAck': 'I understand this action cannot be undone. Continue.',
      'confirm.cancel': 'Cancel',
      'confirm.processing': 'Processing…',
      'confirm.permanentDelete': 'Delete permanently',
      'confirm.archivePurgeTitle': 'Archive and permanently delete sessions',
      'confirm.archiveTrashTitle': 'Archive and move to recycle bin',
      'confirm.purgeTitle': 'Permanently delete recycle bin sessions',
      'confirm.deletePermanentTitle': 'Permanently delete archived sessions',
      'confirm.deleteTrashTitle': 'Delete archived sessions',
      'confirm.archiveDeleteLabel': 'Archive and delete',
      'confirm.moveToTrashLabel': 'Move to recycle bin',
      'confirm.ackArchivePurge': 'I understand: these sessions will be archived and permanently deleted. This cannot be undone.',
      'confirm.ackArchiveTrash': 'I understand: these sessions will be archived and moved to the recycle bin.',
      'confirm.ackPurge': 'I understand: this cannot be undone. Permanently delete these sessions.',
      'confirm.ackDeletePermanent': 'I understand: this cannot be undone. Permanently delete these sessions.',
      'confirm.ackDeleteTrash': 'I understand: these sessions will be moved to the recycle bin.',
      'confirm.bodyArchivePurge': 'The following {count} unarchived session(s) will be archived first and then permanently deleted. This cannot be undone; session data and workspace references will be removed:',
      'confirm.bodyArchiveTrash': 'The following {count} unarchived session(s) will be archived first and then moved to the recycle bin. They can be restored or permanently deleted from the recycle bin:',
      'confirm.bodyPurge': 'The following {count} recycle bin session(s) will be permanently deleted. This cannot be undone; session data will be removed completely:',
      'confirm.bodyDeletePermanent': 'The following {count} archived session(s) will be permanently deleted. This cannot be undone; session data and workspace references will be removed:',
      'confirm.bodyDeleteTrash': 'The following {count} archived session(s) will be moved to the recycle bin. They can be restored or permanently deleted from the recycle bin:',
      'confirm.noteArchiveRunningPermanent': 'Running sessions are skipped during archiving and will not be deleted.',
      'confirm.noteArchiveRunningTrash': 'Running sessions are skipped during archiving and will not be moved to the recycle bin.',
      'confirm.noteIgnoredPermanent': '{count} other selected session(s) are not archived and will not be deleted.',
      'confirm.noteIgnoredTrash': '{count} other selected session(s) are not archived and will not be moved to the recycle bin.',
      'confirm.footnoteDeletePermanent': 'Permanent deletion cannot be undone. Running sessions are skipped and reported even if selected.',
      'confirm.footnoteDeleteTrash': 'Running sessions are skipped and reported even if selected.',
      'confirm.footnotePurge': 'Permanent deletion cannot be undone.',
      'main.title': 'Session Manager',
      'main.subtitle': 'Batch archive, unarchive, delete archived sessions, or archive unarchived sessions and then delete them. Deleted and archived-then-deleted sessions go to the recycle bin, where they can be restored or permanently deleted. Running sessions are skipped automatically.',
      'main.refresh': 'Refresh',
      'main.refreshing': 'Refreshing…',
      'stats.total': 'All sessions',
      'stats.active': 'Active',
      'stats.archived': 'Archived',
      'stats.trash': 'Recycle bin',
      'tabs.active': 'Active',
      'tabs.archived': 'Archived',
      'tabs.trash': 'Recycle bin',
      'lang.label': 'Language',
      'lang.zh': '中文',
      'lang.en': 'English',
      'filter.workspaceAria': 'Filter by workspace',
      'filter.allWorkspaces': 'All workspaces',
      'filter.unnamedWorkspace': 'Unnamed workspace',
      'filter.timeFieldAria': 'Filter by created or updated time',
      'filter.byUpdated': 'By updated time',
      'filter.byCreated': 'By created time',
      'filter.timeRangeAria': 'Filter by time range',
      'filter.allTime': 'All time',
      'filter.last24h': 'Last 24 hours',
      'filter.last7d': 'Last 7 days',
      'filter.last30d': 'Last 30 days',
      'filter.custom': 'Custom dates',
      'filter.searchPlaceholder': 'Search titles or session content…',
      'filter.searchAria': 'Search sessions',
      'filter.reset': 'Reset filters',
      'filter.sinceCreated': 'Created from',
      'filter.sinceUpdated': 'Updated from',
      'filter.to': 'to',
      'filter.startDate': 'Start date',
      'filter.endDate': 'End date',
      'filter.searching': 'Searching…',
      'filter.trashSearchHint': 'In the recycle bin, keywords only match session titles.',
      'filter.searchHint': 'Keywords match both session titles and session content.',
      'filter.searchUnavailableHint': 'Content search is unavailable; matching titles only.',
      'workspace.unknown': 'Unknown workspace',
      'workspace.ungrouped': 'Ungrouped',
      'session.unnamed': 'Untitled session',
      'session.noCwd': 'Working directory not recorded',
      'options.skipTrash': 'Delete directly without using the recycle bin',
      'options.skipTrashHint': 'One-time option. It turns off automatically when you leave this page.',
      'selection.summary': '{selected} selected · {shown} shown',
      'selection.clearAll': 'Clear selection',
      'selection.selectAll': 'Select all ({count})',
      'selection.selectAllAria': 'Select all filtered sessions',
      'action.archive': 'Archive selected',
      'action.archiveDelete': 'Archive and delete',
      'action.unarchive': 'Unarchive',
      'action.deleteArchived': 'Delete archived',
      'action.restore': 'Restore selected',
      'action.purge': 'Delete permanently',
      'action.count': ' ({count})',
      'table.checkboxAria': 'Select session {title}',
      'table.session': 'Session title',
      'table.workspace': 'Workspace',
      'table.movedToTrash': 'Moved to recycle bin',
      'table.updatedAt': 'Updated',
      'table.status': 'Status',
      'table.actions': 'Actions',
      'table.loading': 'Loading sessions…',
      'table.loadFailed': 'Failed to load: {error}',
      'table.emptyTrash': 'The recycle bin is empty',
      'table.emptyFiltered': 'No matching sessions',
      'table.refreshFailed': 'Refresh failed: {error}',
      'status.archived': 'Archived',
      'status.active': 'Active',
      'status.running': 'Running',
      'status.pinned': 'Pinned',
      'status.trash': 'Recycle bin',
      'row.archive': 'Archive',
      'row.restore': 'Restore',
      'row.unarchive': 'Unarchive',
      'row.delete': 'Delete',
      'row.permanentDelete': 'Delete permanently',
      'overlay.title': 'Confirm move to recycle bin',
      'overlay.ack': 'I understand: these sessions will be moved to the recycle bin.',
      'overlay.body': 'The Agent requests to move the following {count} archived session(s) to the recycle bin. This only happens after your confirmation. Once moved, they can be restored or permanently deleted from the recycle bin:',
      'overlay.skippedIntro': 'The following {count} session(s) will not be moved to the recycle bin: {items}',
      'overlay.skippedItem': '{title} ({reason})',
      'overlay.reasonSep': '; ',
      'overlay.timeoutNote': 'Clicking Cancel or letting the request time out will not change any session.',
      'overlay.error': 'Operation failed: {error}',
      'overlay.toastSkippedPart': ', skipped {count} ({reasons})',
      'overlay.cancelled': 'Cancelled. No sessions were changed.',
      'overlay.period': '.',
      'reason.unknownSession': 'Unknown session',
      'reason.notFound': 'Session not found',
      'reason.alreadyArchived': 'Already archived',
      'reason.runningSkipped': 'Session is running; skipped',
      'reason.notArchived': 'Not archived',
      'reason.alreadyArchivedSession': 'Already an archived session',
      'reason.deleteOnlyArchived': 'Only archived sessions can be deleted',
      'reason.trashNotFound': 'Session not found in recycle bin',
      'reason.stillActive': 'Session is still active and cannot be deleted safely',
      'reason.duplicateLocation': 'A session with the same ID already exists at its original location',
      'reason.requestGone': 'Confirmation request no longer exists or has already been handled',
      'reason.nothingToConfirm': 'No archived idle sessions are available to confirm',
      'reason.archiveFailed': 'Archive failed: {error}',
      'reason.unarchiveFailed': 'Unarchive failed: {error}',
      'reason.closeFailed': 'Failed to close session: {error}',
      'reason.trashFailed': 'Failed to move to recycle bin: {error}',
      'reason.purgeFailed': 'Permanent delete failed: {error}',
      'reason.restoreFailed': 'Restore failed: {error}',
      'reason.trashWarning': 'Session moved to recycle bin, but failed to clean workspace references: {error}',
      'reason.purgeWarning': 'Session files deleted, but failed to clean workspace references: {error}',
      'reason.restoreRefsWarning': 'Session files restored, but failed to write workspace references: {error}',
      'reason.restoreCleanupWarning': 'Session restored, but failed to clean the recycle bin entry: {error}',
    }

    const languageListeners = new Set()
    let storedLanguage = readStoredLanguage()
    let systemLanguage = 'zh'

    function readStoredLanguage() {
      try {
        if (typeof localStorage === 'undefined') return null
        const value = localStorage.getItem(LANG_STORAGE_KEY)
        return value === 'zh' || value === 'en' ? value : null
      } catch (error) {
        return null
      }
    }

    function normalizeLanguage(id) {
      return String(id || '').toLowerCase().startsWith('zh') ? 'zh' : 'en'
    }

    function currentLanguage() {
      return storedLanguage || systemLanguage
    }

    function notifyLanguage() {
      for (const listener of [...languageListeners]) {
        try { listener() } catch (error) { console.error('[ezsession-manager] language listener failed:', error) }
      }
    }

    function setPluginLanguage(id) {
      const next = normalizeLanguage(id)
      storedLanguage = next
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem(LANG_STORAGE_KEY, next)
      } catch (error) {
        // Private browsing may reject writes; the in-memory choice still works.
      }
      notifyLanguage()
    }

    function syncSystemLanguage(ctx) {
      const locale = localeService(ctx)
      let next = 'zh'
      try {
        if (locale && typeof locale.getSnapshot === 'function') {
          const snapshot = locale.getSnapshot()
          next = normalizeLanguage(snapshot && snapshot.active)
        }
      } catch (error) {
        // Keep the Chinese default when the locale service is unavailable.
      }
      if (next !== systemLanguage) {
        systemLanguage = next
        notifyLanguage()
      }
    }

    function formatTemplate(template, params) {
      if (!params) return template
      return String(template).replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
    }

    function tr(key, params) {
      const table = currentLanguage() === 'en' ? EN : ZH
      const template = table[key] !== undefined ? table[key] : (ZH[key] !== undefined ? ZH[key] : key)
      return formatTemplate(template, params)
    }

    function localeService(ctx) {
      if (!ctx) return null
      return ctx.locale || (typeof ctx.get === 'function' ? ctx.get('locale') : null)
    }

    function useLocaleRevision(ctx) {
      const [, setRevision] = useState(0)
      useEffect(() => {
        const listener = () => setRevision((value) => value + 1)
        languageListeners.add(listener)
        return () => { languageListeners.delete(listener) }
      }, [])
    }

    const REASON_PREFIXES = [
      ['归档失败：', 'reason.archiveFailed'],
      ['取消归档失败：', 'reason.unarchiveFailed'],
      ['关闭会话失败：', 'reason.closeFailed'],
      ['移入回收站失败：', 'reason.trashFailed'],
      ['永久删除失败：', 'reason.purgeFailed'],
      ['恢复失败：', 'reason.restoreFailed'],
      ['会话已移入回收站，但清理工作区索引失败：', 'reason.trashWarning'],
      ['会话文件已删除，但清理工作区索引失败：', 'reason.purgeWarning'],
      ['会话文件已恢复，但写回工作区索引失败：', 'reason.restoreRefsWarning'],
      ['会话已恢复，但清理回收站条目失败：', 'reason.restoreCleanupWarning'],
    ]

    const REASON_EXACT = {
      '未知会话': 'reason.unknownSession',
      '未找到该会话': 'reason.notFound',
      '已经归档': 'reason.alreadyArchived',
      '会话正在运行，已跳过': 'reason.runningSkipped',
      '尚未归档': 'reason.notArchived',
      '已经是已归档会话': 'reason.alreadyArchivedSession',
      '仅已归档会话可以删除': 'reason.deleteOnlyArchived',
      '回收站中未找到该会话': 'reason.trashNotFound',
      '会话仍处于活动状态，无法安全删除': 'reason.stillActive',
      '原会话位置已存在同名会话': 'reason.duplicateLocation',
      '确认请求不存在或已处理': 'reason.requestGone',
      '没有可提交确认的已归档且未运行的会话': 'reason.nothingToConfirm',
    }

    function localizedReason(text) {
      if (typeof text !== 'string' || !text) return text
      if (tr('meta.tag') === 'zh') return text
      const exact = REASON_EXACT[text]
      if (exact) return tr(exact)
      for (const [prefix, key] of REASON_PREFIXES) {
        if (text.startsWith(prefix)) return tr(key, { error: text.slice(prefix.length) })
      }
      return text
    }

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
      if (!api) throw new Error(tr('error.serviceDisconnected'))
      const response = await api[method](...args)
      if (response && response.ok) return response.value
      const message = response && response.error && response.error.message
      throw new Error(typeof message === 'string' && message ? localizedReason(message) : tr('error.requestFailed'))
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
      const details = skipped.map((item) => tr('notice.reason', {
        title: item.title || item.id,
        reason: localizedReason(item.reason),
      }))
      for (const warning of warnings) details.push(localizedReason(warning.message))
      let type = 'ok'
      if (details.length > 0) type = 'warn'
      if (done === 0 && skipped.length > 0) type = 'error'
      return {
        type,
        title: tr(`notice.${verb}`, { done }) + (skipped.length ? tr('notice.skippedPart', { count: skipped.length }) : ''),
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
          h('button', { type: 'button', style: textBtn, onClick: onClose, 'aria-label': tr('notice.closeAria') }, tr('notice.close'))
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
              h('span', null, ackLabel || tr('confirm.defaultAck'))
            )
            : null,
          h('div', { style: { display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' } },
            h('button', { type: 'button', style: withDisabled(btnBase, busy), disabled: busy, onClick: onCancel }, tr('confirm.cancel')),
            h('button', { type: 'button', style: withDisabled(dangerBtn, blocked), disabled: blocked, onClick: onConfirm }, busy ? tr('confirm.processing') : (confirmLabel || tr('confirm.permanentDelete')))
          )
        )
      )
    }

    function LanguageSwitch() {
      const zhActive = currentLanguage() === 'zh'
      const segBase = {
        height: '28px',
        padding: '0 10px',
        borderRadius: '7px',
        border: '1px solid transparent',
        background: 'transparent',
        color: C.muted,
        fontSize: '12px',
        lineHeight: 1,
        cursor: 'pointer',
        whiteSpace: 'nowrap',
      }
      const segActive = { ...segBase, background: C.bg, color: C.text, fontWeight: 600, border: `1px solid ${C.border}` }
      return h('div', {
        role: 'group',
        'aria-label': tr('lang.label'),
        style: { display: 'inline-flex', alignItems: 'center', gap: '2px', padding: '3px', borderRadius: '10px', background: C.bg2, border: `1px solid ${C.border}` },
      },
        h('button', { type: 'button', style: zhActive ? segActive : segBase, 'aria-pressed': zhActive, onClick: () => setPluginLanguage('zh') }, tr('lang.zh')),
        h('button', { type: 'button', style: !zhActive ? segActive : segBase, 'aria-pressed': !zhActive, onClick: () => setPluginLanguage('en') }, tr('lang.en'))
      )
    }

    // ------------------------------------------------------------------ main page

    function MainPage({ ctx, api }) {
      useLocaleRevision(ctx)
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
            options.push({ id: session.workspaceId, title: session.workspaceTitle || tr('workspace.unknown') })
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
          setNotice(makeNotice('archive', result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: tr('notice.archiveFailed', { error: errorText(error) }), details: [] })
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
          setNotice(makeNotice('unarchive', result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: tr('notice.unarchiveFailed', { error: errorText(error) }), details: [] })
        } finally {
          setBusy(false)
        }
      }

      async function runDelete(ids, permanent) {
        if (!ids.length) return
        const direct = permanent === true
        const verb = direct ? 'permanentDelete' : 'moveToTrash'
        setBusy(true)
        setNotice(null)
        try {
          const result = await call(api, 'delete', { ids, permanent: direct })
          setNotice(makeNotice(verb, result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: tr(`notice.${verb}Failed`, { error: errorText(error) }), details: [] })
        } finally {
          setBusy(false)
        }
      }

      async function runArchiveAndDelete(ids, permanent) {
        if (!ids.length) return
        const direct = permanent === true
        const verb = direct ? 'archivePurge' : 'archiveTrash'
        setBusy(true)
        setNotice(null)
        try {
          const result = await call(api, 'archiveAndDelete', { ids, permanent: direct })
          setNotice(makeNotice(verb, result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: tr(`notice.${verb}Failed`, { error: errorText(error) }), details: [] })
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
          setNotice(makeNotice('restoreTrash', result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: tr('notice.restoreTrashFailed', { error: errorText(error) }), details: [] })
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
          setNotice(makeNotice('purge', result))
          setConfirm(null)
          setSelected(new Set())
          refreshClientSessions(ctx)
          await load()
        } catch (error) {
          setNotice({ type: 'error', title: tr('notice.purgeFailed', { error: errorText(error) }), details: [] })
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
        ['active', tr('tabs.active'), counts.active],
        ['archived', tr('tabs.archived'), counts.archived],
        ['trash', tr('tabs.trash'), counts.trashed],
      ]

      // ---------------- render pieces

      const header = h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', marginBottom: '18px' } },
        h('div', null,
          h('h1', { style: { margin: '0 0 6px', fontSize: '24px', fontWeight: 600, color: C.text } }, tr('main.title')),
          h('p', { style: { margin: 0, fontSize: '13px', color: C.muted, lineHeight: '1.6' } },
            tr('main.subtitle'))
        ),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' } },
          h(LanguageSwitch),
          h('button', { type: 'button', style: withDisabled(btnBase, loading || busy), disabled: loading || busy, onClick: () => void load() },
            loading ? tr('main.refreshing') : tr('main.refresh'))
        )
      )

      const stats = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '14px' } },
        [
          ['stats.total', counts.total, C.text],
          ['stats.active', counts.active, C.success],
          ['stats.archived', counts.archived, '#E94359'],
          ['stats.trash', counts.trashed, '#D29922'],
        ].map(([labelKey, value, color]) => h('div', { key: labelKey, style: { ...card, padding: '14px 16px' } },
          h('div', { style: { fontSize: '12px', color: C.muted, marginBottom: '6px' } }, tr(labelKey)),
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
            'aria-label': tr('filter.workspaceAria'),
            onChange: (event) => setWorkspaceFilter(event.target.value),
          },
            h('option', { value: 'all' }, tr('filter.allWorkspaces')),
            workspaceOptions.map((workspace) => h('option', { key: workspace.id, value: workspace.id }, workspace.title || tr('filter.unnamedWorkspace')))
          ),
          h('select', {
            style: { ...inputStyle, minWidth: '120px' },
            value: timeField,
            'aria-label': tr('filter.timeFieldAria'),
            onChange: (event) => setTimeField(event.target.value),
          },
            h('option', { value: 'updatedAt' }, tr('filter.byUpdated')),
            h('option', { value: 'createdAt' }, tr('filter.byCreated'))
          ),
          h('select', {
            style: { ...inputStyle, minWidth: '130px' },
            value: timeRange,
            'aria-label': tr('filter.timeRangeAria'),
            onChange: (event) => setTimeRange(event.target.value),
          },
            h('option', { value: 'all' }, tr('filter.allTime')),
            h('option', { value: '24h' }, tr('filter.last24h')),
            h('option', { value: '7d' }, tr('filter.last7d')),
            h('option', { value: '30d' }, tr('filter.last30d')),
            h('option', { value: 'custom' }, tr('filter.custom'))
          ),
          h('input', {
            type: 'search',
            style: { ...inputStyle, flex: '1 1 200px', minWidth: '180px' },
            placeholder: tr('filter.searchPlaceholder'),
            value: keyword,
            'aria-label': tr('filter.searchAria'),
            onChange: (event) => setKeyword(event.target.value),
          }),
          hasActiveFilters
            ? h('button', { type: 'button', style: textBtn, onClick: resetFilters }, tr('filter.reset'))
            : null
        ),
        timeRange === 'custom'
          ? h('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '10px', fontSize: '12px', color: C.muted } },
            h('span', null, timeField === 'createdAt' ? tr('filter.sinceCreated') : tr('filter.sinceUpdated')),
            h('input', { type: 'date', style: inputStyle, value: customSince, 'aria-label': tr('filter.startDate'), onChange: (event) => setCustomSince(event.target.value) }),
            h('span', null, tr('filter.to')),
            h('input', { type: 'date', style: inputStyle, value: customUntil, 'aria-label': tr('filter.endDate'), onChange: (event) => setCustomUntil(event.target.value) })
          )
          : null,
        keyword.trim()
          ? h('div', { style: { marginTop: '8px', fontSize: '12px', color: (searchAvailable || tab === 'trash') ? C.faint : C.warn } },
            searching
              ? tr('filter.searching')
              : (tab === 'trash'
                ? tr('filter.trashSearchHint')
                : (searchAvailable ? tr('filter.searchHint') : tr('filter.searchUnavailableHint')))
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
            tr('options.skipTrash')
          ),
          h('span', { style: { fontSize: '12px', color: C.faint } }, tr('options.skipTrashHint'))
        )
        : null

      const actionBar = h('div', { style: { ...card, padding: '10px 14px', marginBottom: '12px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' } },
        h('div', { style: { flex: '1 1 auto', fontSize: '13px', color: C.muted, minWidth: '160px' } },
          tr('selection.summary', { selected: selectedSessions.length, shown: filtered.length })
        ),
        h('button', {
          type: 'button',
          style: withDisabled(btnBase, busy || filtered.length === 0),
          disabled: busy || filtered.length === 0,
          onClick: toggleAllVisible,
        }, allVisibleSelected ? tr('selection.clearAll') : tr('selection.selectAll', { count: filtered.length })),
        tab === 'active'
          ? h(React.Fragment, null,
            h('button', {
              type: 'button',
              style: withDisabled(btnBase, busy || selectedActive.length === 0),
              disabled: busy || selectedActive.length === 0,
              onClick: () => void runArchive(selectedActive.map((session) => session.id)),
            }, tr('action.archive') + (selectedActive.length ? tr('action.count', { count: selectedActive.length }) : '')),
            h('button', {
              type: 'button',
              style: withDisabled(dangerBtn, busy || selectedActive.length === 0),
              disabled: busy || selectedActive.length === 0,
              onClick: () => openArchiveDeleteConfirm(selectedActive),
            }, tr('action.archiveDelete') + (selectedActive.length ? tr('action.count', { count: selectedActive.length }) : ''))
          )
          : null,
        tab === 'archived'
          ? h(React.Fragment, null,
            h('button', {
              type: 'button',
              style: withDisabled(btnBase, busy || selectedArchived.length === 0),
              disabled: busy || selectedArchived.length === 0,
              onClick: () => void runUnarchive(selectedArchived.map((session) => session.id)),
            }, tr('action.unarchive') + (selectedArchived.length ? tr('action.count', { count: selectedArchived.length }) : '')),
            h('button', {
              type: 'button',
              style: withDisabled(dangerBtn, busy || selectedArchived.length === 0),
              disabled: busy || selectedArchived.length === 0,
              onClick: () => openDeleteConfirm(selectedSessions),
            }, tr('action.deleteArchived') + (selectedArchived.length ? tr('action.count', { count: selectedArchived.length }) : ''))
          )
          : null,
        tab === 'trash'
          ? h(React.Fragment, null,
            h('button', {
              type: 'button',
              style: withDisabled(btnBase, busy || selectedTrash.length === 0),
              disabled: busy || selectedTrash.length === 0,
              onClick: () => void runRestoreTrash(selectedTrash.map((session) => session.id)),
            }, tr('action.restore') + (selectedTrash.length ? tr('action.count', { count: selectedTrash.length }) : '')),
            h('button', {
              type: 'button',
              style: withDisabled(dangerBtn, busy || selectedTrash.length === 0),
              disabled: busy || selectedTrash.length === 0,
              onClick: () => openPurgeConfirm(selectedSessions),
            }, tr('action.purge') + (selectedTrash.length ? tr('action.count', { count: selectedTrash.length }) : ''))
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
                    'aria-label': tr('selection.selectAllAria'),
                    style: { accentColor: C.text, cursor: 'pointer' },
                    onChange: toggleAllVisible,
                  })
                ),
                h('th', { style: { padding: '10px 12px', fontWeight: 500 } }, tr('table.session')),
                h('th', { style: { padding: '10px 12px', fontWeight: 500, width: '170px' } }, tr('table.workspace')),
                h('th', { style: { padding: '10px 12px', fontWeight: 500, width: '150px' } }, tab === 'trash' ? tr('table.movedToTrash') : tr('table.updatedAt')),
                h('th', { style: { padding: '10px 12px', fontWeight: 500, width: '115px' } }, tr('table.status')),
                h('th', { style: { padding: '10px 12px', fontWeight: 500, width: '150px' } }, tr('table.actions'))
              )
            ),
            h('tbody', null,
              loading && snap.sessions.length === 0 && (snap.trash || []).length === 0
                ? h('tr', null, h('td', { colSpan: columnCount, style: { padding: '36px 16px', textAlign: 'center', color: C.muted } }, tr('table.loading')))
                : filtered.length === 0
                  ? h('tr', null, h('td', { colSpan: columnCount, style: { padding: '36px 16px', textAlign: 'center', color: C.muted } },
                    loadError ? tr('table.loadFailed', { error: loadError }) : (tab === 'trash' ? tr('table.emptyTrash') : tr('table.emptyFiltered'))))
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
                          'aria-label': tr('table.checkboxAria', { title: session.title || tr('session.unnamed') }),
                          style: { accentColor: C.text, cursor: 'pointer' },
                          onChange: () => toggleOne(session.id),
                        })
                      ),
                      h('td', { style: { padding: '10px 12px', verticalAlign: 'top' } },
                        h('div', { style: { fontWeight: 500, lineHeight: '1.5', wordBreak: 'break-word' } }, session.title || tr('session.unnamed')),
                        h('div', { style: { marginTop: '4px', fontSize: '11px', color: C.faint, lineHeight: '1.5', wordBreak: 'break-all' } },
                          session.cwd || tr('session.noCwd'))
                      ),
                      h('td', { style: { padding: '10px 12px', verticalAlign: 'top', color: C.muted } },
                        session.workspaceTitle || (session.workspaceId ? tr('workspace.unknown') : tr('workspace.ungrouped'))
                      ),
                      h('td', { style: { padding: '10px 12px', verticalAlign: 'top', color: C.muted, whiteSpace: 'nowrap' } },
                        fmtTime(tab === 'trash' ? session.trashedAt : session.updatedAt)),
                      h('td', { style: { padding: '10px 12px', verticalAlign: 'top' } },
                        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px' } },
                          tab === 'trash'
                            ? h(Badge, { color: C.warn }, tr('status.trash'))
                            : h(React.Fragment, null,
                              session.archived
                                ? h(Badge, { color: C.warn }, tr('status.archived'))
                                : h(Badge, { color: C.success }, tr('status.active')),
                              session.running ? h(Badge, { color: C.error }, tr('status.running')) : null,
                              session.pinned && !session.archived ? h(Badge, { color: C.faint }, tr('status.pinned')) : null
                            )
                        )
                      ),
                      h('td', { style: { padding: '10px 12px', verticalAlign: 'top' } },
                        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '2px' } },
                          tab === 'trash'
                            ? h(React.Fragment, null,
                              h('button', { type: 'button', style: textBtn, disabled: busy, onClick: () => void runRestoreTrash([session.id]) }, tr('row.restore')),
                              h('button', { type: 'button', style: { ...textBtn, color: C.error }, disabled: busy, onClick: () => openPurgeConfirm([session]) }, tr('row.permanentDelete'))
                            )
                            : h(React.Fragment, null,
                              tab === 'archived'
                                ? h('button', { type: 'button', style: textBtn, disabled: busy, onClick: () => void runUnarchive([session.id]) }, tr('row.unarchive'))
                                : h('button', { type: 'button', style: textBtn, disabled: busy, onClick: () => void runArchive([session.id]) }, tr('row.archive')),
                              tab === 'archived'
                                ? h('button', { type: 'button', style: { ...textBtn, color: C.error }, disabled: busy, onClick: () => openDeleteConfirm([session]) }, tr('row.delete'))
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
            ? (confirm.permanent ? tr('confirm.archivePurgeTitle') : tr('confirm.archiveTrashTitle'))
            : confirm.type === 'purge'
              ? tr('confirm.purgeTitle')
              : (confirm.permanent ? tr('confirm.deletePermanentTitle') : tr('confirm.deleteTrashTitle')),
          confirmLabel: confirm.type === 'archive-delete'
            ? tr('confirm.archiveDeleteLabel')
            : confirm.type === 'purge'
              ? tr('confirm.permanentDelete')
              : (confirm.permanent ? tr('confirm.permanentDelete') : tr('confirm.moveToTrashLabel')),
          busy,
          requireAck: true,
          ackLabel: confirm.type === 'archive-delete'
            ? (confirm.permanent
              ? tr('confirm.ackArchivePurge')
              : tr('confirm.ackArchiveTrash'))
            : confirm.type === 'purge'
              ? tr('confirm.ackPurge')
              : (confirm.permanent
                ? tr('confirm.ackDeletePermanent')
                : tr('confirm.ackDeleteTrash')),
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
                ? tr('confirm.bodyArchivePurge', { count: confirm.ids.length })
                : tr('confirm.bodyArchiveTrash', { count: confirm.ids.length }))
              : confirm.type === 'purge'
                ? tr('confirm.bodyPurge', { count: confirm.ids.length })
                : (confirm.permanent
                  ? tr('confirm.bodyDeletePermanent', { count: confirm.ids.length })
                  : tr('confirm.bodyDeleteTrash', { count: confirm.ids.length }))),
          h('ul', { style: { margin: '0 0 10px', paddingLeft: '18px', maxHeight: '220px', overflow: 'auto', fontSize: '13px', lineHeight: '1.8' } },
            confirm.titles.map((title, index) => h('li', { key: index }, title))),
          confirm.type === 'archive-delete'
            ? h('p', { style: { margin: 0, fontSize: '12px', color: C.faint, lineHeight: '1.7' } },
              confirm.permanent
                ? tr('confirm.noteArchiveRunningPermanent')
                : tr('confirm.noteArchiveRunningTrash'))
            : null,
          confirm.type === 'delete' && confirm.ignored > 0
            ? h('p', { style: { margin: '0 0 8px', fontSize: '12px', color: C.warn } },
              confirm.permanent
                ? tr('confirm.noteIgnoredPermanent', { count: confirm.ignored })
                : tr('confirm.noteIgnoredTrash', { count: confirm.ignored }))
            : null,
          confirm.type === 'delete'
            ? h('p', { style: { margin: 0, fontSize: '12px', color: C.faint, lineHeight: '1.7' } },
              confirm.permanent
                ? tr('confirm.footnoteDeletePermanent')
                : tr('confirm.footnoteDeleteTrash'))
            : confirm.type === 'purge'
              ? h('p', { style: { margin: 0, fontSize: '12px', color: C.faint, lineHeight: '1.7' } },
                tr('confirm.footnotePurge'))
            : null
        )
        : null

      return h('div', { style: { height: '100%', overflow: 'auto', padding: '24px 28px', boxSizing: 'border-box', color: C.text } },
        h('div', { style: { maxWidth: '1240px', margin: '0 auto' } },
          header,
          loadError && snap.sessions.length > 0
            ? h('div', { role: 'alert', style: { ...card, borderLeft: `4px solid ${C.error}`, padding: '10px 14px', marginBottom: '12px', color: C.error, fontSize: '13px' } },
              tr('table.refreshFailed', { error: loadError }))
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
      useLocaleRevision(ctx)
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
          showToast(skipped.length ? 'warn' : 'ok',
            tr('notice.moveToTrash', { done }) +
            (skipped.length
              ? tr('overlay.toastSkippedPart', {
                count: skipped.length,
                reasons: skipped.map((item) => localizedReason(item.reason)).join(tr('overlay.reasonSep')),
              })
              : '') +
            tr('overlay.period'))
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
          showToast('ok', tr('overlay.cancelled'))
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
            title: tr('overlay.title'),
            confirmLabel: tr('confirm.moveToTrashLabel'),
            busy,
            requireAck: true,
            ackLabel: tr('overlay.ack'),
            onCancel: () => void onCancel(),
            onConfirm: () => void onConfirm(),
          },
            h('p', { style: { margin: '0 0 10px', fontSize: '13px', color: C.muted, lineHeight: '1.7' } },
              tr('overlay.body', { count: current.sessions.length })),
            h('ul', { style: { margin: '0 0 10px', paddingLeft: '18px', maxHeight: '220px', overflow: 'auto', fontSize: '13px', lineHeight: '1.8' } },
              current.sessions.map((session) => h('li', { key: session.id }, session.title || session.id))),
            current.skipped && current.skipped.length > 0
              ? h('p', { style: { margin: '0 0 8px', fontSize: '12px', color: C.warn, lineHeight: '1.7' } },
                tr('overlay.skippedIntro', {
                  count: current.skipped.length,
                  items: current.skipped.map((item) => tr('overlay.skippedItem', {
                    title: item.title || item.id,
                    reason: localizedReason(item.reason),
                  })).join(tr('overlay.reasonSep')),
                }))
              : null,
            h('p', { style: { margin: 0, fontSize: '12px', color: C.faint, lineHeight: '1.7' } },
              tr('overlay.timeoutNote')),
            error ? h('p', { style: { margin: '8px 0 0', fontSize: '12px', color: C.error } }, tr('overlay.error', { error: localizedReason(error) })) : null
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
      syncSystemLanguage(ctx)
      if (ctx.locale && typeof ctx.locale.subscribe === 'function') {
        ctx.effect(() => {
          syncSystemLanguage(ctx)
          return ctx.locale.subscribe(() => syncSystemLanguage(ctx))
        }, 'ezsession-manager.follow-dsh-language')
      }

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
          key: 'ezsession-manager',
        }, () => h(MainPage, { ctx, api }))
      })

      ctx.slots.inject('sidebar.panellist', function* () {
        yield ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'ezsession-manager',
          order: 10,
          label: '会话 / Sessions',
        }, PanelIcon)
      })

      ctx.slots.inject('shell.overlay', function* () {
        yield ctx.slots.register({
          name: 'shell.overlay',
          id: 'ezsession-manager.confirm',
        }, () => h(ConfirmOverlay, { ctx, api }))
      })
    }

    return {
      name: 'ezsession-manager',
      inject: ['slots', 'remote', 'locale'],
      apply,
    }
  },
})
