# Individual board: visible disconnect and recovery (2026-11-25)

- Task: BOARD_RECONNECT_20261125
- Base: 85a9971123fc752390c63f9a59e4bcd1be40378e
- Branch: fix/individual-board-reconnect-20261125
- Review level: HIGH (shared room state, reconnection, local data).
- START: owner explicitly requested this task.
- Release: [standing owner authorization](../OWNER_RELEASE_AUTHORIZATION.md), after required checks.

## Evidence and scope

Teacher reported pupil saw old records. Open teacher tab showed invalid session, local board and disabled synchronization. The server's room lifetime/storage is unchanged. Existing client allowed teacher to write during a temporary transport outage and could replace optimistic local records on rejoin. This task targets only the individual board: truthful room status, writer lock before room acceptance, safe retry, local teacher recovery copies and explicit new-room flow. No changes to trainer banks, server auth, group board, TTL, API usage or student accounts.

## Acceptance

- During known-room loss, both roles are read-only until authenticated room state; the transport handshake alone is not enough. If only the pupil disconnects, the connected teacher sees a distinct offline-pupil notice and may keep writing to the server. Late drawing/control/participant events cannot mutate a disconnected board.
- Permanent rejection keeps teacher local records usable and visibly identifies the need for a new invitation.
- The authoritative room snapshot wins; unconfirmed teacher objects/pages are retained as separate browser-tab recovery copies, never silently replayed.
- Teacher can download or explicitly open a recovery copy locally; the previous local view is separately protected when opening an older copy. Storage failures are visible. Credentials are excluded from recovery snapshots. No server-side persistence or guarantee for unsent student changes.
- Two-client regression covers disconnection, blocked writes, restoration and subsequent delivery; existing terminal/bridge tests remain required.

## Checks / rollback

Run `tools/board-room-error.test.cjs`, `tools/board-writing.browser.cjs`, picker/registry and all applicable CI; verify exact head, independent technical review and production before merge/release. External provider audit not requested. Local container cannot resolve GitHub, so complete local execution is unavailable; use CI. Roll back by reverting this scoped client/test commit; no server data migration.

## Execution
Draft until required gates and independent technical review complete.
## Follow-up: initial trainer-state race (2026-11-25)

Fleet audit #755 run 45480897299: 60/74 passed, 14 observed real SDK state with no accepted host trainer state. Code review identified a possible shared initialization race: an explicit empty authoritative room snapshot may overwrite the initial SDK publication. Request the actual live adapter state again only for the current authorized writer and the same hydrated bridge when the authoritative initialized room explicitly has no trainer state. Never reuse a cached state, bypass permissions, or rehydrate the frame. Added deterministic late-empty, read-only and nonempty-authority regression cases. Existing reconnect checks remain in force. Main advanced through verified #752; merged its picker cache version without changing its trainer, catalog or SEO files. Full candidate CI and fleet evidence still required.

## Room and recovery isolation (2026-11-29)

“Новая комната с чистого листа” opens an empty sheet and reloads the selected trainer. “Новая комната с текущими записями” carries the teacher's sheet and supported prepared trainer state. Returning to a valid teacher room URL restores that room's authoritative state. Local recovery copies open as private drafts in the teacher tab and can be reloaded without joining a room. A terminal rejection detaches the tab from the room, including when local storage is full.

The two-client local browser gate covers a teacher switching A → B → A, restoring a backup, losing a room permanently, and reconnecting automatically while the pupil holds control and continues writing. The room and registry gates cover fresh, continued and rejected sessions. A release rollback reverts the scoped PR and restores the previous static individual-board client. No server migration is involved.

## 3 декабря. Если комната исчезла во время урока

Учитель получает подсказку о сохранении видимого фрагмента в PNG из открытой вкладки и переносе записей в новую комнату. Если учитель открыл старую ссылку во вкладке без сохранённого сеанса, подсказка направляет его в исходную вкладку урока, где могут оставаться записи. Ученику предлагается получить новую ссылку от учителя. При смене комнаты прежняя ссылка и авторство перенесённых объектов не восстанавливаются. В изолированном браузерном прогоне PNG до остановки локального сервера, после её обнаружения и после переноса совпали побайтно. [Наблюдение и проверка](https://github.com/ladynata-cloud/math-exam-fipi/pull/686#issuecomment-7357668149).
