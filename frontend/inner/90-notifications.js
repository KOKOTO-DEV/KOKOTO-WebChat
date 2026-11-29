// [KWC 유지보수 주석 / KWC maintenance notes]
// 브라우저 Notification API, 계정 공통 알림함, Web Push eligibility, 계정 전체 active-private-view 억제 규칙을 담당한다.
// This fragment handles Browser Notification API output, the account-wide notification inbox, Web Push eligibility, and account-wide active-private-view suppression.
// DM/그룹 알림은 같은 계정의 어느 활성 KWC 화면이 정확한 대화를 보고 있으면 억제되어야 하며, 단순히 현재 탭의 modal 상태만 보면 안 된다.
// DM/group alerts must be suppressed when any active KWC client on the account is viewing that exact conversation; checking only the current tab modal is insufficient.
// 알림 설정 체크박스는 브라우저 알림과 Push의 공통 카테고리 정책이고, 실제 전송 가능 여부는 브라우저 지원/권한/subscription 상태에서 추가로 결정된다.
// Notification preference checkboxes are shared category policy for browser notifications and Push; actual delivery still depends on browser support, permission, and subscription state.


  const NOTIFICATION_INBOX_OWNER_KEY = "kwc.notificationInboxOwner";

  function currentNotificationInboxOwner() {
    return authenticatedSession() && state.userUuid ? String(state.userUuid).trim().toLowerCase() : "";
  }

  function legacyLocalNotificationInboxSnapshot() {
    const current = currentNotificationInboxOwner();
    if (!current) return null;
    try {
      const owner = String(localStorage.getItem(NOTIFICATION_INBOX_OWNER_KEY) || "").trim().toLowerCase();
      // The legacy inbox key was account-associated through this owner marker. Never
      // import another account's browser-local notifications into the current account.
      if (!owner || owner !== current) return null;
      const parsed = JSON.parse(localStorage.getItem(NOTIFICATION_INBOX_KEY) || "[]");
      const items = Array.isArray(parsed) ? parsed.filter(Boolean).slice(0, 100).map(normalizeNotificationInboxItem) : [];
      const rawReadAt = Number(localStorage.getItem(NOTIFICATION_INBOX_READ_AT_KEY) || "0");
      const readAt = Number.isFinite(rawReadAt) ? Math.max(0, rawReadAt) : 0;
      return {items, readAt};
    } catch (_) {
      return null;
    }
  }

  function clearLegacyLocalNotificationInbox() {
    try {
      localStorage.removeItem(NOTIFICATION_INBOX_KEY);
      localStorage.removeItem(NOTIFICATION_INBOX_READ_AT_KEY);
      localStorage.removeItem(NOTIFICATION_INBOX_OWNER_KEY);
    } catch (_) {}
  }

  async function migrateLegacyLocalNotificationInbox(snapshot) {
    if (!snapshot || (!snapshot.items?.length && !snapshot.readAt)) return true;
    try {
      // Legacy localStorage kept newest-first. Import oldest-first so the canonical
      // server list finishes in the same newest-first order. The server preserves the
      // original timestamp and de-duplicates retries, making an interrupted migration safe.
      const items = Array.isArray(snapshot.items) ? snapshot.items.slice(0, 100).reverse() : [];
      let latest = null;
      for (const item of items) {
        const entry = normalizeNotificationInboxItem(item);
        const res = await api("/preferences/notification-inbox", {
          method: "POST",
          body: JSON.stringify({
            action: "add",
            time: String(Math.max(0, Number(entry.time || 0) || 0)),
            type: entry.type,
            title: entry.title,
            body: entry.body,
            messageId: entry.messageId,
            dmThreadId: entry.dmThreadId,
            dmMessageId: entry.dmMessageId,
            groupRoomId: entry.groupRoomId,
            groupMessageId: entry.groupMessageId,
            url: entry.url,
            tag: entry.tag
          }),
          timeoutMs: 8000
        });
        latest = res && res.inbox ? res.inbox : latest;
      }
      if (snapshot.readAt > 0) {
        const res = await api("/preferences/notification-inbox", {
          method: "POST",
          body: JSON.stringify({action: "merge-read", readAt: String(snapshot.readAt)}),
          timeoutMs: 8000
        });
        latest = res && res.inbox ? res.inbox : latest;
      }
      if (latest) applyNotificationInboxState(latest);
      clearLegacyLocalNotificationInbox();
      return true;
    } catch (_) {
      // Keep legacy data for a later retry. Server-side de-duplication prevents a
      // partially completed migration from duplicating already imported entries.
      return false;
    }
  }

  function normalizeNotificationInboxItem(item) {
    item = item && typeof item === "object" ? item : {};
    const now = Date.now();
    return {
      id: String(item.id || ("n" + now + "-" + Math.random().toString(36).slice(2, 8))),
      time: Number(item.time || now),
      type: String(item.type || "notification"),
      title: plainNotificationText(item.title || configuredNotificationTitle(), 120),
      body: plainNotificationText(item.body || "", 240),
      messageId: String(item.messageId || ""),
      dmThreadId: String(item.dmThreadId || ""),
      dmMessageId: String(item.dmMessageId || ""),
      groupRoomId: String(item.groupRoomId || ""),
      groupMessageId: String(item.groupMessageId || ""),
      url: String(item.url || ""),
      tag: String(item.tag || ""),
      read: item.read === true || String(item.read || "").toLowerCase() === "true"
    };
  }

  function applyNotificationInboxState(payload) {
    const inbox = payload && payload.inbox && typeof payload.inbox === "object" ? payload.inbox : payload;
    if (!inbox || typeof inbox !== "object") return false;
    const revision = Number(inbox.revision || 0);
    if (state.notificationInboxLoaded && revision > 0 && revision < Number(state.notificationInboxRevision || 0)) return false;
    state.notificationInboxItems = Array.isArray(inbox.items) ? inbox.items.filter(Boolean).slice(0, 100).map(normalizeNotificationInboxItem) : [];
    state.notificationInboxReadAt = Math.max(0, Number(inbox.readAt || 0) || 0);
    state.notificationInboxRevision = Math.max(0, revision || 0);
    state.notificationInboxLoaded = true;
    updateNotificationInboxButton();
    const open = document.querySelector(".kwc-notification-inbox-backdrop");
    if (open && typeof refreshOpenNotificationInboxModal === "function") refreshOpenNotificationInboxModal(open);
    // Inbox synchronization and message rendering are asynchronous. A target can
    // already be on screen before the corresponding inbox row arrives (notably
    // replies/mentions generated from the same live message event). Re-run the
    // visibility sweep whenever canonical inbox state changes so either ordering
    // still retires the notification as soon as its target is actually visible.
    scheduleVisibleNotificationReadSweep();
    return true;
  }

  async function loadNotificationInboxState() {
    if (!authenticatedSession() || !state.userUuid) return false;
    if (state.notificationInboxSyncInFlight) return false;
    state.notificationInboxSyncInFlight = true;
    try {
      const legacy = legacyLocalNotificationInboxSnapshot();
      const res = await api("/preferences/notification-inbox", {timeoutMs: 8000});
      const applied = applyNotificationInboxState(res && res.inbox ? res.inbox : res);
      if (legacy && (legacy.items.length || legacy.readAt > 0)) {
        await migrateLegacyLocalNotificationInbox(legacy);
      } else if (legacy) {
        clearLegacyLocalNotificationInbox();
      }
      return applied;
    } catch (_) {
      return false;
    } finally {
      state.notificationInboxSyncInFlight = false;
    }
  }

  async function mutateNotificationInbox(action, fields = {}) {
    if (!authenticatedSession() || !state.userUuid) return false;
    try {
      const body = Object.assign({action: String(action || "")}, fields || {});
      const res = await api("/preferences/notification-inbox", {method: "POST", body: JSON.stringify(body), timeoutMs: 8000});
      return applyNotificationInboxState(res && res.inbox ? res.inbox : res);
    } catch (_) {
      setTimeout(() => { loadNotificationInboxState().catch(() => {}); }, 800);
      return false;
    }
  }

  function clearAccountNotificationUiState() {
    disconnectNotificationTargetViewportObservers();
    state.notificationInboxUnread = 0;
    state.notificationInboxItems = [];
    state.notificationInboxReadAt = 0;
    state.notificationInboxRevision = 0;
    state.notificationInboxLoaded = false;
    state.notificationInboxSyncInFlight = false;
    try { document.querySelectorAll(".kwc-notification-inbox-backdrop").forEach(el => el.remove()); } catch (_) {}
    const button = document.getElementById("kwc-notifications");
    if (button) {
      button.classList.add("kwc-hidden");
      button.hidden = true;
      button.disabled = true;
      button.setAttribute("aria-hidden", "true");
    }
    const badge = document.getElementById("kwc-notification-badge");
    if (badge) { badge.textContent = "0"; badge.classList.add("kwc-hidden"); }
  }

  function readNotificationInbox() {
    if (!authenticatedSession() || !state.userUuid) return [];
    return Array.isArray(state.notificationInboxItems) ? state.notificationInboxItems.filter(Boolean).slice(0, 100) : [];
  }

  function notificationInboxReadAt() {
    return Math.max(0, Number(state.notificationInboxReadAt || 0) || 0);
  }

  function notificationInboxItemUnread(item) {
    if (!item) return false;
    if (item.read === true) return false;
    return Number(item.time || 0) > notificationInboxReadAt();
  }

  function notificationInboxMatchingIds(target = {}) {
    const messageId = String(target.messageId || "").trim();
    const dmThreadId = String(target.dmThreadId || "").trim();
    const dmMessageId = String(target.dmMessageId || "").trim();
    const groupRoomId = String(target.groupRoomId || "").trim();
    const groupMessageId = String(target.groupMessageId || "").trim();
    const ids = [];
    readNotificationInbox().forEach(item => {
      // With auto-remove enabled, an item may already be marked Read (for example
      // through Mark all read) but still needs to disappear when its exact target
      // is actually viewed. Only read-only mode may skip acknowledged rows here.
      if (!notificationInboxRemoveReadItemsEnabled() && !notificationInboxItemUnread(item)) return;
      let match = false;
      if (messageId && String(item.messageId || "") === messageId) match = true;
      if (dmThreadId && dmMessageId && String(item.dmThreadId || "") === dmThreadId
          && String(item.dmMessageId || "") === dmMessageId) match = true;
      if (groupRoomId && groupMessageId && String(item.groupRoomId || "") === groupRoomId
          && String(item.groupMessageId || "") === groupMessageId) match = true;
      if (match && item.id) ids.push(String(item.id));
    });
    return Array.from(new Set(ids)).slice(0, 100);
  }

  async function markNotificationInboxItemIdsRead(ids) {
    const wanted = new Set((Array.isArray(ids) ? ids : []).map(v => String(v || "").trim()).filter(Boolean));
    if (!wanted.size) return false;
    let changed = false;
    state.notificationInboxItems = readNotificationInbox().map(item => {
      if (!item || !wanted.has(String(item.id || "")) || !notificationInboxItemUnread(item)) return item;
      changed = true;
      return Object.assign({}, item, {read: true});
    });
    if (!changed) return false;
    updateNotificationInboxButton();
    const open = document.querySelector(".kwc-notification-inbox-backdrop");
    if (open) refreshOpenNotificationInboxModal(open);
    return mutateNotificationInbox("read-items", {ids: Array.from(wanted).join(",")});
  }

  function markNotificationInboxTargetsRead(target = {}) {
    return markNotificationInboxItemIdsRead(notificationInboxMatchingIds(target));
  }

  async function deleteNotificationInboxItemIds(ids) {
    const wanted = new Set((Array.isArray(ids) ? ids : []).map(v => String(v || "").trim()).filter(Boolean));
    if (!wanted.size) return false;
    const before = readNotificationInbox();
    const next = before.filter(item => !item || !wanted.has(String(item.id || "")));
    if (next.length === before.length) return false;
    state.notificationInboxItems = next;
    updateNotificationInboxButton();
    const open = document.querySelector(".kwc-notification-inbox-backdrop");
    if (open) refreshOpenNotificationInboxModal(open);
    return mutateNotificationInbox("delete-items", {ids: Array.from(wanted).join(",")});
  }

  function notificationInboxRemoveReadItemsEnabled() {
    return notificationOption("removeReadInboxItems");
  }

  function consumeNotificationInboxItemIds(ids) {
    return notificationInboxRemoveReadItemsEnabled()
      ? deleteNotificationInboxItemIds(ids)
      : markNotificationInboxItemIdsRead(ids);
  }

  function consumeNotificationInboxTargets(target = {}) {
    return consumeNotificationInboxItemIds(notificationInboxMatchingIds(target));
  }

  // A scroll event alone is not a reliable "viewed" signal: public chat
  // virtualizes/replaces rows after scrolling has gone idle, and private chat
  // windows can be reparented. Observe ONLY current inbox message targets;
  // IntersectionObserver fires again when the actual row enters the message
  // viewport, even if no further scroll event occurs after DOM reconciliation.
  const notificationTargetViewportObservers = {
    public: {root:null, observer:null, nodes:new Set()},
    dm: {root:null, observer:null, nodes:new Set()},
    group: {root:null, observer:null, nodes:new Set()}
  };

  function disconnectNotificationTargetViewportObservers() {
    Object.values(notificationTargetViewportObservers).forEach(entry => {
      if (entry.observer) entry.observer.disconnect();
      entry.root = null;
      entry.observer = null;
      entry.nodes.clear();
    });
  }

  function watchNotificationTargetViewport(type, root, candidates) {
    const record = notificationTargetViewportObservers[type];
    if (!record) return;
    if (record.root !== root) {
      if (record.observer) record.observer.disconnect();
      record.root = root;
      record.observer = null;
      record.nodes.clear();
    }
    if (!root || typeof IntersectionObserver !== "function") return;
    if (!record.observer) {
      record.observer = new IntersectionObserver(entries => {
        // Do not acknowledge in the observer callback. The normal sweep also
        // checks host attention, exact room/message id and overlap; a background
        // tab, covered modal, or scrolled-past row is never acknowledged.
        if (!entries.some(entry => entry.isIntersecting)) return;
        if (type === "public") scheduleVisiblePublicNotificationRead();
        else scheduleVisiblePrivateNotificationRead(type);
      }, {root, threshold:[0, 0.25, 0.5]});
    }
    const next = new Set((Array.isArray(candidates) ? candidates : []).filter(el => el && el.isConnected));
    record.nodes.forEach(node => {
      if (!next.has(node)) {
        record.observer.unobserve(node);
        record.nodes.delete(node);
      }
    });
    next.forEach(node => {
      if (!record.nodes.has(node)) {
        record.nodes.add(node);
        record.observer.observe(node);
      }
    });
  }

  function scheduleVisibleNotificationReadSweep() {
    // These schedulers independently verify active/focused host state, the exact
    // conversation, and actual message/viewport overlap before consuming rows.
    scheduleVisiblePublicNotificationRead();
    scheduleVisiblePrivateNotificationRead("dm");
    scheduleVisiblePrivateNotificationRead("group");
  }

  function notificationMessageViewportOverlap(rect, boxRect) {
    const viewport = window.visualViewport;
    const top = viewport ? Number(viewport.offsetTop) || 0 : 0;
    const height = viewport ? Number(viewport.height) : Number(window.innerHeight);
    const bottom = height > 0 ? top + height : Infinity;
    return Math.min(rect.bottom, boxRect.bottom, bottom) - Math.max(rect.top, boxRect.top, top);
  }

  function notificationMessageActuallyExposed(el, boxRect) {
    if (typeof document.elementFromPoint !== "function") return true;
    const rect = el.getBoundingClientRect();
    const viewport = window.visualViewport;
    const leftEdge = viewport ? Number(viewport.offsetLeft) || 0 : 0;
    const topEdge = viewport ? Number(viewport.offsetTop) || 0 : 0;
    const width = viewport ? Number(viewport.width) : Number(window.innerWidth);
    const height = viewport ? Number(viewport.height) : Number(window.innerHeight);
    const left = Math.max(rect.left, boxRect.left, leftEdge);
    const right = Math.min(rect.right, boxRect.right, width > 0 ? leftEdge + width : Infinity);
    const top = Math.max(rect.top, boxRect.top, topEdge);
    const bottom = Math.min(rect.bottom, boxRect.bottom, height > 0 ? topEdge + height : Infinity);
    if (!(right > left && bottom > top)) return false;
    const x = (left + right) / 2;
    // A selected room behind another modal is not a viewed message.
    return [0.2, 0.5, 0.8].some(ratio => {
      const hit = document.elementFromPoint(x, top + (bottom - top) * ratio);
      return hit === el || !!(hit && el.contains(hit));
    });
  }

  var visiblePublicNotificationReadTimer = null;
  function scheduleVisiblePublicNotificationRead() {
    if (visiblePublicNotificationReadTimer) clearTimeout(visiblePublicNotificationReadTimer);
    visiblePublicNotificationReadTimer = setTimeout(() => {
      visiblePublicNotificationReadTimer = null;
      if (!authenticatedSession() || guestChatHidden() || state.minimized) return;
      if (!notificationTargetCurrentlyVisible({publicChat: true})) return;
      // A modal covering public chat means the target was not actually seen.
      if (document.querySelector(".kwc-modal-backdrop")) return;
      const box = document.getElementById("kwc-messages");
      if (!box || box.clientHeight <= 0) return;
      const boxRect = box.getBoundingClientRect();
      const ids = [];
      const watchedTargets = [];
      readNotificationInbox().forEach(item => {
        const messageId = String(item && item.messageId || "").trim();
        if (!messageId) return;
        // With auto-remove enabled, an item previously marked Read (for example via
        // "Mark all read") is still removed once its actual target message becomes visible.
        if (!notificationInboxRemoveReadItemsEnabled() && !notificationInboxItemUnread(item)) return;
        const el = box.querySelector(`.kwc-msg[data-id="${cssEscapeValue(messageId)}"]`);
        if (!el) return;
        watchedTargets.push(el);
        const rect = el.getBoundingClientRect();
        const overlap = notificationMessageViewportOverlap(rect, boxRect);
        const threshold = Math.min(24, Math.max(1, rect.height * 0.5));
        if (overlap >= threshold && notificationMessageActuallyExposed(el, boxRect) && item.id) ids.push(String(item.id));
      });
      watchNotificationTargetViewport("public", box, watchedTargets);
      if (ids.length) consumeNotificationInboxItemIds(ids).catch(() => {});
    }, 120);
  }

  const visiblePrivateNotificationTimers = {dm:null, group:null};
  function scheduleVisiblePrivateNotificationRead(type) {
    type = type === "group" ? "group" : "dm";
    if (visiblePrivateNotificationTimers[type]) clearTimeout(visiblePrivateNotificationTimers[type]);
    visiblePrivateNotificationTimers[type] = setTimeout(() => {
      visiblePrivateNotificationTimers[type] = null;
      if (!authenticatedSession()) return;
      if ((type === "dm" && state.dmAuditMode) || (type === "group" && state.groupAuditMode)) return;
      const conversationId = String(type === "group" ? state.groupActiveRoomId : state.dmActiveThreadId || "").trim();
      if (!conversationId) return;
      const visibleTarget = type === "group" ? {groupRoomId: conversationId} : {dmThreadId: conversationId};
      if (!notificationTargetCurrentlyVisible(visibleTarget)) return;
      const box = document.getElementById(type === "group" ? "kwc-group-messages" : "kwc-dm-messages");
      if (!box || box.clientHeight <= 0) return;
      const boxRect = box.getBoundingClientRect();
      const ids = [];
      const watchedTargets = [];
      readNotificationInbox().forEach(item => {
        if (!item) return;
        const itemConversation = String(type === "group" ? item.groupRoomId : item.dmThreadId || "").trim();
        const messageId = String(type === "group" ? item.groupMessageId : item.dmMessageId || "").trim();
        if (itemConversation !== conversationId) return;
        // Older/fallback thread-list notifications may carry only the conversation
        // id. They cannot be matched to one DOM message, so retire only that summary
        // row once the exact conversation is visibly at its latest edge. Exact
        // message notifications below still require their own target to be visible.
        if (!messageId) {
          if (privateMessageNearBottom(box) && !privateMessagesHaveAfter(type) && item.id) ids.push(String(item.id));
          return;
        }
        // When auto-remove is disabled, already-read rows need no further action.
        if (!notificationInboxRemoveReadItemsEnabled() && !notificationInboxItemUnread(item)) return;
        const attr = type === "group" ? "data-group-message-id" : "data-dm-message-id";
        const el = box.querySelector(`[${attr}="${cssEscapeValue(messageId)}"]`);
        if (!el) return;
        watchedTargets.push(el);
        const rect = el.getBoundingClientRect();
        const overlap = notificationMessageViewportOverlap(rect, boxRect);
        const threshold = Math.min(24, Math.max(1, rect.height * 0.5));
        if (overlap >= threshold && notificationMessageActuallyExposed(el, boxRect) && item.id) ids.push(String(item.id));
      });
      watchNotificationTargetViewport(type, box, watchedTargets);
      if (ids.length) consumeNotificationInboxItemIds(Array.from(new Set(ids))).catch(() => {});
    }, 120);
  }

  function addNotificationInboxItem(item) {
    if (!authenticatedSession() || !state.userUuid) return;
    const entry = normalizeNotificationInboxItem(item);
    const sameStableTarget = x => {
      if (!x) return false;
      if (entry.messageId) return String(x.messageId || "") === String(entry.messageId);
      if (entry.dmMessageId) return String(x.dmThreadId || "") === String(entry.dmThreadId) && String(x.dmMessageId || "") === String(entry.dmMessageId);
      if (entry.groupMessageId) return String(x.groupRoomId || "") === String(entry.groupRoomId) && String(x.groupMessageId || "") === String(entry.groupMessageId);
      return false;
    };
    const items = readNotificationInbox().filter(x => {
      if (sameStableTarget(x)) return false;
      if (entry.messageId || entry.dmMessageId || entry.groupMessageId) return true;
      return !(entry.tag && x && x.tag === entry.tag && Math.abs(Number(x.time || 0) - entry.time) < 1500);
    });
    items.unshift(entry);
    state.notificationInboxItems = items.slice(0, 100);
    state.notificationInboxLoaded = true;
    updateNotificationInboxButton();
    const addMutation = mutateNotificationInbox("add", {
      time: String(Math.max(0, Number(entry.time || 0) || 0)),
      type: entry.type,
      title: entry.title,
      body: entry.body,
      messageId: entry.messageId,
      dmThreadId: entry.dmThreadId,
      dmMessageId: entry.dmMessageId,
      groupRoomId: entry.groupRoomId,
      groupMessageId: entry.groupMessageId,
      url: entry.url,
      tag: entry.tag
    });
    // Check immediately, after the next render frames, and again after the server
    // returns its canonical row/revision. Notification delivery, virtual-list DOM
    // reconciliation, and canonical inbox persistence are independent async paths;
    // a single delayed check can still run before the target node is mounted.
    // These bounded retries keep the rule deterministic without a permanent poll:
    // once the exact target becomes visible it is read/removed immediately.
    scheduleVisibleNotificationReadSweep();
    [80, 240, 700, 1400].forEach(delay => setTimeout(() => scheduleVisibleNotificationReadSweep(), delay));
    addMutation.then(() => {
      scheduleVisibleNotificationReadSweep();
      setTimeout(() => scheduleVisibleNotificationReadSweep(), 180);
    }).catch(() => {});
  }

  function updateNotificationInboxButton() {
    const button = document.getElementById("kwc-notifications");
    const accountVisible = !!(authenticatedSession() && state.userUuid && !guestChatHidden());
    const hidden = !accountVisible || !!state.minimized;
    if (button) {
      button.classList.toggle("kwc-hidden", hidden);
      button.hidden = hidden;
      button.disabled = hidden;
      button.setAttribute("aria-hidden", hidden ? "true" : "false");
    }
    const badge = document.getElementById("kwc-notification-badge");
    if (!badge) return;
    if (!accountVisible) {
      state.notificationInboxUnread = 0;
      badge.textContent = "0";
      badge.classList.add("kwc-hidden");
      return;
    }
    const unread = readNotificationInbox().filter(notificationInboxItemUnread).length;
    state.notificationInboxUnread = unread;
    badge.textContent = unread > 99 ? "99+" : String(unread);
    badge.classList.toggle("kwc-hidden", unread <= 0);
  }

  function notificationInboxRowsHtml() {
    const items = readNotificationInbox();
    return items.length ? items.map(item => `
      <button type="button" class="kwc-notification-row${notificationInboxItemUnread(item) ? " kwc-notification-unread" : " kwc-notification-read"}" data-notification-id="${esc(item.id || "")}" data-message-id="${esc(item.messageId || "")}" data-dm-thread-id="${esc(item.dmThreadId || "")}" data-dm-message-id="${esc(item.dmMessageId || "")}" data-group-room-id="${esc(item.groupRoomId || "")}" data-group-message-id="${esc(item.groupMessageId || "")}" data-url="${esc(item.url || "")}" aria-label="${esc((notificationInboxItemUnread(item) ? t("notifications.unread", "Unread") + ": " : "") + (item.title || configuredNotificationTitle()))}">
        <span class="kwc-notification-row-title">${renderCustomEmojiTokens(item.title || configuredNotificationTitle(), false, true)}</span>
        ${item.body ? `<span class="kwc-notification-row-body">${renderCustomEmojiTokens(item.body, false, true)}</span>` : ""}
        <span class="kwc-notification-row-meta"><span class="kwc-notification-row-state">${esc(notificationInboxItemUnread(item) ? t("notifications.unread", "Unread") : t("notifications.read", "Read"))}</span><span class="kwc-notification-row-time">${esc(formatMessageTime(Number(item.time || Date.now())))}</span></span>
      </button>
    `).join("") : `<div class="kwc-dm-empty">${esc(t("notifications.empty", "No missed notifications."))}</div>`;
  }

  function bindNotificationInboxRows(wrap) {
    if (!wrap) return;
    installCustomEmojiImageRecovery(wrap);
    wrap.querySelectorAll(".kwc-notification-row-title, .kwc-notification-row-body").forEach(updateCustomEmojiOnlyClass);
    wrap.querySelectorAll("[data-message-id]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const nav = {
          notificationId: btn.dataset.notificationId || "",
          messageId: btn.dataset.messageId || "",
          dmThreadId: btn.dataset.dmThreadId || "",
          dmMessageId: btn.dataset.dmMessageId || "",
          groupRoomId: btn.dataset.groupRoomId || "",
          groupMessageId: btn.dataset.groupMessageId || "",
          url: btn.dataset.url || ""
        };
        wrap.remove();
        const viewed = await navigateFromNotification(nav);
        if (viewed && nav.notificationId) consumeNotificationInboxItemIds([nav.notificationId]).catch(() => {});
      });
    });
  }

  function refreshOpenNotificationInboxModal(wrap) {
    if (!wrap || !wrap.isConnected) return;
    const list = wrap.querySelector(".kwc-notification-list");
    if (!list) return;
    list.innerHTML = notificationInboxRowsHtml();
    bindNotificationInboxRows(wrap);
  }

  async function openNotificationInboxModal() {
    if (!authenticatedSession() || !state.userUuid || guestChatHidden()) return;
    await loadNotificationInboxState();
    const existing = document.querySelector(".kwc-notification-inbox-backdrop");
    if (existing) existing.remove();
    const wrap = document.createElement("div");
    wrap.className = "kwc-modal-backdrop kwc-user-prefs-backdrop kwc-notification-inbox-backdrop";
    applyDetachedModalTheme(wrap);
    wrap.innerHTML = `
      <div class="kwc-modal kwc-notification-inbox-modal">
        <div class="kwc-modal-head"><h3>${esc(t("notifications.inbox", "Notification inbox"))}</h3><button class="kwc-button" id="kwc-notification-close">${esc(t("button.close", "Close"))}</button></div>
        <div class="kwc-notification-list">${notificationInboxRowsHtml()}</div>
        <label class="kwc-notification-inbox-option">
          <input id="kwc-notification-remove-after-view" type="checkbox" ${notificationInboxRemoveReadItemsEnabled() ? "checked" : ""}>
          <span>${esc(t("preferences.notifyRemoveReadInboxItems", "Remove inbox notification after viewing its message"))}</span>
        </label>
        <div class="kwc-notification-actions">
          <button class="kwc-button" id="kwc-notification-read-all">${esc(t("notifications.markAllRead", "Mark all read"))}</button>
          <button class="kwc-button" id="kwc-notification-clear">${esc(t("notifications.clear", "Clear notifications"))}</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    bindNotificationInboxRows(wrap);
    wrap.querySelector("#kwc-notification-close").addEventListener("click", () => wrap.remove());
    const removeAfterView = wrap.querySelector("#kwc-notification-remove-after-view");
    if (removeAfterView) removeAfterView.addEventListener("change", () => {
      setNotificationOption("removeReadInboxItems", removeAfterView.checked);
    });
    wrap.querySelector("#kwc-notification-read-all").addEventListener("click", () => {
      const latest = readNotificationInbox().reduce((max, item) => Math.max(max, Number(item && item.time || 0) || 0), Date.now());
      state.notificationInboxReadAt = latest;
      state.notificationInboxItems = readNotificationInbox().map(item => item ? Object.assign({}, item, {read: true}) : item);
      updateNotificationInboxButton();
      refreshOpenNotificationInboxModal(wrap);
      mutateNotificationInbox("read").catch(() => {});
    });
    wrap.querySelector("#kwc-notification-clear").addEventListener("click", () => {
      state.notificationInboxItems = [];
      state.notificationInboxReadAt = Date.now();
      updateNotificationInboxButton();
      wrap.remove();
      mutateNotificationInbox("clear").catch(() => {});
    });
  }

  function cssEscapeValue(value) {
    const text = String(value || "");
    if (window.CSS && typeof window.CSS.escape === "function") return window.CSS.escape(text);
    return text.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }

  function parseNotificationNavigation(value) {
    const nav = {};
    if (value && typeof value === "object") {
      nav.messageId = String(value.messageId || "");
      nav.dmThreadId = String(value.dmThreadId || "");
      nav.dmMessageId = String(value.dmMessageId || "");
      nav.groupRoomId = String(value.groupRoomId || "");
      nav.groupMessageId = String(value.groupMessageId || "");
      value = value.url || "";
    }
    try {
      const url = new URL(String(value || window.location.href), window.location.href);
      nav.messageId = nav.messageId || url.searchParams.get("kwcMessage") || url.searchParams.get("bmwcMessage") || "";
      nav.dmThreadId = nav.dmThreadId || url.searchParams.get("kwcDmThread") || url.searchParams.get("bmwcDmThread") || "";
      nav.dmMessageId = nav.dmMessageId || url.searchParams.get("kwcDmMessage") || url.searchParams.get("bmwcDmMessage") || "";
      nav.groupRoomId = nav.groupRoomId || url.searchParams.get("kwcGroupRoom") || url.searchParams.get("bmwcGroupRoom") || "";
      nav.groupMessageId = nav.groupMessageId || url.searchParams.get("kwcGroupMessage") || url.searchParams.get("bmwcGroupMessage") || "";
    } catch (_) {}
    return nav;
  }

  function clearNotificationNavigationParams() {
    try {
      const url = new URL(window.location.href);
      ["kwcMessage", "kwcDmThread", "kwcDmMessage", "kwcGroupRoom", "kwcGroupMessage", "bmwcMessage", "bmwcDmThread", "bmwcDmMessage", "bmwcGroupRoom", "bmwcGroupMessage"].forEach(k => url.searchParams.delete(k));
      window.history.replaceState(window.history.state, document.title, url.pathname + url.search + url.hash);
    } catch (_) {}
  }

  async function centerPrivateMessage(box, selector) {
    if (!box || !selector) return false;
    const el = box.querySelector(selector);
    if (!el) return false;
    try { el.scrollIntoView({block: "center", behavior: "smooth"}); } catch (_) { try { el.scrollIntoView({block: "center"}); } catch (__) {} }
    try { highlightMessageElement(el); } catch (_) {
      el.classList.add("kwc-reply-highlight");
      setTimeout(() => { try { el.classList.remove("kwc-reply-highlight"); } catch (__) {} }, 2600);
    }
    return true;
  }

  async function openDirectMessageNavigation(threadId, messageId) {
    threadId = String(threadId || "").trim();
    messageId = String(messageId || "").trim();
    if (!threadId) return false;
    if (!state.dmModalOpen) await openDirectMessageModal();
    if (!state.dmModalOpen) return false;
    await loadDirectMessageThreads(true);
    if (state.dmActiveThreadId && String(state.dmActiveThreadId) !== threadId && !state.dmAuditMode) saveConversationView("dm", state.dmActiveThreadId);
    state.dmDraftTarget = null;
    state.dmActiveThreadId = threadId;
    setActiveChatView("dm", threadId);
    renderDirectMessageThreads();
    updateDirectMessageViewMode();
    await loadDirectMessageMessages(threadId);
    if (!messageId || messageId === "0") return true;
    const box = document.getElementById("kwc-dm-messages");
    const selector = `[data-dm-message-id="${cssEscapeValue(messageId)}"]`;
    for (let i = 0; i < 20; i++) {
      if (await centerPrivateMessage(box, selector)) return true;
      if (!state.dmMessagesHasMore) break;
      const loaded = await loadOlderDirectMessageMessagesFromEdge(box, "notification-click");
      if (!loaded) break;
    }
    return false;
  }

  async function openGroupMessageNavigation(roomId, messageId) {
    roomId = String(roomId || "").trim();
    messageId = String(messageId || "").trim();
    if (!roomId) return false;
    if (!state.groupModalOpen) await openGroupChatModal();
    if (!state.groupModalOpen) return false;
    await loadGroupChatRooms(true);
    await openGroupRoom(roomId);
    if (!messageId || messageId === "0") return true;
    const box = document.getElementById("kwc-group-messages");
    const selector = `[data-group-message-id="${cssEscapeValue(messageId)}"]`;
    for (let i = 0; i < 20; i++) {
      if (await centerPrivateMessage(box, selector)) return true;
      if (!state.groupMessagesHasMore) break;
      const loaded = await loadOlderGroupChatMessagesFromEdge(box, "notification-click");
      if (!loaded) break;
    }
    return false;
  }

  async function navigateFromNotification(value) {
    const nav = parseNotificationNavigation(value);
    if (nav.dmThreadId) {
      const viewed = await openDirectMessageNavigation(nav.dmThreadId, nav.dmMessageId);
      clearNotificationNavigationParams();
      if (viewed) await consumeNotificationInboxTargets({dmThreadId: nav.dmThreadId, dmMessageId: nav.dmMessageId});
      return viewed;
    }
    if (nav.groupRoomId) {
      const viewed = await openGroupMessageNavigation(nav.groupRoomId, nav.groupMessageId);
      clearNotificationNavigationParams();
      if (viewed) await consumeNotificationInboxTargets({groupRoomId: nav.groupRoomId, groupMessageId: nav.groupMessageId});
      return viewed;
    }
    if (nav.messageId) {
      const viewed = await jumpToReplyTarget(nav.messageId);
      clearNotificationNavigationParams();
      if (viewed) await consumeNotificationInboxTargets({messageId: nav.messageId});
      return viewed;
    }
    return false;
  }

  function notificationNavigationUrl(options = {}) {
    try {
      const url = new URL(window.location.href);
      ["kwcMessage", "kwcDmThread", "kwcDmMessage", "kwcGroupRoom", "kwcGroupMessage", "bmwcMessage", "bmwcDmThread", "bmwcDmMessage", "bmwcGroupRoom", "bmwcGroupMessage"].forEach(k => url.searchParams.delete(k));
      if (options.messageId) url.searchParams.set("kwcMessage", String(options.messageId));
      if (options.dmThreadId) url.searchParams.set("kwcDmThread", String(options.dmThreadId));
      if (options.dmMessageId) url.searchParams.set("kwcDmMessage", String(options.dmMessageId));
      if (options.groupRoomId) url.searchParams.set("kwcGroupRoom", String(options.groupRoomId));
      if (options.groupMessageId) url.searchParams.set("kwcGroupMessage", String(options.groupMessageId));
      return url.href;
    } catch (_) { return ""; }
  }


  function notificationApiSupported() {
    return typeof window !== "undefined" && "Notification" in window;
  }

  const NOTIFICATION_ENABLED_KEY = "kwc.notify.enabled";
  const LEGACY_NOTIFICATIONS_ENABLED_KEY = "kwc.notifications.enabled";
  const LEGACY_WEB_PUSH_ENABLED_KEY = "kwc.webPush.enabled";

  function readStorageValue(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }

  function writeStorageValue(key, value) {
    try {
      if (value === null || value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, String(value));
    } catch (_) {}
  }

  function migrateNotificationEnabledStorage() {
    const current = readStorageValue(NOTIFICATION_ENABLED_KEY);
    if (current === "1" || current === "0") return current === "1";
    const legacyPage = readStorageValue(LEGACY_NOTIFICATIONS_ENABLED_KEY);
    const legacyPush = readStorageValue(LEGACY_WEB_PUSH_ENABLED_KEY);
    let enabled = false;
    if (legacyPage === "1" || legacyPush === "1") enabled = true;
    else if (legacyPage === "0" || legacyPush === "0") enabled = false;
    writeStorageValue(NOTIFICATION_ENABLED_KEY, enabled ? "1" : "0");
    return enabled;
  }

  function notificationsEnabledLocal() {
    return migrateNotificationEnabledStorage();
  }

  function setNotificationsEnabledLocal(enabled, options = {}) {
    const on = enabled === true;
    writeStorageValue(NOTIFICATION_ENABLED_KEY, on ? "1" : "0");
    // Legacy keys are migration/compatibility inputs only. Remove them after the
    // unified key is written so the settings UI has a single source of truth.
    if (options.keepLegacy !== true) {
      writeStorageValue(LEGACY_NOTIFICATIONS_ENABLED_KEY, null);
      writeStorageValue(LEGACY_WEB_PUSH_ENABLED_KEY, null);
    }
  }

  function readLegacyNotificationEnabledFromStorage(storage) {
    if (!storage || typeof storage !== "object") return null;
    if (Object.prototype.hasOwnProperty.call(storage, NOTIFICATION_ENABLED_KEY)) {
      const value = storage[NOTIFICATION_ENABLED_KEY];
      if (value === "1" || value === 1 || value === true) return true;
      if (value === "0" || value === 0 || value === false) return false;
    }
    let seen = false;
    let enabled = false;
    [LEGACY_NOTIFICATIONS_ENABLED_KEY, LEGACY_WEB_PUSH_ENABLED_KEY].forEach(key => {
      if (!Object.prototype.hasOwnProperty.call(storage, key)) return;
      seen = true;
      const value = storage[key];
      if (value === "1" || value === 1 || value === true) enabled = true;
    });
    return seen ? enabled : null;
  }

  const WEB_PUSH_DEVICE_ID_KEY = "kwc.webPush.deviceId";
  let webPushDeviceIdMemory = "";
  const WEB_PUSH_VIEW_HEARTBEAT_MS = 4000;
  const webPushViewClientId = "pv_" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  let webPushViewTimer = null;
  let webPushViewLastSignature = "";
  let webPushViewLastSentAt = 0;

  function webPushDeviceId() {
    if (webPushDeviceIdMemory) return webPushDeviceIdMemory;
    const stored = String(readStorageValue(WEB_PUSH_DEVICE_ID_KEY) || "").trim();
    if (/^[A-Za-z0-9_-]{12,96}$/.test(stored)) {
      webPushDeviceIdMemory = stored;
      return stored;
    }
    let generated = "";
    try {
      if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        generated = "d_" + crypto.randomUUID().replace(/-/g, "");
      } else if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        generated = "d_" + Array.from(bytes, v => v.toString(16).padStart(2, "0")).join("");
      }
    } catch (_) {}
    if (!generated) generated = "d_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 18);
    webPushDeviceIdMemory = generated.slice(0, 96);
    writeStorageValue(WEB_PUSH_DEVICE_ID_KEY, webPushDeviceIdMemory);
    return webPushDeviceIdMemory;
  }

  const NOTIFICATION_OPTION_DEFS = [
    {name: "normalChat", key: "kwc.notify.normalChat", label: "notifyNormalChat", fallback: () => notificationServerDefault("normalChat")},
    {name: "dm", key: "kwc.notify.dm", label: "notifyDm", fallback: () => notificationServerDefault("dm")},
    {name: "groupChat", key: "kwc.notify.groupChat", label: "notifyGroupChat", fallback: () => notificationServerDefault("groupChat")},
    {name: "mentions", key: "kwc.notify.mentions", label: "notifyMentions", fallback: () => notificationServerDefault("mentions")},
    {name: "replies", key: "kwc.notify.replies", label: "notifyReplies", fallback: () => notificationServerDefault("replies")},
    // Builds before the dedicated Reactions preference used the Reply option for reaction attention.
    // If this new key is absent, inherit the browser's previous Reply choice once.
    {name: "reactions", key: "kwc.notify.reactions", label: "notifyReactions", fallback: () => readStoredBool("kwc.notify.replies", notificationServerDefault("reactions"))},
    {name: "system", key: "kwc.notify.system", label: "notifySystem", fallback: () => notificationServerDefault("system")},
    {name: "keywords", key: "kwc.notify.keywords", label: "notifyKeywords", fallback: () => notificationServerDefault("keywords")},
    // Inbox lifecycle policy is account-wide and defaults ON. Unlike delivery
    // categories it is not gated by server notification-type allowlists.
    {name: "removeReadInboxItems", key: "kwc.notify.removeReadInboxItems", label: "notifyRemoveReadInboxItems", fallback: () => true}
  ];

  function browserNotificationServerAllows(name) {
    if (name === "normalChat") return state.browserNotificationsNotifyNormalChat !== false;
    if (name === "dm") return state.browserNotificationsNotifyDm !== false;
    if (name === "groupChat") return state.browserNotificationsNotifyGroupChat !== false;
    if (name === "mentions") return state.browserNotificationsNotifyMentions !== false;
    if (name === "replies") return state.browserNotificationsNotifyReplies !== false;
    if (name === "reactions") return state.browserNotificationsNotifyReactions !== false;
    if (name === "system") return state.browserNotificationsNotifySystem !== false;
    if (name === "keywords") return state.browserNotificationsNotifyKeywords !== false;
    return true;
  }

  function webPushServerAllows(name) {
    if (name === "normalChat") return state.webPushNotifyNormalChat !== false;
    if (name === "dm") return state.webPushNotifyDm !== false;
    if (name === "groupChat") return state.webPushNotifyGroupChat !== false;
    if (name === "mentions") return state.webPushNotifyMentions !== false;
    if (name === "replies") return state.webPushNotifyReplies !== false;
    if (name === "reactions") return state.webPushNotifyReactions !== false;
    if (name === "system") return state.webPushNotifySystem !== false;
    if (name === "keywords") return state.webPushNotifyKeywords !== false;
    return true;
  }

  function notificationServerAllows(name) {
    return (state.browserNotificationsEnabled && browserNotificationServerAllows(name)) || (state.webPushEnabled && webPushServerAllows(name));
  }

  function notificationServerDefault(name) {
    return notificationServerAllows(name);
  }

  function browserNotificationOption(name) {
    return browserNotificationServerAllows(name) && notificationOption(name);
  }

  function readStoredBool(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      if (value === "1") return true;
      if (value === "0") return false;
    } catch (_) {}
    return !!fallback;
  }

  function writeStoredBool(key, value) {
    try { localStorage.setItem(key, value ? "1" : "0"); } catch (_) {}
  }

  function notificationOptionDef(name) {
    return NOTIFICATION_OPTION_DEFS.find(def => def.name === name) || null;
  }

  function notificationOptionServerAllowed(name) {
    if (name === "removeReadInboxItems") return true;
    return notificationServerAllows(name);
  }

  function notificationOption(name) {
    const def = notificationOptionDef(name);
    if (!def) return false;
    if (!notificationOptionServerAllowed(name)) return false;
    return readStoredBool(def.key, def.fallback());
  }

  const NOTIFICATION_SYSTEM_MODE_KEY = "kwc.notify.systemMode";

  function normalizeNotificationSystemMode(value, fallback = "all") {
    const v = String(value || "").trim().toLowerCase().replace(/_/g, "-");
    if (v === "all" || v === "join-leave" || v === "off") return v;
    const f = String(fallback || "all").trim().toLowerCase().replace(/_/g, "-");
    return (f === "all" || f === "join-leave" || f === "off") ? f : "all";
  }

  function notificationSystemMode() {
    if (!notificationServerAllows("system")) return "off";
    try {
      const stored = localStorage.getItem(NOTIFICATION_SYSTEM_MODE_KEY);
      if (stored !== null) return normalizeNotificationSystemMode(stored, "all");
    } catch (_) {}
    const def = notificationOptionDef("system");
    return readStoredBool(def && def.key || "kwc.notify.system", notificationServerDefault("system")) ? "all" : "off";
  }

  function setNotificationSystemMode(mode) {
    const value = notificationServerAllows("system") ? normalizeNotificationSystemMode(mode, "all") : "off";
    try { localStorage.setItem(NOTIFICATION_SYSTEM_MODE_KEY, value); } catch (_) {}
    const def = notificationOptionDef("system");
    if (def) writeStoredBool(def.key, value !== "off");
    scheduleAccountNotificationPreferencesSave();
  }

  function isJoinLeaveSystemMessage(msg) {
    if (!msg) return false;
    const key = String(msg.i18nKey || "").trim().toLowerCase();
    return key.endsWith("minecraft-join") || key.endsWith("minecraft-quit") || key.endsWith("first-join");
  }

  function systemNotificationAllowedForMessage(msg) {
    const mode = notificationSystemMode();
    if (mode === "off") return false;
    if (mode === "join-leave") return isJoinLeaveSystemMessage(msg);
    return true;
  }

  function setNotificationOption(name, value) {
    if (name === "system") { setNotificationSystemMode(value ? "all" : "off"); return; }
    const def = notificationOptionDef(name);
    if (!def) return;
    if (!notificationOptionServerAllowed(name)) {
      writeStoredBool(def.key, false);
      return;
    }
    writeStoredBool(def.key, !!value);
    scheduleAccountNotificationPreferencesSave();
  }

  function currentNotificationOptions() {
    const out = {};
    NOTIFICATION_OPTION_DEFS.forEach(def => { out[def.name] = def.name === "system" ? notificationSystemMode() !== "off" : notificationOption(def.name); });
    out.systemMode = notificationSystemMode();
    out.normalChatIdleMinutes = normalChatIdleMinutes();
    return out;
  }

  function currentNotificationOptionsAllowed() {
    const out = {};
    NOTIFICATION_OPTION_DEFS.forEach(def => { out[def.name] = notificationOptionServerAllowed(def.name); });
    return out;
  }

  const NOTIFICATION_KEYWORDS_KEY = "kwc.notify.keywords.list";
  const LEGACY_NOTIFICATION_KEYWORDS_KEY = "kwc.notify.keywords.text";
  const isPollutedNotificationKeywordText = value => /^(?:on|off|true|false|1|0)$/i.test(String(value || "").trim());

  function notificationKeywordsText() {
    try {
      const current = localStorage.getItem(NOTIFICATION_KEYWORDS_KEY);
      if (current !== null) return isPollutedNotificationKeywordText(current) ? "" : current;
      const legacy = localStorage.getItem(LEGACY_NOTIFICATION_KEYWORDS_KEY);
      if (legacy !== null && !isPollutedNotificationKeywordText(legacy)) {
        localStorage.setItem(NOTIFICATION_KEYWORDS_KEY, legacy);
        return legacy;
      }
      if (isPollutedNotificationKeywordText(legacy)) localStorage.removeItem(LEGACY_NOTIFICATION_KEYWORDS_KEY);
      return "";
    } catch (_) { return ""; }
  }

  function setNotificationKeywordsText(value) {
    const text = isPollutedNotificationKeywordText(value) ? "" : String(value || "");
    try {
      localStorage.setItem(NOTIFICATION_KEYWORDS_KEY, text);
      if (isPollutedNotificationKeywordText(localStorage.getItem(LEGACY_NOTIFICATION_KEYWORDS_KEY))) {
        localStorage.removeItem(LEGACY_NOTIFICATION_KEYWORDS_KEY);
      }
    } catch (_) {}
    scheduleAccountNotificationPreferencesSave();
  }

  function notificationKeywords() {
    const seen = new Set();
    const out = [];
    String(notificationKeywordsText() || "").split(/[\r\n,]+/).forEach(part => {
      const keyword = String(part || "").replace(/[\u0000-\u001f]/g, "").trim();
      if (!keyword) return;
      const lower = keyword.toLowerCase();
      if (seen.has(lower)) return;
      seen.add(lower);
      out.push(keyword.slice(0, 80));
    });
    return out.slice(0, 40);
  }

  function notificationKeywordMatch(value) {
    if (!browserNotificationOption("keywords") && !notificationOption("keywords")) return "";
    const haystack = plainNotificationText(value, 0).toLowerCase();
    for (const keyword of notificationKeywords()) {
      if (haystack.includes(String(keyword).toLowerCase())) return keyword;
    }
    return "";
  }

  function keywordNotificationTitle(keyword) {
    return fmt("preferences.keywordNotificationTitle", "Keyword: {keyword}", {keyword});
  }

  function configuredNotificationTitle() {
    const title = String(state.webPushNotificationTitle || (state.config && state.config.webPushNotificationTitle) || "").trim();
    if (title) return title;
    const appName = String(state.standaloneWebAppName || (state.config && state.config.standaloneWebAppName) || "").trim();
    return appName || "Web Chat";
  }


  function notifyLocaleShortLabel(kind) {
    const navLang = (typeof navigator !== "undefined" && navigator.language) ? navigator.language : "";
    const lang = String(state.selectedLanguage || navLang || "").toLowerCase();
    const ko = lang.startsWith("ko");
    const ja = lang.startsWith("ja");
    const zh = lang.startsWith("zh");
    if (kind === "server") return ko ? "서버" : ja ? "サーバー" : zh ? "服务器" : "Server";
    if (kind === "all") return ko ? "전체" : ja ? "すべて" : zh ? "全部" : "All";
    if (kind === "joinLeave") return ko ? "입장/퇴장만" : ja ? "参加/退出のみ" : zh ? "仅加入/退出" : "Join/leave only";
    if (kind === "off") return ko ? "끄기" : ja ? "オフ" : zh ? "关闭" : "Off";
    return "";
  }

  function normalizeNotifySystemLabel(value) {
    const s = String(value || "").trim();
    if (!s) return notifyLocaleShortLabel("server");
    if (/시스템\s*[\/]\s*서버/i.test(s) || /system\s*[\/]\s*server/i.test(s)) return notifyLocaleShortLabel("server");
    return s;
  }

  function normalizeNotifySystemModeLabel(mode, value) {
    const s = String(value || "").trim();
    const hasServerWord = /시스템|서버|system|server|サーバー|服务器/i.test(s);
    if (mode === "all") {
      if (!s || hasServerWord || /^(?:all|전체|すべて|全部)$/i.test(s)) return notifyLocaleShortLabel("all");
      return s;
    }
    if (mode === "join-leave") {
      if (!s || hasServerWord) return notifyLocaleShortLabel("joinLeave");
      return s;
    }
    if (mode === "off") {
      if (!s || hasServerWord) return notifyLocaleShortLabel("off");
      return s;
    }
    return s;
  }

  function normalizeMentionNotificationLabel(value) {
    const text = String(value == null ? "" : value).trim();
    if (!text) return "@Mention";
    return text.startsWith("@") ? text : `@${text}`;
  }

  function notificationOptionsHtml(prefix, labels = {}) {
    const row = (name, fallback) => {
      const def = notificationOptionDef(name);
      const allowed = notificationOptionServerAllowed(name);
      const checked = notificationOption(name) ? " checked" : "";
      const disabled = allowed ? "" : " disabled";
      const title = allowed ? "" : ` title="${esc(labels.notifyDisabledByServer || "Disabled by server configuration.")}"`;
      const rawText = labels[def && def.label] || fallback;
      const text = name === "mentions" ? normalizeMentionNotificationLabel(rawText) : rawText;
      return `<label class="kwc-notify-option${allowed ? "" : " kwc-notify-option-disabled"}"${title}><input id="${prefix}-${name}" type="checkbox" data-kwc-notify-option="${name}"${checked}${disabled}> <span>${esc(text)}</span></label>`;
    };
    const systemAllowed = notificationServerAllows("system");
    const systemMode = notificationSystemMode();
    const systemTitle = systemAllowed ? "" : ` title="${esc(labels.notifyDisabledByServer || "Disabled by server configuration.")}"`;
    const systemLabel = normalizeNotifySystemLabel(labels.notifySystem || "");
    const systemAllLabel = normalizeNotifySystemModeLabel("all", labels.notifySystemAll || "");
    const systemJoinLeaveLabel = normalizeNotifySystemModeLabel("join-leave", labels.notifySystemJoinLeave || "");
    const systemOffLabel = normalizeNotifySystemModeLabel("off", labels.notifySystemOff || "");
    const systemSelect = `<label class="kwc-notify-option${systemAllowed ? "" : " kwc-notify-option-disabled"}"${systemTitle}><span>${esc(systemLabel)}</span><select id="${prefix}-system-mode" data-kwc-notify-system-mode ${systemAllowed ? "" : "disabled"}><option value="all"${systemMode === "all" ? " selected" : ""}>${esc(systemAllLabel)}</option><option value="join-leave"${systemMode === "join-leave" ? " selected" : ""}>${esc(systemJoinLeaveLabel)}</option><option value="off"${systemMode === "off" ? " selected" : ""}>${esc(systemOffLabel)}</option></select></label>`;
    const typingRow = typingDisplayPreferenceAvailable()
      ? `<label class="kwc-notify-option"><input id="kwc-prefs-typing-display" type="checkbox" ${state.typingDisplayEnabled !== false ? "checked" : ""}> <span>${esc(labels.showTypingIndicator || "Show typing indicators")}</span></label>`
      : "";
    return `<div class="kwc-notify-options">
      ${row("normalChat", "Normal chat")}
      ${normalChatIdleOptionsHtml(prefix)}
      ${row("dm", "DM")}
      ${row("groupChat", "Group chat")}
      ${typingRow}
      ${row("mentions", "@Mention")}
      ${row("replies", "Replies")}
      ${row("reactions", "Reactions")}
      ${systemSelect}
      ${row("keywords", "Keyword alerts")}
    </div>`;
  }

  function bindNotificationOptionInputs(container, onChange) {
    if (!container) return;
    container.querySelectorAll("[data-kwc-normal-chat-idle]").forEach(select => {
      select.addEventListener("change", () => {
        setNormalChatIdleMinutes(select.value);
        if (typeof onChange === "function") onChange(currentNotificationOptions());
      });
    });
    container.querySelectorAll("[data-kwc-notify-system-mode]").forEach(select => {
      if (select.disabled) { select.value = "off"; return; }
      select.addEventListener("change", () => {
        setNotificationSystemMode(select.value);
        if (typeof onChange === "function") onChange(currentNotificationOptions());
      });
    });
    container.querySelectorAll("[data-kwc-notify-option]").forEach(input => {
      if (input.disabled) { input.checked = false; return; }
      input.addEventListener("change", () => {
        setNotificationOption(input.dataset.kwcNotifyOption, input.checked);
        if (typeof onChange === "function") onChange(currentNotificationOptions());
      });
    });
  }

  function prefStatusLabel(labels, key, fallback) {
    return labels && labels[key] ? String(labels[key]) : t("preferences." + key, fallback);
  }

  function notificationStatusText(labels = {}) {
    if (!state.browserNotificationsEnabled) return prefStatusLabel(labels, "notificationsServerDisabled", "Notifications are disabled by server configuration.");
    if (!notificationApiSupported()) return prefStatusLabel(labels, "notificationsUnsupported", "This browser does not support notifications.");
    if (Notification.permission === "denied") return prefStatusLabel(labels, "notificationsPermissionDenied", "Notification permission is blocked in this browser.");
    if (notificationsEnabledLocal() && Notification.permission === "granted") return prefStatusLabel(labels, "notificationsEnabledStatus", "Enabled in this browser.");
    if (Notification.permission === "granted") return prefStatusLabel(labels, "notificationsAllowedDisabledStatus", "Allowed by browser, disabled in chat settings.");
    return prefStatusLabel(labels, "notificationsNotRequestedStatus", "Permission is not requested yet.");
  }

  function webPushIsIosLike() {
    try {
      const ua = String(navigator.userAgent || "");
      const platform = String(navigator.platform || "");
      return /iPad|iPhone|iPod/i.test(ua) || (platform === "MacIntel" && Number(navigator.maxTouchPoints || 0) > 1);
    } catch (_) {
      return false;
    }
  }

  function webPushIsInstalledWebApp() {
    try { if (state.isStandalone) return true; } catch (_) {}
    try { if (navigator.standalone === true) return true; } catch (_) {}
    try { if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true; } catch (_) {}
    try { if (window.matchMedia && window.matchMedia("(display-mode: fullscreen)").matches) return true; } catch (_) {}
    return false;
  }

  function webPushRequiresInstalledWebApp() {
    // Android can use the background Web Push path directly. iOS/iPadOS Web Push
    // is the special case: it must run as an installed Home Screen web app.
    // Desktop clients intentionally use the foreground Notification API instead.
    return webPushIsIosLike() && !webPushIsInstalledWebApp();
  }

  function webPushUnavailableReason(labels = {}) {
    // Document PiP mirrors the original page's live connection and notification
    // owner. Never attempt Service Worker / Push registration in the PiP document.
    if (state.isPip) return prefStatusLabel(labels, "webPushUnsupported", "Web Push is not available in this server configuration.");
    if (!state.webPushEnabled) return prefStatusLabel(labels, "webPushServerDisabled", "Web Push is disabled by server configuration.");
    if (!state.webPushAvailable || !state.webPushVapidPublicKey) return prefStatusLabel(labels, "webPushUnsupported", "Web Push is not available in this server configuration.");
    if (!state.token) return t("error.not_logged_in", "Not logged in.");
    if (webPushRequiresInstalledWebApp()) return prefStatusLabel(labels, "webPushStandaloneRequired", "On iOS/iPadOS, add this chat page to the Home Screen and open it as a web app to use mobile/background push.");
    if (typeof window !== "undefined" && window.isSecureContext === false) return prefStatusLabel(labels, "webPushInsecure", "Web Push requires HTTPS or localhost.");
    if (!("serviceWorker" in navigator)) return prefStatusLabel(labels, "webPushNoServiceWorker", "This browser does not support Service Worker.");
    if (!("PushManager" in window)) return prefStatusLabel(labels, "webPushNoPushManager", "This browser does not support Push API.");
    if (!notificationApiSupported()) return prefStatusLabel(labels, "notificationsUnsupported", "This browser does not support notifications.");
    if (Notification.permission === "denied") return prefStatusLabel(labels, "notificationsPermissionDenied", "Notification permission is blocked in this browser.");
    return "";
  }

  function canUseWebPush() {
    return !webPushUnavailableReason({});
  }

  function webPushStatusText(labels = {}) {
    if (state.webPushLastError) return state.webPushLastError;
    const reason = webPushUnavailableReason(labels);
    if (reason) return reason;
    return notificationsEnabledLocal() ? prefStatusLabel(labels, "webPushEnabledStatus", "Enabled in this browser.") : prefStatusLabel(labels, "webPushDisabledStatus", "Disabled in this browser.");
  }

  function notificationUsesMobilePushUi() {
    try {
      // Web Push is the background/mobile delivery path. Do not infer "mobile"
      // from touch capability alone: Windows touch PCs and 2-in-1 devices often
      // expose multiple coarse touch points but should keep the desktop
      // Notification API path.
      if (webPushIsIosLike()) return true;
      const ua = String(navigator.userAgent || "");
      if (/Android/i.test(ua)) return true;
      try {
        if (navigator.userAgentData && typeof navigator.userAgentData.mobile === "boolean") {
          return navigator.userAgentData.mobile === true;
        }
      } catch (_) {}
      if (/Windows NT|Macintosh|CrOS|X11|Linux/i.test(ua)) return false;
      return /Mobile|Phone|Tablet/i.test(ua);
    } catch (_) { return false; }
  }

  function unifiedNotificationStatusText(labels = {}) {
    return notificationUsesMobilePushUi() ? webPushStatusText(labels) : notificationStatusText(labels);
  }

  function unifiedNotificationHelpText(labels = {}) {
    return notificationUsesMobilePushUi()
      ? prefStatusLabel(labels, "webPushHelp", "Mobile push requires mobile push to be enabled and notification permission to be allowed.")
      : prefStatusLabel(labels, "notificationsPageHelp", "Browser notifications are available only in supported browsers.");
  }

  async function requestBrowserNotifications() {
    if (!state.browserNotificationsEnabled || !notificationApiSupported()) return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission === "denied") return false;
    try {
      const result = await Notification.requestPermission();
      return result === "granted";
    } catch (_) {
      return false;
    }
  }

  function notificationMobileVisibilitySemantics() {
    // Mobile browsers/PWAs commonly report document.hasFocus() as false while
    // the page is visibly in the foreground. visibilityState is the reliable
    // foreground signal there; desktop keeps the stricter focus requirement.
    try { return notificationUsesMobilePushUi(); } catch (_) { return false; }
  }

  function notificationDocumentForeground(doc) {
    const target = doc || document;
    if (!target || target.hidden || target.visibilityState === "hidden") return false;
    if (notificationMobileVisibilitySemantics()) return true;
    try {
      if (typeof target.hasFocus === "function" && !target.hasFocus()) return false;
    } catch (_) {}
    return true;
  }

  function notificationHostActivelyViewed() {
    if (state.minimized) return false;
    if (state.hostPageVisible === false) return false;
    const mobileVisibility = notificationMobileVisibilitySemantics();
    if (!mobileVisibility && state.hostPageFocused === false) return false;
    // The iframe document itself does not need focus when the parent map page is
    // focused. Requiring iframe document.hasFocus() caused false notifications on
    // desktop after clicking the map outside the chat frame.
    if (document.hidden || document.visibilityState === "hidden") return false;
    try {
      const parentWindow = window.parent && window.parent !== window ? window.parent : window;
      const parentDocument = parentWindow.document || document;
      if (parentWindow === window) {
        if (!notificationDocumentForeground(parentDocument)) return false;
      } else {
        if (parentDocument.hidden || parentDocument.visibilityState === "hidden") return false;
        if (!mobileVisibility && typeof parentDocument.hasFocus === "function" && !parentDocument.hasFocus()) return false;
      }
    } catch (_) {
      // Cross-origin parent access may fail; hostAttention is the authoritative
      // fallback in that case and was already checked above.
    }
    return true;
  }

  function notificationViewStatePayload() {
    const active = notificationHostActivelyViewed();
    const dmThreadId = active && state.dmModalOpen && !state.dmAuditMode ? String(state.dmActiveThreadId || "") : "";
    const groupRoomId = active && state.groupModalOpen && !state.groupAuditMode ? String(state.groupActiveRoomId || "") : "";
    const publicChat = active && !dmThreadId && !groupRoomId && publicChatActuallyViewed();
    if (publicChat) noteNormalChatViewed();
    if (groupRoomId) resetGroupChatNotificationBurst(groupRoomId);
    return {active, publicChat, dmThreadId, groupRoomId};
  }

  function activePrivateNotificationView() {
    const view = notificationViewStatePayload();
    if (!view.active) return {active:false, publicChat:false, dmThreadId:"", groupRoomId:""};
    const dmThreadId = String(view.dmThreadId || "").trim();
    const groupRoomId = String(view.groupRoomId || "").trim();
    const publicChat = view.publicChat === true && !dmThreadId && !groupRoomId;
    if (!dmThreadId && !groupRoomId && !publicChat) return {active:false, publicChat:false, dmThreadId:"", groupRoomId:""};
    return {active:true, publicChat, dmThreadId, groupRoomId};
  }

  // 현재 탭의 private-view attention 상태를 서버 heartbeat로 보낸다. 이 정보는 같은 계정의 다른 기기 Push까지 억제할 수 있으므로 짧은 TTL의 일시 상태로만 취급한다.

  // Publishes this tab’s private-view attention as a server heartbeat. Because it can suppress Push on other devices of the same account, it is treated only as short-lived TTL state.

  function publishWebPushViewState(force = false, overrideActive = null) {
    // Active private-conversation viewing is account attention state. Report it
    // even when this browser itself has no Push subscription, so a foreground
    // desktop session can suppress duplicate Push on the same account's phone.
    if (!state.token) return Promise.resolve(false);
    const view = activePrivateNotificationView();
    if (overrideActive === false) {
      view.active = false;
      view.publicChat = false;
      view.dmThreadId = "";
      view.groupRoomId = "";
    }
    const signature = [view.active ? "1" : "0", view.publicChat ? "1" : "0", view.dmThreadId || "", view.groupRoomId || ""].join("|");
    const now = Date.now();
    if (!force && signature === webPushViewLastSignature && now - webPushViewLastSentAt < WEB_PUSH_VIEW_HEARTBEAT_MS - 250) {
      return Promise.resolve(true);
    }
    webPushViewLastSignature = signature;
    webPushViewLastSentAt = now;
    return api("/push/view-state", {
      method: "POST",
      body: JSON.stringify({
        deviceId: webPushDeviceId(),
        clientId: webPushViewClientId,
        active: view.active === true,
        publicChat: view.publicChat === true,
        dmThreadId: view.dmThreadId || "",
        groupRoomId: view.groupRoomId || ""
      }),
      timeoutMs: 5000,
      keepalive: true,
      returnHttpErrorResponse: true
    }).then(res => !!(res && res.ok !== false)).catch(() => false);
  }

  function startWebPushViewHeartbeat() {
    if (webPushViewTimer) return;
    webPushViewTimer = setInterval(() => { publishWebPushViewState(false).catch(() => {}); }, WEB_PUSH_VIEW_HEARTBEAT_MS);
    const refresh = () => {
      publishNotificationViewState();
      publishWebPushViewState(true).catch(() => {});
      // Mobile browsers can keep the exact target message rendered while the page
      // transitions between background/foreground without firing a chat-box scroll.
      // Re-check the canonical inbox immediately; the sweep itself still requires
      // genuine host attention and exact message/viewport overlap before consuming.
      scheduleVisibleNotificationReadSweep();
    };
    const refreshVisibleTargets = () => {
      scheduleVisibleNotificationReadSweep();
    };
    document.addEventListener("visibilitychange", refresh, true);
    window.addEventListener("focus", refresh, true);
    window.addEventListener("blur", refresh, true);
    window.addEventListener("resize", refreshVisibleTargets, {passive:true});
    window.addEventListener("orientationchange", refreshVisibleTargets, {passive:true});
    if (window.visualViewport) {
      // On mobile the software keyboard and browser chrome change visualViewport
      // geometry without necessarily scrolling the chat element itself. Debounced
      // visibility sweeps make the invariant explicit: once an exact target becomes
      // visibly exposed, its inbox row is read/removed without waiting for another
      // message, inbox sync, or manual chat scroll.
      window.visualViewport.addEventListener("resize", refreshVisibleTargets, {passive:true});
      window.visualViewport.addEventListener("scroll", refreshVisibleTargets, {passive:true});
    }
    window.addEventListener("pagehide", () => { publishWebPushViewState(true, false).catch(() => {}); }, true);
    window.addEventListener("beforeunload", () => { publishWebPushViewState(true, false).catch(() => {}); }, true);
  }

  function publishNotificationViewState() {
    const view = notificationViewStatePayload();
    if (window.parent && window.parent !== window && !state.isPip) {
      postFrame("notificationViewState", view);
    }
    publishWebPushViewState(true).catch(() => {});
  }

  // 알림 대상 DM/그룹을 현재 사용자가 실제로 보고 있는지 판단한다. modal 선택만이 아니라 page visibility, focus, minimize 상태까지 모두 만족해야 한다.

  // Determines whether the notification target DM/group is genuinely being viewed. Matching the selected modal alone is insufficient; page visibility, focus, and non-minimized state must also match.

  function notificationTargetCurrentlyVisible(options = {}) {
    if (!notificationHostActivelyViewed()) return false;
    if (options.publicChat === true) return true;
    const dmThreadId = String(options.dmThreadId || "").trim();
    if (dmThreadId) {
      const modal = document.querySelector(".kwc-dm-modal-backdrop:not(.kwc-group-modal-backdrop) .kwc-dm-modal");
      if (modal && state.dmModalOpen && !state.dmAuditMode && String(state.dmActiveThreadId || "") === dmThreadId) return true;
    }
    const groupRoomId = String(options.groupRoomId || "").trim();
    if (groupRoomId) {
      const modal = document.querySelector(".kwc-group-modal-backdrop .kwc-group-modal");
      if (modal && state.groupModalOpen && !state.groupAuditMode && String(state.groupActiveRoomId || "") === groupRoomId) return true;
    }
    return false;
  }

  function applyAccountNotificationViewState(data) {
    const now = Date.now();
    const serverTime = Number(data && data.serverTime || 0);
    const hasServerClock = Number.isFinite(serverTime) && serverTime > 0;
    const dm = new Map();
    const group = new Map();
    const addEntries = (target, items) => {
      if (!Array.isArray(items)) return;
      for (const item of items) {
        if (!item || typeof item !== "object") continue;
        const id = String(item.id || "").trim();
        const serverExpiresAt = Number(item.expiresAt || 0);
        if (!id || !Number.isFinite(serverExpiresAt)) continue;
        const expiresAt = hasServerClock ? now + Math.max(0, serverExpiresAt - serverTime) : serverExpiresAt;
        if (!Number.isFinite(expiresAt) || expiresAt <= now) continue;
        const previous = Number(target.get(id) || 0);
        if (expiresAt > previous) target.set(id, expiresAt);
      }
    };
    addEntries(dm, data && data.dmThreads);
    addEntries(group, data && data.groupRooms);
    state.notificationAccountDmViews = dm;
    state.notificationAccountGroupViews = group;
    const serverPublicExpiresAt = Number(data && data.publicChatExpiresAt || 0);
    state.notificationAccountPublicViewExpiresAt = Number.isFinite(serverPublicExpiresAt) && serverPublicExpiresAt > 0
      ? (hasServerClock ? now + Math.max(0, serverPublicExpiresAt - serverTime) : serverPublicExpiresAt)
      : 0;
  }

  function accountNotificationTargetActivelyViewed(options = {}) {
    if (notificationTargetCurrentlyVisible(options)) return true;
    const now = Date.now();
    if (options.publicChat === true) {
      const expiresAt = Number(state.notificationAccountPublicViewExpiresAt || 0);
      if (Number.isFinite(expiresAt) && expiresAt > now) return true;
      state.notificationAccountPublicViewExpiresAt = 0;
      return false;
    }
    const lookup = (map, id) => {
      if (!map || !id) return false;
      const expiresAt = Number(map.get(id) || 0);
      if (!Number.isFinite(expiresAt) || expiresAt <= now) {
        if (typeof map.delete === "function") map.delete(id);
        return false;
      }
      return true;
    };
    const dmThreadId = String(options.dmThreadId || "").trim();
    if (dmThreadId && lookup(state.notificationAccountDmViews, dmThreadId)) return true;
    const groupRoomId = String(options.groupRoomId || "").trim();
    if (groupRoomId && lookup(state.notificationAccountGroupViews, groupRoomId)) return true;
    return false;
  }

  const NORMAL_CHAT_IDLE_MINUTES_KEY = "kwc.notify.normalChatIdleMinutes";
  const NORMAL_CHAT_IDLE_CHOICES = [15, 30, 60, 120];
  const GROUP_CHAT_BURST_LIMIT = 3;
  const groupChatExternalBurstCounts = new Map();
  let normalChatLastViewedAt = Date.now();
  let normalChatIdleAlertSent = false;

  function normalizeNormalChatIdleMinutes(value) {
    const n = Number(value);
    return NORMAL_CHAT_IDLE_CHOICES.includes(n) ? n : 30;
  }

  function normalChatIdleMinutes() {
    try {
      const stored = localStorage.getItem(NORMAL_CHAT_IDLE_MINUTES_KEY);
      return normalizeNormalChatIdleMinutes(stored == null ? 30 : stored);
    } catch (_) {
      return 30;
    }
  }

  function setNormalChatIdleMinutes(value) {
    const minutes = normalizeNormalChatIdleMinutes(value);
    try { localStorage.setItem(NORMAL_CHAT_IDLE_MINUTES_KEY, String(minutes)); } catch (_) {}
    scheduleAccountNotificationPreferencesSave();
    return minutes;
  }

  function publicChatActuallyViewed() {
    if (!notificationHostActivelyViewed() || state.minimized || guestChatHidden()) return false;
    if (state.dmModalOpen || state.groupModalOpen) return false;
    if (document.querySelector(".kwc-modal-backdrop")) return false;
    const box = document.getElementById("kwc-messages");
    return !!box && box.clientHeight > 0;
  }

  function noteNormalChatViewed() {
    if (!publicChatActuallyViewed()) return false;
    normalChatLastViewedAt = Date.now();
    normalChatIdleAlertSent = false;
    return true;
  }

  function normalChatIdleNotificationAllowed() {
    if (publicChatActuallyViewed()) {
      noteNormalChatViewed();
      return false;
    }
    if (normalChatIdleAlertSent) return false;
    const idleMs = normalChatIdleMinutes() * 60_000;
    if (Date.now() - Number(normalChatLastViewedAt || 0) < idleMs) return false;
    normalChatIdleAlertSent = true;
    return true;
  }

  function resetGroupChatNotificationBurst(roomId) {
    const id = String(roomId || "").trim();
    if (id) groupChatExternalBurstCounts.delete(id);
  }

  function groupChatExternalBurstAllowed(roomId) {
    const id = String(roomId || "").trim();
    if (!id) return true;
    const current = Math.max(0, Number(groupChatExternalBurstCounts.get(id) || 0));
    if (current >= GROUP_CHAT_BURST_LIMIT) return false;
    groupChatExternalBurstCounts.set(id, current + 1);
    return true;
  }

  function normalChatIdleOptionsHtml(prefix = "kwc-notify") {
    const current = normalChatIdleMinutes();
    const optionLabel = value => value < 60
      ? fmt("preferences.notifyNormalChatIdleMinutesOption", "{minutes} min", {minutes:value})
      : fmt("preferences.notifyNormalChatIdleHoursOption", "{hours} hr", {hours:value / 60});
    return `<label class="kwc-notify-option kwc-notify-sub-option"><span>${esc(t("preferences.notifyNormalChatIdleAfter", "Normal chat alert after not viewing for"))}</span><select id="${prefix}-normal-chat-idle" data-kwc-normal-chat-idle>${NORMAL_CHAT_IDLE_CHOICES.map(value => `<option value="${value}"${value === current ? " selected" : ""}>${esc(optionLabel(value))}</option>`).join("")}</select></label>`;
  }

  function attentionNeededForNotification(force = false) {
    if (force) return true;
    if (!state.browserNotificationsOnlyWhenHidden) return true;
    // Use the host page foreground state rather than iframe focus. This keeps
    // desktop embedded maps and mobile/PWA visibility behavior consistent.
    return !notificationHostActivelyViewed();
  }

  function showBrowserNotification(title, body, options = {}) {
    if (options.force !== true && accountNotificationTargetActivelyViewed(options)) return false;
    const finalTitle = title || configuredNotificationTitle();
    const finalBody = String(body || "");
    const navUrl = options.url || notificationNavigationUrl(options);
    // The in-chat inbox is account state, not a browser-permission side effect.
    // Every connected client may observe the same eligible event; the server
    // deduplicates it and broadcasts one canonical inbox/read state to all devices.
    if (options.store !== false) addNotificationInboxItem({title: finalTitle, body: finalBody, time: options.time || Date.now(), type: options.type || "notification", tag: options.tag || "", messageId: options.messageId || "", dmThreadId: options.dmThreadId || "", dmMessageId: options.dmMessageId || "", groupRoomId: options.groupRoomId || "", groupMessageId: options.groupMessageId || "", url: navUrl || ""});
    if (options.external === false) return false;
    if (!state.browserNotificationsEnabled || !notificationsEnabledLocal()) return false;
    // When this browser has an active Web Push subscription, the push service is
    // the single OS-notification path. Keep the in-chat inbox entry but suppress
    // the page Notification API copy so the same keyword/message cannot ring twice.
    if (state.webPushSubscriptionActive && options.force !== true) return false;
    if (!attentionNeededForNotification(options.force === true)) return false;
    // Message preview is built in for eligible notifications; there is no user/admin option.
    const visibleBody = String(body || "");
    if (window.parent && window.parent !== window && !state.isPip) {
      postFrame("showNotification", {
        title: finalTitle,
        body: visibleBody,
        tag: options.tag || "kwc",
        force: options.force === true,
        url: navUrl || "",
        messageId: options.messageId || "",
        dmThreadId: options.dmThreadId || "",
        dmMessageId: options.dmMessageId || "",
        groupRoomId: options.groupRoomId || "",
        groupMessageId: options.groupMessageId || ""
      });
      return true;
    }
    if (!notificationApiSupported() || Notification.permission !== "granted") return false;
    try {
      const n = new Notification(finalTitle, {
        body: visibleBody,
        tag: options.tag || "kwc",
        renotify: true,
        silent: false
      });
      n.onclick = () => {
        try { window.focus(); } catch (_) {}
        try { navigateFromNotification({url: navUrl, messageId: options.messageId || "", dmThreadId: options.dmThreadId || "", dmMessageId: options.dmMessageId || "", groupRoomId: options.groupRoomId || "", groupMessageId: options.groupMessageId || ""}); } catch (_) {}
        try { n.close(); } catch (_) {}
      };
      return true;
    } catch (_) {
      return false;
    }
  }

  function plainNotificationText(value, limit = 180) {
    let text = String(value || "");
    text = text.replace(/[§&]x(?:[§&][0-9a-fA-F]){6}/g, "");
    text = text.replace(/[§&][0-9a-fA-Fk-oK-OrR]/g, "");
    text = text.replace(/<[^>]+>/g, "");
    text = text.replace(/\s+/g, " ").trim();
    if (limit > 0 && text.length > limit) text = text.slice(0, Math.max(0, limit - 1)) + "…";
    return text;
  }

  function currentUserMatchesMessage(msg) {
    if (!msg) return false;
    const userUuid = String(state.userUuid || "").trim().toLowerCase();
    const senderUuid = String(msg.senderUuid || msg.actorUuid || "").trim().toLowerCase();
    if (userUuid && senderUuid && userUuid === senderUuid) return true;
    const username = String(state.username || "").toLowerCase();
    const senderUsername = String(msg.senderUsername || msg.realSender || msg.sender || "").toLowerCase();
    if (username && senderUsername && username === senderUsername) return true;
    return false;
  }

  function messageMentionsCurrentUser(msg) {
    if (!msg || typeof msg !== "object") return false;
    // 5.2.0 resolves @mentions on the server against real names and visible
    // display names. The per-viewer boolean also preserves longest-name wins
    // and same-display-name team mentions without exposing account UUID lists.
    if (Object.prototype.hasOwnProperty.call(msg, "mentioned")) return msg.mentioned === true;
    // Compatibility fallback for an older peer/page payload: require @ and the
    // complete real username. Never treat an unprefixed name as a mention.
    const name = plainMinecraftName(String(state.username || "")).trim();
    if (!name) return false;
    return String(msg.message || msg.body || "").toLowerCase().includes("@" + name.toLowerCase());
  }

  function messageRepliesToCurrentUser(msg) {
    if (!msg || !msg.replyToId) return false;
    const target = messageById(msg.replyToId);
    if (target && currentUserMatchesMessage(target)) return true;
    const replySender = plainMinecraftName(String(msg.replyToSender || "")).trim().toLowerCase();
    const username = plainMinecraftName(String(state.username || "")).trim().toLowerCase();
    if (replySender && username && replySender === username) return true;
    return false;
  }

  function replyNotificationTitle(sender) {
    return fmt("notifications.replyTitle", "Reply from {sender}", {sender: sender || configuredNotificationTitle()});
  }

  function maybeNotifyReaction(data) {
    if (!data || !state.token) return;
    if (isPersonallyBlockedUuid(data.actorUuid || "")) return;
    const actor = plainMinecraftName(String(data.actorLabel || "")).trim() || t("sender.unknown", "Unknown");
    const reaction = String(data.reaction || "");
    const messageId = String(data.messageId || "");
    if (!reaction || !messageId) return;
    const title = t("reaction.notificationTitle", "Reaction");
    const body = fmt("reaction.notificationBody", "{user} reacted with {reaction}.", {user: actor, reaction});
    const tag = "kwc-reaction-" + messageId + "-" + String(data.actorUuid || "") + "-" + reaction;
    // Match the other notification categories: one shared account preference
    // controls the browser/in-chat notification path, while the same preference
    // is synchronized to background Web Push subscriptions server-side.
    if (!browserNotificationOption("reactions")) return;
    showBrowserNotification(title, body, {type:"reaction", tag, messageId, publicChat:true, time: data.time || data.createdAt || Date.now()});
  }

  function maybeNotifyChatMessage(msg) {
    if (!msg) return;
    if (isPersonallyBlockedMessage(msg)) return;
    const own = currentUserMatchesMessage(msg);
    if (own) return;
    const source = String(msg.source || "").toLowerCase();
    const system = source === "event" || source === "system" || source === "server";
    const sender = plainNotificationText(msg.sender || configuredNotificationTitle(), 80);
    const body = plainNotificationText(displayMessageText(msg) || msg.message || "", 180);
    const systemAllowed = !system || systemNotificationAllowedForMessage(msg);
    const keyword = systemAllowed ? notificationKeywordMatch(sender + " " + body) : "";
    if (keyword && browserNotificationOption("keywords")) {
      showBrowserNotification(keywordNotificationTitle(keyword), (system ? configuredNotificationTitle() : sender) + (body ? ": " + body : ""), {tag: "kwc-keyword-" + keyword, type: "keyword", messageId: msg.id || "", publicChat:true, time: msg.time || msg.timestamp || msg.createdAt || Date.now()});
      return;
    }
    const replyToMe = messageRepliesToCurrentUser(msg);
    if (!system && replyToMe && browserNotificationOption("replies")) {
      showBrowserNotification(replyNotificationTitle(sender), body, {tag: "kwc-reply-" + String(msg.replyToId || msg.id || ""), type: "reply", messageId: msg.id || "", publicChat:true, time: msg.time || msg.timestamp || msg.createdAt || Date.now()});
      return;
    }
    const mention = messageMentionsCurrentUser(msg);
    if (system) {
      if (!systemAllowed) return;
    } else if (mention) {
      if (!browserNotificationOption("mentions")) return;
    } else {
      if (!browserNotificationOption("normalChat")) return;
      if (!normalChatIdleNotificationAllowed()) return;
    }
    showBrowserNotification(system ? configuredNotificationTitle() : sender, body, {tag: system ? "kwc-system" : "kwc-chat", type: system ? "system" : (mention ? "mention" : "chat"), messageId: msg.id || "", publicChat: !system, time: msg.time || msg.timestamp || msg.createdAt || Date.now()});
  }

  function maybeNotifyDirectMessage(message, threadId) {
    if (!message) return;
    if (isPersonallyBlockedMessage(message)) return;
    const targetThreadId = String(threadId || message.threadId || "").trim();
    if (accountNotificationTargetActivelyViewed({dmThreadId: targetThreadId})) return;
    const own = currentUserMatchesMessage(message);
    if (own) return;
    const sender = plainNotificationText(message.senderDisplayName || message.senderUsername || t("dm.title", "Messages"), 80);
    const body = plainNotificationText(message.body || "", 180);
    const keyword = notificationKeywordMatch(sender + " " + body);
    if (keyword && browserNotificationOption("keywords")) {
      showBrowserNotification(keywordNotificationTitle(keyword), t("dm.title", "Messages") + ": " + sender + (body ? " · " + body : ""), {tag: "kwc-keyword-" + keyword, type: "keyword", dmThreadId: threadId || message.threadId || "", dmMessageId: message.id || "", time: message.time || message.createdAt || Date.now()});
      return;
    }
    if (!browserNotificationOption("dm")) return;
    showBrowserNotification(t("dm.title", "Messages") + ": " + sender, body, {tag: "kwc-dm-" + String(threadId || message.threadId || ""), dmThreadId: threadId || message.threadId || "", dmMessageId: message.id || "", time: message.time || message.createdAt || Date.now()});
  }

  function maybeNotifyDirectThread(thread) {
    if (!thread || Number(thread.unread || 0) <= 0) return;
    if (isPersonallyBlockedUuid(thread.otherUuid || thread.otherPlayerUuid || "")) return;
    if (accountNotificationTargetActivelyViewed({dmThreadId: String(thread.id || "")})) return;
    const sender = plainNotificationText(thread.otherLabel || thread.otherDisplayName || thread.otherUsername || t("dm.title", "Messages"), 80);
    const body = plainNotificationText(thread.lastMessage || "", 180);
    const keyword = notificationKeywordMatch(sender + " " + body);
    if (keyword && browserNotificationOption("keywords")) {
      showBrowserNotification(keywordNotificationTitle(keyword), t("dm.title", "Messages") + ": " + sender + (body ? " · " + body : ""), {tag: "kwc-keyword-" + keyword, type: "keyword", dmThreadId: thread.id || "", dmMessageId: thread.lastMessageId || "", time: thread.updatedAt || Date.now()});
      return;
    }
    if (!browserNotificationOption("dm")) return;
    showBrowserNotification(t("dm.title", "Messages") + ": " + sender, body, {tag: "kwc-dm-" + String(thread.id || ""), dmThreadId: thread.id || "", dmMessageId: thread.lastMessageId || "", time: thread.updatedAt || Date.now()});
  }

  function maybeNotifyGroupRoom(room) {
    if (!room || Number(room.unread || 0) <= 0) return;
    if (accountNotificationTargetActivelyViewed({groupRoomId: String(room.id || "")})) return;
    const roomName = plainNotificationText(room.name || t("group.title", "Group chats"), 80);
    const body = plainNotificationText(room.lastMessage || "", 180);
    const keyword = notificationKeywordMatch(roomName + " " + body);
    if (keyword && browserNotificationOption("keywords")) {
      showBrowserNotification(keywordNotificationTitle(keyword), roomName + (body ? " · " + body : ""), {tag: "kwc-keyword-" + keyword, type: "keyword", groupRoomId: room.id || "", groupMessageId: room.lastMessageId || "", time: room.updatedAt || Date.now()});
      return;
    }
    if (!browserNotificationOption("groupChat")) return;
    const external = groupChatExternalBurstAllowed(String(room.id || ""));
    showBrowserNotification(roomName, body, {tag: "kwc-group-" + String(room.id || ""), groupRoomId: room.id || "", groupMessageId: room.lastMessageId || "", time: room.updatedAt || Date.now(), external});
  }

  function maybeNotifyGroupMessage(message, room) {
    if (!message) return;
    if (isPersonallyBlockedMessage(message)) return;
    const roomId = String(room && room.id || message.roomId || "").trim();
    if (accountNotificationTargetActivelyViewed({groupRoomId: roomId})) {
      resetGroupChatNotificationBurst(roomId);
      return;
    }
    const messageId = String(message.id || "").trim();
    const notificationKey = roomId && messageId ? roomId + ":" + messageId : "";
    if (notificationKey) {
      if (state.groupNotificationSeen.has(notificationKey)) return;
      state.groupNotificationSeen.add(notificationKey);
      while (state.groupNotificationSeen.size > 512) {
        const oldest = state.groupNotificationSeen.values().next().value;
        if (oldest == null) break;
        state.groupNotificationSeen.delete(oldest);
      }
    }
    const own = currentUserMatchesMessage(message);
    if (own) return;
    const roomName = plainNotificationText(room && room.name || t("group.title", "Group chats"), 80);
    const sender = plainNotificationText(message.senderDisplayName || message.senderUsername || "", 60);
    const membershipEvent = message.eventType === "member_join" || message.eventType === "member_leave";
    const body = plainNotificationText(membershipEvent ? groupMembershipEventText(message) : (message.body || ""), 180);
    const keyword = notificationKeywordMatch(roomName + " " + sender + " " + body);
    if (keyword && browserNotificationOption("keywords")) {
      showBrowserNotification(keywordNotificationTitle(keyword), membershipEvent ? (roomName + (body ? " · " + body : "")) : (roomName + (sender ? " · " + sender : "") + (body ? " · " + body : "")), {tag: "kwc-keyword-" + keyword, type: "keyword", groupRoomId: roomId, groupMessageId: message.id || "", time: message.time || message.createdAt || Date.now()});
      return;
    }
    const replyToMe = message.replyToMe === true || messageRepliesToCurrentUser(message);
    if (!membershipEvent && replyToMe && browserNotificationOption("replies")) {
      showBrowserNotification(replyNotificationTitle(sender || roomName), body, {tag: "kwc-group-reply-" + roomId + "-" + String(message.id || ""), type: "reply", groupRoomId: roomId, groupMessageId: message.id || "", time: message.time || message.createdAt || Date.now()});
      return;
    }
    const mention = !membershipEvent && messageMentionsCurrentUser(message);
    if (mention && browserNotificationOption("mentions")) {
      showBrowserNotification(roomName + (sender ? " · " + sender : ""), body, {tag: "kwc-group-mention-" + roomId + "-" + String(message.id || ""), type: "mention", groupRoomId: roomId, groupMessageId: message.id || "", time: message.time || message.createdAt || Date.now()});
      return;
    }
    if (!browserNotificationOption("groupChat")) return;
    const external = groupChatExternalBurstAllowed(roomId);
    showBrowserNotification(membershipEvent ? roomName : (roomName + (sender ? " · " + sender : "")), body, {tag: "kwc-group-" + roomId, groupRoomId: roomId, groupMessageId: message.id || "", time: message.time || message.createdAt || Date.now(), external});
  }

  function base64UrlToUint8Array(value) {
    const padding = "=".repeat((4 - String(value).length % 4) % 4);
    const base64 = (String(value) + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(base64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function webPushScopeUrl() {
    // One registration per API deployment, even when main/test share an origin,
    // account credentials and VAPID keys. Never reuse their common page root.
    return new URL(apiBase.replace(/\/+$/, "") + "/push/", currentPageOpenUrl() || window.location.href).href;
  }

  function cleanNavigationBaseUrl(value) {
    const raw = String(value || "").trim();
    if (!raw || raw === "about:blank") return "";
    try { return new URL(raw, window.location.href === "about:blank" ? window.location.origin + "/" : window.location.href).href; } catch (_) { return ""; }
  }

  function currentPageOpenUrl() {
    const cfg = typeof window !== "undefined" && window.KokotoWebChatConfig ? window.KokotoWebChatConfig : {};
    const candidates = [
      cfg.parentPageUrl,
      cfg.pageUrl,
      state.parentPageUrl,
      window.location.href
    ];
    for (const item of candidates) {
      const url = cleanNavigationBaseUrl(item);
      if (url) return url;
    }
    return "";
  }

  function configuredStandaloneOpenUrl() {
    const cfg = typeof window !== "undefined" && window.KokotoWebChatConfig ? window.KokotoWebChatConfig : {};
    const standaloneEnabled = state.isStandalone || state.standaloneWebEnabled === true || (state.config && state.config.standaloneWebEnabled === true) || cfg.standalone === true;
    if (!standaloneEnabled) return "";
    const candidates = [
      state.standaloneWebPublicUrl,
      state.config && state.config.standaloneWebPublicUrl,
      cfg.standalonePublicUrl,
      state.standaloneWebPath,
      state.config && state.config.standaloneWebPath,
      cfg.standalonePath
    ];
    for (const item of candidates) {
      const url = cleanNavigationBaseUrl(item);
      if (url) return url;
    }
    return "";
  }

  function notificationOpenUrl() {
    try {
      // A push subscription belongs to the page where the user enabled it.
      // Therefore the open URL must prefer that current/parent page, regardless
      // of frontend.standalone settings. Standalone URLs are only a fallback for
      // standalone pages that cannot expose a clean current URL.
      const base = currentPageOpenUrl() || configuredStandaloneOpenUrl() || window.location.href;
      const url = new URL(base, window.location.href === "about:blank" ? window.location.origin + "/" : window.location.href);
      ["kwcMessage", "kwcDmThread", "kwcDmMessage", "kwcGroupRoom", "kwcGroupMessage", "bmwcMessage", "bmwcDmThread", "bmwcDmMessage", "bmwcGroupRoom", "bmwcGroupMessage"].forEach(k => url.searchParams.delete(k));
      return url.href;
    } catch (_) {
      return currentPageOpenUrl() || configuredStandaloneOpenUrl() || String(window.location.href || "");
    }
  }

  function waitForServiceWorkerActive(reg, timeoutMs = 8000) {
    if (!reg) return Promise.resolve(reg);
    if (reg.active) return Promise.resolve(reg);
    const worker = reg.installing || reg.waiting;
    if (!worker) return Promise.resolve(reg);
    return new Promise(resolve => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        try { worker.removeEventListener("statechange", onStateChange); } catch (_) {}
        resolve(reg);
      };
      const onStateChange = () => {
        if (worker.state === "activated" || worker.state === "redundant") finish();
      };
      try { worker.addEventListener("statechange", onStateChange); } catch (_) {}
      if (worker.state === "activated" || worker.state === "redundant") finish();
      else setTimeout(finish, Math.max(1000, Math.min(30000, Number(timeoutMs) || 8000)));
    });
  }

  let webPushParentRequestSeq = 0;

  function webPushNeedsParentRegistration() {
    try {
      if (state.isStandalone || state.isPip) return false;
      if (!window.parent || window.parent === window) return false;
      // Addon mode runs the chat app in a script-written about:blank iframe.
      // That document can read the parent origin, but Chromium rejects Service
      // Worker registration from it with InvalidStateError. Register from the
      // real BlueMap parent document instead, then keep the same subscribe API.
      return String(window.location.href || "") === "about:blank" || !!state.parentPageUrl;
    } catch (_) {
      return false;
    }
  }

  function requestParentWebPush(action, payload = {}, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      if (!webPushNeedsParentRegistration()) {
        reject(new Error("parent_web_push_unavailable"));
        return;
      }
      const requestId = "kwc-webpush-" + Date.now() + "-" + (++webPushParentRequestSeq);
      let timer = null;
      const cleanup = () => {
        try { window.removeEventListener("message", onMessage); } catch (_) {}
        if (timer) clearTimeout(timer);
      };
      const onMessage = event => {
        if (!trustedParentMessageEvent(event)) return;
        const data = event && event.data || {};
        if (!data || data.source !== "KWCParent" || data.type !== "webPushParentResult" || data.requestId !== requestId) return;
        cleanup();
        if (data.ok === true) resolve(data.result || {});
        else reject(new Error(String(data.error || "parent_web_push_failed")));
      };
      window.addEventListener("message", onMessage);
      timer = setTimeout(() => {
        cleanup();
        reject(new Error("parent_web_push_timeout"));
      }, Math.max(3000, Math.min(45000, Number(timeoutMs) || 15000)));
      postFrame("webPushParentRequest", {requestId, action, payload});
    });
  }

  async function registerWebPushServiceWorker() {
    const swUrl = apiBase + "/push/sw.js?v=" + encodeURIComponent(String(state.serverVersion || Date.now()));
    const scope = webPushScopeUrl();
    const reg = await navigator.serviceWorker.register(swUrl, {scope, updateViaCache: "none"});
    try { await reg.update(); } catch (_) {}
    await waitForServiceWorkerActive(reg);
    return reg;
  }

  async function createWebPushSubscriptionJson() {
    if (webPushNeedsParentRegistration()) {
      const result = await requestParentWebPush("subscribe", {
        apiBase,
        serverVersion: state.serverVersion || "",
        vapidPublicKey: state.webPushVapidPublicKey || "",
        scope: webPushScopeUrl(),
        openUrl: notificationOpenUrl()
      });
      if (!result || !result.subscription) throw new Error("parent_web_push_empty_subscription");
      return result.subscription;
    }
    const reg = await registerWebPushServiceWorker();
    const existing = await reg.pushManager.getSubscription();
    const sub = existing || await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: base64UrlToUint8Array(state.webPushVapidPublicKey)});
    return sub.toJSON();
  }

  async function unsubscribeWebPushBrowserSubscription() {
    if (webPushNeedsParentRegistration()) {
      const result = await requestParentWebPush("unsubscribe", {apiBase, scope: webPushScopeUrl()}).catch(e => ({error: e && e.message ? e.message : String(e || "")}));
      return result && result.endpoint ? String(result.endpoint || "") : "";
    }
    if (!("serviceWorker" in navigator)) return "";
    const reg = await navigator.serviceWorker.getRegistration(webPushScopeUrl()).catch(() => null);
    if (!reg || !reg.pushManager || new URL(reg.scope).href !== new URL(webPushScopeUrl()).href) return "";
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return "";
    const endpoint = sub.endpoint || "";
    await sub.unsubscribe().catch(() => false);
    return endpoint;
  }

  function webPushPushServiceFailure(error) {
    const name = error && error.name ? String(error.name) : "";
    const message = error && (error.message || error.name) ? String(error.message || error.name) : "";
    return /AbortError/i.test(name + " " + message) && /push service|registration failed/i.test(message);
  }

  function noteWebPushAutomaticFailure(error) {
    if (!webPushPushServiceFailure(error)) return false;
    // Browser push-service failures are outside KWC. Repeating subscribe from
    // startup/login/account-sync only creates a retry loop, so pause automatic
    // attempts for this page. User-triggered enable/test can still retry now.
    state.webPushAutoFailure = "push-service";
    state.webPushAutoRetryAfter = Date.now() + 15 * 60 * 1000;
    return true;
  }

  function clearWebPushAutomaticFailure() {
    state.webPushAutoFailure = "";
    state.webPushAutoRetryAfter = 0;
  }

  function webPushErrorText(error) {
    const message = error && (error.message || error.name) ? String(error.message || error.name) : "";
    if (error && error.status) return t("preferences.webPushFailedHttp", "Web Push failed: HTTP {status}").replace("{status}", String(error.status));
    if (/permission/i.test(message)) return t("preferences.notificationsPermissionDenied", "Notification permission is blocked in this browser.");
    if (/secure|ssl|https/i.test(message)) return t("preferences.webPushInsecure", "Web Push requires HTTPS or localhost.");
    if (/VAPID|applicationServerKey/i.test(message)) return t("preferences.webPushInvalidVapid", "Web Push failed: invalid VAPID key.");
    if (/push service|registration failed/i.test(message)) return t("preferences.webPushServiceUnavailable", "Web Push failed: the browser push service is unavailable. Retry later or use Test notification to retry now.");
    if (/AbortError|timeout/i.test(message)) return t("preferences.webPushTimeout", "Web Push failed: request timed out.");
    if (/invalid state/i.test(message)) return t("preferences.webPushInvalidDocument", "Web Push failed: the addon iframe document cannot register a Service Worker directly. Update chat.js so the BlueMap parent page performs the registration.");
    if (/parent_web_push_unavailable/i.test(message)) return t("preferences.webPushParentUnavailable", "Web Push failed: addon parent registration bridge is not available.");
    return message ? t("preferences.webPushFailedWithMessage", "Web Push failed: {message}").replace("{message}", message) : t("preferences.webPushFailed", "Web Push failed.");
  }

  let desktopWebPushCleanupDone = false;

  async function cleanupDesktopWebPushSubscription() {
    if (desktopWebPushCleanupDone || notificationUsesMobilePushUi()) return;
    desktopWebPushCleanupDone = true;
    // Older 5.0.0 builds could create a PushManager subscription on desktop even
    // though desktop notifications use the page Notification API. Remove that
    // stale browser/server subscription once, without disabling page notifications.
    await disableWebPush();
  }

  async function enableWebPush(options = {}) {
    if (!notificationUsesMobilePushUi()) {
      await cleanupDesktopWebPushSubscription();
      return false;
    }
    const reason = webPushUnavailableReason({
      webPushServerDisabled: t("preferences.webPushServerDisabled", "Web Push is disabled by server configuration."),
      webPushUnsupported: t("preferences.webPushUnsupported", "Web Push is not available in this browser or server configuration."),
      webPushInsecure: t("preferences.webPushInsecure", "Web Push requires HTTPS or localhost."),
      webPushNoServiceWorker: t("preferences.webPushNoServiceWorker", "This browser does not support Service Worker."),
      webPushNoPushManager: t("preferences.webPushNoPushManager", "This browser does not support Push API."),
      notificationsUnsupported: t("preferences.notificationsUnsupported", "This browser does not support notifications."),
      notificationsPermissionDenied: t("preferences.notificationsPermissionDenied", "Notification permission is blocked in this browser.")
    });
    if (reason) {
      state.webPushLastError = reason;
      writeStorageValue(LEGACY_WEB_PUSH_ENABLED_KEY, null);
      return false;
    }
    if (options.automatic === true && Date.now() < Number(state.webPushAutoRetryAfter || 0)) return false;
    if (state.webPushRegistering) return false;
    state.webPushRegistering = true;
    state.webPushLastError = "";
    try {
      const ok = webPushNeedsParentRegistration() ? true : await requestBrowserNotifications();
      if (!ok) {
        state.webPushLastError = t("preferences.notificationsPermissionDenied", "Notification permission is blocked in this browser.");
        return false;
      }
      setNotificationsEnabledLocal(true);
      const json = await createWebPushSubscriptionJson();
      const opts = currentNotificationOptions();
      await api("/push/subscribe", {method: "POST", body: JSON.stringify({
        deviceId: webPushDeviceId(),
        endpoint: json.endpoint || "",
        p256dh: json.keys && json.keys.p256dh || "",
        auth: json.keys && json.keys.auth || "",
        notifyNormalChat: opts.normalChat === true,
        normalChatIdleMinutes: normalChatIdleMinutes(),
        notifyDm: opts.dm === true,
        notifyGroupChat: opts.groupChat === true,
        notifyMentions: opts.mentions === true,
        notifyReplies: opts.replies === true,
        notifyReactions: opts.reactions === true,
        notifySystem: opts.system === true,
        notifySystemMode: opts.systemMode || (opts.system === true ? "all" : "off"),
        notifyKeywords: opts.keywords === true,
        keywords: notificationKeywordsText(),
        language: selectedLocale(),
        openUrl: notificationOpenUrl()
      })});
      writeStorageValue(LEGACY_WEB_PUSH_ENABLED_KEY, null);
      state.webPushLastError = "";
      state.webPushSubscriptionActive = true;
      clearWebPushAutomaticFailure();
      publishWebPushViewState(true).catch(() => {});
      return true;
    } catch (e) {
      const pushServiceFailure = noteWebPushAutomaticFailure(e);
      if (!pushServiceFailure || options.automatic !== true) console.warn("KOKOTO WebChat Web Push subscribe failed", e);
      state.webPushLastError = webPushErrorText(e);
      writeStorageValue(LEGACY_WEB_PUSH_ENABLED_KEY, null);
      return false;
    } finally {
      state.webPushRegistering = false;
    }
  }

  async function disableWebPush() {
    try {
      // Viewing-state heartbeat is independent from this device's Push
      // subscription. Turning Push off here must not make another device alert
      // while this account is still actively reading the exact private room.
      const endpoint = await unsubscribeWebPushBrowserSubscription();
      if (state.token) await api("/push/unsubscribe", {method: "POST", body: JSON.stringify({
        endpoint,
        deviceId: webPushDeviceId(),
        clearLegacy: true
      })}).catch(() => {});
    } catch (_) {
    } finally {
      writeStorageValue(LEGACY_WEB_PUSH_ENABLED_KEY, null);
      state.webPushLastError = "";
      state.webPushSubscriptionActive = false;
      clearWebPushAutomaticFailure();
    }
  }

  async function testWebPush() {
    state.webPushLastError = "";
    const ok = await enableWebPush({automatic: false});
    if (!ok) return false;
    try {
      const res = await api("/push/test", {method: "POST", body: JSON.stringify({deviceId: webPushDeviceId()})});
      if (!res || res.ok === false) throw new Error(res && res.error || "push_test_failed");
      state.webPushLastError = t("preferences.webPushTestSent", "Test push sent. Check this device's notification area.");
      return true;
    } catch (e) {
      state.webPushLastError = webPushErrorText(e);
      return false;
    }
  }

  function accountNotificationPayload() {
    const opts = currentNotificationOptions();
    return {
            normalChat: opts.normalChat === true,
      normalChatIdleMinutes: normalChatIdleMinutes(),
      dm: opts.dm === true,
      groupChat: opts.groupChat === true,
      mentions: opts.mentions === true,
      replies: opts.replies === true,
      reactions: opts.reactions === true,
      systemMode: opts.systemMode || (opts.system === true ? "all" : "off"),
      keywords: opts.keywords === true,
      removeReadInboxItems: opts.removeReadInboxItems !== false,
      keywordText: notificationKeywordsText()
    };
  }

  async function saveAccountNotificationPreferences() {
    if (!state.token || state.applyingAccountNotificationPreferences) return false;
    try {
      const res = await api("/preferences/notifications", {method: "POST", body: JSON.stringify(accountNotificationPayload())});
      return !!(res && res.ok !== false);
    } catch (_) {
      return false;
    }
  }

  function scheduleAccountNotificationPreferencesSave() {
    if (!state.token || state.applyingAccountNotificationPreferences) return;
    if (state.accountNotificationSyncTimer) clearTimeout(state.accountNotificationSyncTimer);
    state.accountNotificationSyncTimer = setTimeout(() => {
      state.accountNotificationSyncTimer = null;
      saveAccountNotificationPreferences().catch(() => {});
    }, 350);
  }

  async function loadAccountNotificationPreferences() {
    if (!state.token) return false;
    try {
      const res = await api("/preferences/notifications");
      const prefs = res && res.preferences;
      if (!prefs || typeof prefs !== "object") return false;
      // First 5.0.0 use: preserve the browser's existing KWC notification/keyword
      // settings by promoting them into the account store once. Later browsers
      // then receive the same account-wide settings instead of starting empty.
      if (prefs.configured !== true) return await saveAccountNotificationPreferences();
      state.applyingAccountNotificationPreferences = true;
      try {
        setNotificationSystemMode(prefs.systemMode || (prefs.system === false ? "off" : "all"));
        if (Object.prototype.hasOwnProperty.call(prefs, "normalChatIdleMinutes")) setNormalChatIdleMinutes(prefs.normalChatIdleMinutes);
        ["normalChat", "dm", "groupChat", "mentions", "replies", "reactions", "keywords", "removeReadInboxItems"].forEach(name => {
          if (Object.prototype.hasOwnProperty.call(prefs, name)) setNotificationOption(name, prefs[name] === true);
        });
        if (Object.prototype.hasOwnProperty.call(prefs, "keywordText")) setNotificationKeywordsText(prefs.keywordText || "");
      } finally {
        state.applyingAccountNotificationPreferences = false;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  async function loadAccountPresencePreferences() {
    if (!state.token) {
      state.presenceStatus = "online";
      state.presencePreferenceLoaded = false;
      return false;
    }
    try {
      const res = await api("/preferences/presence", {timeoutMs: 8000});
      const prefs = res && res.preferences && typeof res.preferences === "object" ? res.preferences : res;
      const status = String(prefs && prefs.status || "online").toLowerCase();
      state.presenceStatus = status === "busy" ? "busy" : status === "offline" ? "offline" : "online";
      state.presencePreferenceLoaded = true;
      return true;
    } catch (_) {
      state.presencePreferenceLoaded = false;
      return false;
    }
  }

  async function setAccountPresenceStatus(status) {
    if (!state.token) return false;
    status = String(status || "online").toLowerCase();
    if (status !== "busy" && status !== "offline") status = "online";
    const previousStatus = state.presenceStatus || "online";
    state.presenceStatus = status;
    try {
      const res = await api("/preferences/presence", {
        method: "POST",
        body: JSON.stringify({status}),
        timeoutMs: 8000,
        returnHttpErrorResponse: true
      });
      if (!res || res.ok === false) throw new Error(String(res && res.error || "presence_preferences_save_failed"));
      const prefs = res.preferences && typeof res.preferences === "object" ? res.preferences : res;
      const saved = String(prefs && prefs.status || "online").toLowerCase();
      state.presenceStatus = saved === "busy" ? "busy" : saved === "offline" ? "offline" : "online";
      state.presencePreferenceLoaded = true;
      refreshPresenceSurfaces().catch(() => {});
      return true;
    } catch (_) {
      state.presenceStatus = previousStatus;
      return false;
    }
  }

  async function loadAccountTypingPreferences() {
    if (!state.token) {
      state.typingDisplayEnabled = true;
      state.typingPreferenceLoaded = false;
      scheduleTypingIndicatorRefresh();
      return false;
    }
    try {
      const res = await api("/preferences/typing", {timeoutMs: 8000});
      if (res && Object.prototype.hasOwnProperty.call(res, "enabled")) state.typingUserDisplayControl = res.enabled === true;
      state.typingDisplayEnabled = !res || res.displayEnabled !== false;
      state.typingPreferenceLoaded = true;
      scheduleTypingIndicatorRefresh();
      return true;
    } catch (_) {
      state.typingPreferenceLoaded = false;
      return false;
    }
  }

  async function setAccountTypingDisplayEnabled(enabled) {
    if (!state.token || !state.typingUserDisplayControl) return false;
    const previous = state.typingDisplayEnabled !== false;
    state.typingDisplayEnabled = enabled !== false;
    scheduleTypingIndicatorRefresh();
    try {
      const res = await api("/preferences/typing", {
        method: "POST",
        body: JSON.stringify({displayEnabled: state.typingDisplayEnabled}),
        timeoutMs: 8000,
        returnHttpErrorResponse: true
      });
      if (!res || res.ok === false) throw new Error(String(res && res.error || "typing_preferences_save_failed"));
      const prefs = res.preferences && typeof res.preferences === "object" ? res.preferences : res;
      state.typingDisplayEnabled = !prefs || prefs.displayEnabled !== false;
      state.typingPreferenceLoaded = true;
      scheduleTypingIndicatorRefresh();
      return true;
    } catch (_) {
      state.typingDisplayEnabled = previous;
      scheduleTypingIndicatorRefresh();
      return false;
    }
  }

  function typingDisplayPreferenceAvailable() {
    // Prefer either freshly loaded source of truth. The public config and the
    // account preference endpoint normally agree, but using both prevents a
    // transient refresh/order mismatch from hiding the per-account control.
    return !!(state.token && (state.typingUserDisplayControl || (state.config && state.config.typingUserDisplayControl === true)));
  }

  function typingDisplayAllowedForCurrentUser() {
    if (!state.typingUserDisplayControl || !state.token) return true;
    return state.typingDisplayEnabled !== false;
  }

  async function ensurePreferredWebPush() {
    if (!notificationUsesMobilePushUi()) {
      await cleanupDesktopWebPushSubscription();
      return;
    }
    if (notificationsEnabledLocal() && canUseWebPush()) await enableWebPush({automatic: true});
  }

  function buildUserPreferencesPayload() {
    const configured = Array.isArray(state.config && state.config.uiUserFontOptions) ? state.config.uiUserFontOptions : [];
    const options = configured.length ? configured : ["", "system-ui, sans-serif", "Arial, sans-serif", "Verdana, sans-serif", "Georgia, serif", "serif", "monospace"];
    const seen = new Set();
    const fontOptions = options.filter(v => {
      v = String(v || "");
      if (seen.has(v)) return false;
      seen.add(v);
      return true;
    }).map(v => ({value: String(v || ""), label: fontOptionLabel(v)}));

    const fontHelpParts = preferencesFontHelpParts();
    const noteParts = preferencesNoteParts();

    return {
      labels: {
        title: t("preferences.title", "Chat settings"),
        theme: t("preferences.theme", "Theme"),
        themeDefault: t("preferences.themeDefault", "Default"),
        themeSystem: t("preferences.themeSystem", "System"),
        themeDark: t("preferences.themeDark", "Dark"),
        themeLight: t("preferences.themeLight", "Light"),
        themeHighContrast: t("preferences.themeHighContrast", "High contrast"),
        languageAndTheme: t("preferences.languageAndTheme", "Language and theme"),
        windowSettings: t("preferences.windowSettings", "Window settings"),
        fontSettings: t("preferences.fontSettings", "Font settings"),
        themeResetNote: t("preferences.themeResetNote", "Changing the theme resets visual chat settings to the theme defaults."),
        opacity: t("opacity.title", "Opacity"),
        fontSize: t("preferences.fontSize", "Font size"),
        fontFamily: t("preferences.fontFamily", "Font"),
        fontCustom: t("preferences.fontCustom", "Custom font"),
        fontCustomPlaceholder: t("preferences.fontCustomPlaceholder", "Installed font name or CSS font-family"),
        fontApply: t("preferences.fontApply", "Apply"),
        fontTest: t("preferences.fontTest", "Test"),
        fontHelp: fontHelpParts[0] || t("preferences.fontHelp", "Find the font family name in your OS font settings."),
        fontExample: fontHelpParts[1] || t("preferences.fontExample", "Examples: Malgun Gothic, Noto Sans KR, D2Coding."),
        fontDetected: t("preferences.fontDetected", "Detected in this browser: {name}"),
        fontNotDetected: t("preferences.fontNotDetected", "Not detected. Check the font family name or install the font on this device."),
        fontGeneric: t("preferences.fontGeneric", "Generic CSS family: {name}"),
        fontUnknown: t("preferences.fontUnknown", "Could not test this font in this browser."),
        textColor: t("preferences.textColor", "Message text color"),
        uiTextColor: t("preferences.uiTextColor", "UI text color"),
        textShadow: t("preferences.textShadow", "Text shadow"),
        textShadowNone: t("preferences.textShadowNone", "None"),
        textShadowAuto: t("preferences.textShadowAuto", "Auto"),
        textShadowDark: t("preferences.textShadowDark", "Dark shadow"),
        textShadowLight: t("preferences.textShadowLight", "Light shadow"),
        textShadowCustom: t("preferences.textShadowCustom", "Custom"),
        textShadowCustomValue: t("preferences.textShadowCustomValue", "Custom shadow"),
        textShadowCustomColor: t("preferences.textShadowCustomColor", "Shadow color"),
        textShadowCustomX: t("preferences.textShadowCustomX", "X offset"),
        textShadowCustomY: t("preferences.textShadowCustomY", "Y offset"),
        textShadowCustomBlur: t("preferences.textShadowCustomBlur", "Blur"),
        textShadowCustomOpacity: t("preferences.textShadowCustomOpacity", "Opacity"),
        textShadowCustomPreview: t("preferences.textShadowCustomPreview", "Shadow preview"),
        textShadowCustomPlaceholder: t("preferences.textShadowCustomPlaceholder", "0 1px 2px rgba(0, 0, 0, 0.85)"),
        backgroundColor: t("preferences.backgroundColor", "Background color"),
        inputBackgroundColor: t("preferences.inputBackgroundColor", "Input background color"),
        chatBehavior: t("preferences.chatBehavior", "Chat behavior"),
        showTypingIndicator: t("preferences.showTypingIndicator", "Show typing indicators"),
        showTypingIndicatorHelp: t("preferences.showTypingIndicatorHelp", "Show other users' typing activity on this screen. This setting is saved to your KWC account and does not stop your own typing activity from being sent."),
        notifications: t("preferences.notifications", "Notifications"),
        notificationsPage: t("preferences.notificationsPage", "Browser system notifications"),
        notificationsPageHelp: t("preferences.notificationsPageHelp", "Browser notifications are available only in supported browsers."),
        notificationsEnable: t("preferences.notificationsEnable", "Enable notifications"),
        notificationsDisable: t("preferences.notificationsDisable", "Disable notifications"),
        notificationsTest: t("preferences.notificationsTest", "Test notification"),
        notificationsPermissionDenied: t("preferences.notificationsPermissionDenied", "Notification permission is blocked in this browser."),
        notificationsUnsupported: t("preferences.notificationsUnsupported", "This browser does not support notifications."),
        notificationsServerDisabled: t("preferences.notificationsServerDisabled", "Notifications are disabled by server configuration."),
        notificationsEnabledStatus: t("preferences.notificationsEnabledStatus", "Enabled in this browser."),
        notificationsAllowedDisabledStatus: t("preferences.notificationsAllowedDisabledStatus", "Allowed by browser, disabled in chat settings."),
        notificationsNotRequestedStatus: t("preferences.notificationsNotRequestedStatus", "Permission is not requested yet."),
        webPush: t("preferences.webPush", "Mobile/background push"),
        webPushHelp: t("preferences.webPushHelp", "Mobile push requires mobile push to be enabled and notification permission to be allowed."),
        webPushEnable: t("preferences.webPushEnable", "Enable notifications"),
        webPushDisable: t("preferences.webPushDisable", "Disable notifications"),
        webPushTest: t("preferences.webPushTest", "Test notification"),
        webPushTestSent: t("preferences.webPushTestSent", "Test push sent. Check this device's notification area."),
        webPushHowToTest: t("preferences.webPushHowToTest", "Mobile/background push uses the same notification switch and type options. Supported browsers subscribe automatically when notifications are enabled."),
        advancedSettings: t("preferences.advancedSettings", "Advanced settings"),
        webPushUnsupported: t("preferences.webPushUnsupported", "Web Push is not available in this browser or server configuration."),
        webPushServerDisabled: t("preferences.webPushServerDisabled", "Web Push is disabled by server configuration."),
        webPushInsecure: t("preferences.webPushInsecure", "Web Push requires HTTPS or localhost."),
        webPushNoServiceWorker: t("preferences.webPushNoServiceWorker", "This browser does not support Service Worker."),
        webPushNoPushManager: t("preferences.webPushNoPushManager", "This browser does not support Push API."),
        webPushStandaloneRequired: t("preferences.webPushStandaloneRequired", "On iOS/iPadOS, add this chat page to the Home Screen and open it as a web app to use mobile/background push."),
        webPushEnabledStatus: t("preferences.webPushEnabledStatus", "Enabled on this browser."),
        webPushDisabledStatus: t("preferences.webPushDisabledStatus", "Disabled on this browser."),
        notifyTypes: t("preferences.notifyTypes", "Notification types"),
        notifyTypesHelp: t("preferences.notifyTypesHelp", "Notification type settings are shared across the signed-in account. Actual delivery is browser/device-specific, so enable notifications and grant permission separately on each browser/device that should receive them."),
        notifyNormalChat: t("preferences.notifyNormalChat", "Normal chat"),
        notifyDm: t("preferences.notifyDm", "DM"),
        notifyGroupChat: t("preferences.notifyGroupChat", "Group chat"),
        notifyMentions: t("preferences.notifyMentions", "@Mention"),
        notifyReplies: t("preferences.notifyReplies", "Replies"),
        notifyReactions: t("preferences.notifyReactions", "Reactions"),
        notifySystem: t("preferences.notifySystem", "Server"),
        notifySystemAll: t("preferences.notifySystemAll", "All"),
        notifySystemJoinLeave: t("preferences.notifySystemJoinLeave", "Join/leave only"),
        notifySystemOff: t("preferences.notifySystemOff", "Off"),
        notifyKeywords: t("preferences.notifyKeywords", "Keyword alerts"),
        notifyRemoveReadInboxItems: t("preferences.notifyRemoveReadInboxItems", "Remove inbox notification after viewing its message"),
        notifyKeywordsList: t("preferences.notifyKeywordsList", "Keyword alert words"),
        notifyKeywordsHelp: t("preferences.notifyKeywordsHelp", "Comma or line separated. Signed-in users share this keyword list across their KWC account. Actual notification delivery is enabled separately on each browser/device."),
        notifyKeywordsApply: t("preferences.notifyKeywordsApply", "Apply keywords"),
        notifyKeywordsSaved: t("preferences.notifyKeywordsSaved", "Keyword alerts saved."),
        notifyKeywordsNeedsApply: t("preferences.notifyKeywordsNeedsApply", "Keyword list changed. Tap Apply keywords to update push filtering."),
        notifyDisabledByServer: t("preferences.notifyDisabledByServer", "Disabled by server configuration."),
        keywordNotificationTitle: t("preferences.keywordNotificationTitle", "Keyword: {keyword}"),
        presetName: t("preferences.presetName", "Preset name"),
        presets: t("preferences.presets", "Saved chat settings"),
        presetSave: t("preferences.presetSave", "Save"),
        presetLoad: t("preferences.presetLoad", "Load"),
        presetDelete: t("preferences.presetDelete", "Delete"),
        presetExport: t("preferences.presetExport", "Export"),
        presetImport: t("preferences.presetImport", "Import"),
        presetNew: t("preferences.presetNew", "New profile"),
        presetServerHelp: t("preferences.presetServerHelp", "Signed-in users can save multiple chat-setting profiles to their KWC account and load them on other devices."),
        presetLocalHelp: t("preferences.presetLocalHelp", "Guest presets are stored only in this browser."),
        presetImportFailed: t("preferences.presetImportFailed", "Import failed."),
        presetExportFailed: t("preferences.presetExportFailed", "Export failed."),
        presetNamePrompt: t("preferences.presetNamePrompt", "Preset name"),
        presetEmpty: t("preferences.presetEmpty", "No saved settings."),
        presetSaved: t("preferences.presetSaved", "Saved."),
        presetLoaded: t("preferences.presetLoaded", "Loaded."),
        presetDeleted: t("preferences.presetDeleted", "Deleted."),
        presetSaveFailed: t("preferences.presetSaveFailed", "Save failed. Browser storage may be blocked."),
        presetSelectRequired: t("preferences.presetSelectRequired", "Select saved settings first."),
        presetConfirmDelete: t("preferences.presetConfirmDelete", "Delete saved settings {name}?"),
        language: t("preferences.language", "Language"),
        reset: t("button.reset", "Reset"),
        close: t("button.close", "Close"),
        note: noteParts.note,
        noteDrag: noteParts.drag,
        fontDefault: t("preferences.fontDefault", "Default"),
        fontSystem: t("preferences.fontSystem", "System"),
        languageDefault: t("preferences.languageDefault", "Default")
      },
      opacityPercent: Math.round(Number(effectiveOpacity()) * 100),
      defaultOpacityPercent: Math.round(Number(clampOpacity(state.config.uiOpacity)) * 100),
      fontSizePx: Number(formatDecimalNumber(Number(effectiveBaseFontSize()) || 13, 2)),
      defaultFontSizePx: Number(formatDecimalNumber(Number(state.config.uiFontSize || 13), 2)),
      fontFamily: savedUserFontFamily(),
      textColor: effectiveUserTextColor(),
      uiTextColor: effectiveUserUiTextColor(),
      textShadowMode: effectiveUserTextShadowMode(),
      textShadowCustom: effectiveUserTextShadowCustom(),
      backgroundColor: effectiveUserBackgroundColor(),
      inputBackgroundColor: effectiveUserInputBackgroundColor(),
      typingDisplayPreferenceAvailable: typingDisplayPreferenceAvailable(),
      typingDisplayEnabled: state.typingDisplayEnabled !== false,
      notificationsEnabled: notificationsEnabledLocal(),
      webPushEnabledLocal: notificationsEnabledLocal() && canUseWebPush(),
      webPushAvailable: canUseWebPush(),
      webPushNotificationTitle: configuredNotificationTitle(),
      notificationOptions: currentNotificationOptions(),
      notificationOptionsAllowed: currentNotificationOptionsAllowed(),
      notificationKeywords: notificationKeywordsText(),
      accountPreferencesActive: !!state.token,
      fontOptions,
      serverProfilesEnabled: serverUserProfilesActive(),
      serverProfilesMax: state.userProfilesMaxProfiles,
      serverProfilesAllowImportExport: state.userProfilesAllowImportExport,
      serverProfiles: serverUserProfilesActive() ? (state.accountProfiles || []) : [],
      selectedServerProfileId: serverUserProfilesActive() ? selectedAccountProfileId() : "",
      theme: savedUserTheme(),
      themeOptions: [
        {value: "", label: t("preferences.themeDefault", "Default")},
        {value: "system", label: t("preferences.themeSystem", "System")},
        {value: "dark", label: t("preferences.themeDark", "Dark")},
        {value: "light", label: t("preferences.themeLight", "Light")},
        {value: "high-contrast", label: t("preferences.themeHighContrast", "High contrast")}
      ],
      language: savedUserLanguage(),
      languageOptions: [""].concat((state.availableLanguages && state.availableLanguages.length ? state.availableLanguages : ["ko-KR", "en-US", "ja-JP", "zh-CN"]).filter(Boolean)).map(code => ({value: code, label: languageLabel(code)}))
    };
  }

