# ezsession-manager

A session management plugin for DeepSeek Harness: browse, filter, bulk archive, restore, and delete sessions, with a built-in recycle bin and an option to archive and delete active sessions.

[中文 README](./README_ZH.md)

## Features

- A pinned **Session Manager** entry in the sidebar with a dedicated management page.
- Multi-dimensional filtering: archive status (Active / Archived / Recycle Bin), workspace, time range (by created or updated time, with last 24 hours / 7 days / 30 days and custom dates), and keywords (titles and session content).
- Select sessions manually or select all visible results with one click; supports bulk archive, bulk unarchive, bulk move to Recycle Bin, restore from Recycle Bin, and permanent deletion.
- Context-aware actions: the Active tab offers **Archive selected** and **Archive and delete**; the Archived tab offers **Unarchive** and **Delete archived**; the Recycle Bin tab offers **Restore selected** and **Permanently delete**.
- A one-time **Delete directly without using the recycle bin** option on the Active and Archived tabs: when checked, **Archive and delete** and **Delete archived** skip the Recycle Bin and permanently delete sessions. The confirmation dialog still requires ticking its second-confirmation checkbox, and the option resets automatically after leaving the Session Manager page.
- Deleted sessions (from the Archived tab, Archive and delete, or Agent confirmation) are moved to the Recycle Bin, where they can be restored or permanently deleted.
- Sessions with a running task are skipped automatically with an explanation; running status is checked before both archiving and deletion.
- Before moving or deleting a session, the plugin disposes its DSH Agent lifecycle (stops the task, closes data handles, and removes it from the live session list) so deleted sessions do not reappear as "zombie sessions" in the sidebar.
- Moving to the Recycle Bin and permanent deletion both show the affected session list and require ticking a second-confirmation checkbox. Moving to the Recycle Bin cleans workspace registry / archive / pin references while preserving session files and projection cache; permanent deletion only removes data already in the Recycle Bin and does not touch other attachments or exports.
- Built-in Agent tools: `session_manager_list`, `session_manager_archive`, `session_manager_unarchive`, and `session_manager_delete`. When an Agent deletes an archived session, a confirmation dialog appears in the DSH Web UI and the session is moved to the Recycle Bin only after the user confirms (timeout or cancel leaves all sessions untouched).
- Chinese / English UI switch in the Session Manager header. It only changes the plugin page and is remembered in the browser; it does not change the language of the rest of DeepSeek Harness.

## Installation

Install directly from npm (repository: https://github.com/zhenxunawa/EzSession-manager):

```bash
dsh plugin add ezsession-manager
```

For local development, install this package in the DSH profile directory and add it to `dsh.profile.bundles` (you can also use the desktop Plugin Manager):

```bash
pnpm add link:<path-to>/session-manager
```

```json
{
  "dsh": {
    "profile": {
      "bundles": ["...", "ezsession-manager"]
    }
  }
}
```

## Development

- `lib/index.js`: Host service, Typert Remote methods, and Agent tools.
- `lib/client.js`: Web client page and confirmation overlay.
- `cordis.patch.yml`: Bundle insertion entry.

Implementation note: DSH's public API currently has no "delete session" method. Before moving or deleting session files, the plugin locates and releases the Cordis effect `agentLoop.lifecycle(<sessionId>)` (the same lifecycle scope released by the official `AgentHandle.dispose()`), which stops the Agent, closes session data, and emits `session/disposed` / `api-session/removed` so live session lists and the left sidebar stay in sync. Only after that does the plugin process the session directory, projection cache, and workspace references on disk.
