/* Public room delivery UI; group lessons and cabinet storage are independent. */
'use strict';
let inkOutbox = null, inkDeliveryCapability = false, inkDeliveryTimer = null;
let inkDeliveryUnavailable = false, inkStructurePending = false, inkRoomTtlMs = null;
let inkSnapshotConfirmed = false;
let gestureInkContext = null, textInkContext = null;

function deliveryScopeMatches() {
  return inkOutbox && inkOutbox.scope.server === shared.server
    && inkOutbox.scope.roomId === shared.roomId
    && inkOutbox.scope.participantId === shared.me?.participantId;
}
function deliveryContext() {
  return inkDeliveryCapability && deliveryScopeMatches() ? {
    pageId: page().id, pageEpoch: page().pageEpoch || 0,
    controlVersion: shared.controlVersion, outbox: inkOutbox
  } : null;
}
function deliveryPending() { return !!inkOutbox && (!!inkOutbox.fault || inkOutbox.active().length > 0); }
// Only leaveRoom removes the active room. A transient disconnect retains
// its id and must never turn pending operations into an abandoned archive.
function deliveryRoomEnded() { return !!inkOutbox && !shared.roomId && !!shared.roomError; }
function finishRoomDelivery() {
  clearTimeout(inkDeliveryTimer);
  inkDeliveryTimer = null;
  inkStructurePending = inkSnapshotConfirmed = inkDeliveryCapability = inkDeliveryUnavailable = false;
  inkRoomTtlMs = null;
  updateInkDeliveryStatus();
}
function deliveryBlocksWriting() {
  return inkStructurePending || (!!inkOutbox && (inkOutbox.blocked() || inkDeliveryUnavailable
    || (deliveryPending() && (!deliveryScopeMatches() || !inkDeliveryCapability))));
}
function deliveryAwaitsSheet() { return !!(shared.roomId && inkDeliveryCapability && (!inkSnapshotConfirmed || inkStructurePending)); }
function deliveryAllowsHistory() {
  if (deliveryAwaitsSheet()) { boardMessage('Дождитесь обновления листа.'); return false; }
  if (deliveryPending()) {
    if (deliveryRoomEnded()) {
      boardMessage('Скачайте записи и нажмите «Оставить копию и продолжить» под доской.');
      return false;
    }
    boardMessage('Дождитесь сохранения штрихов. Если отправка отклонена, скачайте локальную копию.');
    return false;
  }
  return true;
}
function updateInkDeliveryStatus() {
  const output = document.getElementById('inkSaveStatus');
  if (!output) return;
  let message = '', kind = '';
  if (inkDeliveryUnavailable) { message = 'Сервер не подтверждает сохранение. Записи остаются в локальной копии.'; kind = 'bad'; }
  else if (inkOutbox?.fault) { message = 'Локальная копия не записана. Оставьте вкладку открытой или скачайте записи.'; kind = 'bad'; }
  else if (deliveryRoomEnded() && deliveryPending()) { message = 'Комната недоступна. Скачайте неотправленные записи и нажмите «Оставить копию и продолжить».'; kind = 'bad'; }
  else if (inkOutbox?.rejected().length) { message = 'Есть неотправленные записи: лист или право писать изменились. Скачайте копию.'; kind = 'bad'; }
  else if (inkOutbox?.pending().length) { message = `Ждут сохранения: ${inkOutbox.pending().length}`; kind = 'wait'; }
  else if (drawing || (!editor.classList.contains('hidden') && editor.value.trim())) { message = 'Запись ещё не завершена'; kind = 'wait'; }
  else if (shared.roomId && !shared.connected) { message = 'Нет связи с комнатой'; kind = 'wait'; }
  else if (shared.roomId && (!roomStateReceived || !inkSnapshotConfirmed || pendingHistory || inkStructurePending)) { message = 'Ждём подтверждения комнаты'; kind = 'wait'; }
  else if (inkOutbox?.list().some(record => record.status === 'archived')) { message = 'Неотправленные записи оставлены в локальной копии'; kind = 'wait'; }
  else if (shared.roomId && inkDeliveryCapability) { message = 'Штрихи сохранены на сервере'; kind = 'ok'; }
  else if (shared.roomId) { message = 'Временная комната: сохраните лист в PNG'; kind = 'wait'; }
  else message = 'Локальная доска';
  const panel = document.getElementById('inkDeliveryPanel');
  if (panel) panel.hidden = !shared.roomId && !(inkOutbox?.records.size || inkOutbox?.fault);
  const retention = document.getElementById('inkRetentionNote');
  retention.hidden = !inkDeliveryCapability || !Number.isFinite(inkRoomTtlMs);
  if (!retention.hidden) retention.textContent = `Комната хранится ${Math.round(inkRoomTtlMs / 3600000 * 10) / 10} ч без участников. Для архива скачайте PNG.`;
  output.textContent = message; output.className = `status ${kind}`.trim();
  output.dataset.delivery = kind === 'ok' ? 'saved' : kind === 'bad' ? 'blocked' : 'pending';
  document.getElementById('downloadPendingInk').hidden = !(inkOutbox?.records.size || inkOutbox?.fault);
  document.getElementById('retryPendingInk').hidden = !deliveryPending() || (deliveryRoomEnded() && !inkOutbox.fault);
  document.getElementById('archiveRejectedInk').hidden = !inkOutbox?.rejected().length
    && !(deliveryRoomEnded() && inkOutbox.pending().length);
}
function inkParticipantKey({ server, roomId } = shared) {
  return 'mathexam.inkParticipant.v1.' + JSON.stringify([server, roomId, shared.role]);
}
function openInkOutbox(participantId, { temporary = false, server = shared.server, roomId = shared.roomId } = {}) {
  let foundRecord = false;
  const outbox = new BoardDelivery.Outbox({
    storage: { get length() { return localStorage.length; }, key: i => localStorage.key(i),
      getItem(key) { foundRecord = true; return localStorage.getItem(key); },
      setItem: (key, value) => localStorage.setItem(key, value),
      removeItem: key => localStorage.removeItem(key) },
    scope: { server, roomId, participantId },
    id: genObjectId, changed: () => { updateInkDeliveryStatus(); scheduleRender(); }
  });
  // Outbox reads values only for this participant in this room. A temporary
  // server needs no queue if the browser denies even key enumeration. Once a
  // matching key is seen, keep the queue even if its value cannot be read.
  if (temporary && outbox.fault && !foundRecord) return null;
  return outbox;
}
// An expired room can reject a reloaded tab before its first room:state.
// Only the participant previously accepted in this tab may see their copy.
// This hint is never used to join a room, grant control or send operations.
function recoverLostInk() {
  if (inkOutbox || !shared.roomId || !shared.token) return;
  let participant;
  try { participant = sessionStorage.getItem(inkParticipantKey()); } catch (_) { return; }
  if (participant && /^[A-Za-z0-9_-]{6,96}$/.test(participant)) {
    const queue = openInkOutbox(participant, { temporary: true });
    if (queue?.records.size || queue?.fault) inkOutbox = queue;
  }
}
// The draft id is tab-specific. Link only its own local outbox, never
// discover other rooms by listing all localStorage keys.
function rememberDraftInk() {
  if (!privateDraftId || shared.role !== 'teacher' || !(inkOutbox?.records.size || inkOutbox?.fault) ||
      inkOutbox.scope.roomId !== shared.roomId || inkOutbox.scope.server !== shared.server) return;
  try {
    sessionStorage.setItem(privateSheetKey(privateDraftId) + '.ink', JSON.stringify(inkOutbox.scope));
  } catch (_) { boardMessage('Перед закрытием вкладки скачайте неотправленные записи.'); }
}
function recoverDraftInk() {
  if (inkOutbox || shared.role !== 'teacher' || !privateDraftId || shared.roomId) return;
  try {
    const key = privateSheetKey(privateDraftId);
    if (!sessionStorage.getItem(key)) return;
    const scope = JSON.parse(sessionStorage.getItem(key + '.ink'));
    if (typeof scope?.roomId !== 'string' || !scope.roomId || scope.server !== shared.server || !/^[A-Za-z0-9_-]{6,96}$/.test(scope.participantId) ||
        scope.participantId !== sessionStorage.getItem(inkParticipantKey(scope))) return;
    const queue = openInkOutbox(scope.participantId, { server: scope.server, roomId: scope.roomId });
    if (!queue?.records.size && !queue?.fault) return;
    inkOutbox = queue;
    shared.roomError = 'Открыта локальная копия';
  } catch (_) {}
}
function activateInkDelivery(payload) {
  inkSnapshotConfirmed = !!payload?.state;
  if (Number.isFinite(payload?.state?.roomTtlMs)) inkRoomTtlMs = payload.state.roomTtlMs;
  const capability = payload?.state?.inkDelivery || payload?.inkDelivery;
  const durable = capability?.version === 1 && capability.durable === true;
  inkDeliveryUnavailable = !durable && ((inkDeliveryCapability || inkDeliveryUnavailable || deliveryPending()) && deliveryScopeMatches());
  inkDeliveryCapability = durable;
  if (!shared.me?.participantId || !shared.roomId) return;
  if (!deliveryScopeMatches()) {
    // A failed room's memory-only records must remain exportable.
    if (deliveryPending()) { updateInkDeliveryStatus(); return; }
    inkOutbox?.close();
    inkOutbox = openInkOutbox(shared.me.participantId, { temporary: !durable });
    if (inkOutbox) {
      try { sessionStorage.setItem(inkParticipantKey(), shared.me.participantId); } catch (_) {}
    }
  }
  updateInkDeliveryStatus();
  if (payload?.state && !inkDeliveryTimer) flushPendingInk();
}
function queueCompletedInk(stroke, context) {
  if (!context) return false;
  const queue = context.outbox;
  const record = queue.enqueue({ pageId: context.pageId, pageEpoch: context.pageEpoch,
    controlVersion: context.controlVersion,
    eventName: stroke.kind === 'text' ? 'board:text-add' : 'board:stroke-end', stroke });
  if (!record) {
    // This path is only possible when storage failed during an already active
    // gesture. Keep that final gesture in memory for export, without sending.
    const held = { version: 1, scope: { ...queue.scope }, opId: genObjectId(), ...context,
      eventName: stroke.kind === 'text' ? 'board:text-add' : 'board:stroke-end',
      stroke: JSON.parse(JSON.stringify(stroke)), status: 'pending', createdAt: Date.now() };
    delete held.outbox;
    queue.records.set(held.opId, held); queue.fault = 'storage';
  }
  updateInkDeliveryStatus(); scheduleRender(); flushPendingInk(); return true;
}
function strokesWithPendingInk(sheet) {
  if (!deliveryScopeMatches()) return sheet.strokes;
  const ids = new Set(sheet.strokes.map(stroke => stroke.objectId));
  return sheet.strokes.concat(inkOutbox.pending().filter(record => record.pageId === sheet.id
    && record.pageEpoch === (sheet.pageEpoch || 0) && !ids.has(record.stroke.objectId)).map(record => record.stroke));
}
async function flushPendingInk() {
  clearTimeout(inkDeliveryTimer); inkDeliveryTimer = null;
  if (!inkDeliveryCapability || !deliveryScopeMatches() || !shared.connected || !roomStateReceived || !inkSnapshotConfirmed
    || inkOutbox.busy || inkOutbox.closed || inkOutbox.fault || !inkOutbox.pending().length) return;
  const queue = inkOutbox, socket = shared.socket, roomId = shared.roomId;
  const batchDelivered = await queue.flush(record => new Promise((resolve, reject) => {
    if (shared.socket !== socket || !shared.connected || shared.roomId !== roomId || !deliveryScopeMatches()) { reject(new Error('disconnected')); return; }
    const { opId, pageId, pageEpoch, controlVersion, eventName, stroke } = record;
    socket.timeout(5000).emit('board:ink-commit', roomPayload({ role: shared.role,
      opId, pageId, pageEpoch, controlVersion, eventName, stroke }), (error, ack) => {
      if (error) { reject(error); return; }
      // A receipt confirms persistence in the original room. Only a later
      // ordered snapshot shows what to copy after an undo, erase or duplicate.
      if (ack?.ok && ack.opId === opId && ack.roomId === roomId && shared.socket === socket && deliveryScopeMatches()) {
        inkSnapshotConfirmed = false;
      }
      resolve(ack);
    });
  }));
  if (queue !== inkOutbox || !shared.connected) return;
  if (shared.socket !== socket) {
    // A reconnect can finish before the old socket's ACK timeout. The new
    // room:state saw busy=true; explicitly resume its queue once that ends.
    if (deliveryScopeMatches()) inkDeliveryTimer = setTimeout(() => { inkDeliveryTimer = null; flushPendingInk(); }, 0);
    return;
  }
  // New strokes written during a successful batch should leave on the next
  // room snapshot immediately. Only a failed attempt needs a retry delay.
  if (!batchDelivered && queue.pending().length && !queue.fault) inkDeliveryTimer = setTimeout(() => { inkDeliveryTimer = null; flushPendingInk(); }, 2500);
  socket.emit('room:state', { boardRefresh: true });
}
function downloadPendingInk() {
  if (!inkOutbox) return;
  const blob = new Blob([JSON.stringify(inkOutbox.export(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = 'mathexam-unsent-ink.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function bindInkDelivery() {
  recoverDraftInk();
  recoverLostInk();
  document.getElementById('downloadPendingInk').onclick = downloadPendingInk;
  document.getElementById('retryPendingInk').onclick = () => {
    inkOutbox?.retryStorage(); updateControlUi();
    if (deliveryAwaitsSheet() && roomReady() && !inkOutbox?.busy) {
      shared.socket.emit('room:state', { boardRefresh: true });
    } else flushPendingInk();
  };
  document.getElementById('archiveRejectedInk').onclick = () => {
    if (deliveryRoomEnded()) {
      inkOutbox.archiveClosedRoom();
      if (!deliveryPending()) boardMessage('');
    }
    else inkOutbox?.archiveRejected();
    updateControlUi(); updateInkDeliveryStatus(); scheduleRender();
  };
  editor.addEventListener('input', updateInkDeliveryStatus);
  addEventListener('storage', event => {
    if (inkOutbox && (!event.key || event.key.startsWith(inkOutbox.prefix))) {
      inkOutbox.load(); updateInkDeliveryStatus(); scheduleRender(); flushPendingInk();
    }
  });
  addEventListener('beforeunload', event => {
    if (deliveryPending() || drawing || (!editor.classList.contains('hidden') && editor.value.trim())) {
      event.preventDefault(); event.returnValue = '';
    }
  });
  updateInkDeliveryStatus();
}

function markInkStructurePending(name) {
  if (inkDeliveryCapability && ['board:page-add','board:page-delete','board:clear-page','board:stroke-undo','board:stroke-redo','board:bg-change'].includes(name)) {
    inkStructurePending = true; updateInkDeliveryStatus(); return true;
  }
  return false;
}
