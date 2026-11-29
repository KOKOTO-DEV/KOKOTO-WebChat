# Notifications & Web Push

> **Feature location:** User settings → Notifications

[Documentation home](README.md)

## How to use

- Ordinary public-chat external notifications use an idle one-shot gate: default 30 minutes (15/30/60/120 selectable), then only the first ordinary message rings until public chat is viewed again.
- Ordinary group-chat external notifications are burst-limited per room: the first 3 unseen ordinary messages may ring, later messages remain unread in the inbox but stay externally silent until that room is viewed.
- Keyword, @mention, and reply categories bypass these ordinary idle/burst gates.
- By default, when the target message is actually viewed, its notification-inbox item is removed; this behavior can be changed from the inbox option.

- The account notification inbox is separate from browser notifications/Web Push.
- Opening the inbox does not mark all items read. By default, viewing the actual target message deletes that notification; this can be disabled in the inbox.
- **Mark all read** keeps entries; **Clear notifications** deletes entries.

### More detail

### System and Event Announcements

```yaml
announcements:
  broadcast-to-web-chat: true
```

Enabled by default:

- Player join
- Player quit
- First join
- Death
- Advancement
- Server start
- Server stop

Disabled by default:

- World change
- Game-mode change
- Level change
- Bed enter
- Web login
- Web logout

Configured messages are fallback/custom text. When an i18n key exists, the web UI can display the event in the selected language.

### Browser Notifications and Web Push

Since 5.0.0, logged-in users' keyword and notification-type choices are stored as account preferences and reused across browsers/devices. Visual settings can be kept in multiple per-account UI profiles for Windows/mobile/etc.; window geometry, minimized state and Web Push endpoints remain device-local. Web Admin controls the maximum profile count and whether JSON import/export is allowed. A private conversation counts as actively viewed only when at least one signed-in KWC browser for the account has a visible and focused page, the chat window is not minimized, the DM/group modal is open, and the current thread/room ID exactly matches the incoming target. This short-lived browser/tab state is reported to the server even when the viewing browser has no Web Push subscription. While any active client is viewing the exact conversation, live browser notifications and account-wide notification-inbox insertion are suppressed in every connected KWC tab for that account, and every Web Push subscription for that account is excluded for that DM/group target. A different room, closed modal, hidden/unfocused page, or minimized chat is treated as not viewing, and normal notification delivery resumes.


Server-side visual profiles are controlled by:

```yaml
ui:
  user-profiles:
    enabled: true
    max-profiles: 5
    allow-import-export: true
```

`max-profiles` accepts 0-20. Profile import/export is for visual settings only; session/identity/Push/device-window data is never included.


```yaml
notifications:
  enabled: true
  only-when-hidden: true
  notify-normal-chat: true
  notify-dm: true
  notify-group-chat: true
  notify-mentions: true
  notify-replies: true
  notify-reactions: true
  notify-system: true
  notify-keywords: true
```

Users can further restrict allowed notification types in Chat settings. **Reactions** is one shared checkbox for both live browser notifications and background/mobile Web Push; each browser/device simply uses the delivery methods it supports. The **@Mention** option triggers only for an explicit `@` followed by a registered real name or display name. At each `@`, KWC chooses the longest matching registered name; accounts that share that exact display name are all notified, so a shared display name can also be used as a team mention. For signed-in users these choices are account-level; guests keep browser-local choices. A server-side `false` cannot be overridden by the user. **Message preview is built in** for eligible browser notifications and Web Push and has no separate user or administrator checkbox. The signed-in notification inbox is account-wide across devices. Opening the inbox or merely opening a DM/Group room does not consume notifications, and unread/read rows are visibly distinguished. The default-on **Remove inbox notification after viewing its message** option is shown at the bottom of the notification inbox, directly above the bulk-action buttons. It deletes only the notification whose exact target message is actually visible. If the option is disabled there, that item remains in the inbox as **Read**. **Mark all read** is an explicit non-destructive bulk action, and **Clear notifications** removes stored items. Notification clicks can navigate to a public message, reply, DM thread, or group room when a target is available. Ordinary public-chat alerts are idle-gated: after public chat has not actually been viewed for 15/30/60/120 minutes (default 30), only the first ordinary message produces browser/Web Push attention until public chat is viewed again. Group ordinary-message alerts are burst-limited per room to the first three unseen messages; later messages still accumulate as unread inbox items but remain externally silent until that room is viewed. Keyword, @mention, and reply alerts bypass these ordinary-message gates when their category is enabled.

Web Push:

```yaml
web-push:
  vapid-public-key: ""
  vapid-private-key: ""
  subject: "mailto:admin@example.com"
  notification-title: ""
  ttl-seconds: 300
```

When VAPID keys are empty, the plugin creates persistent keys. Use a real administrator email or site URL for `subject`.

Platform notes:

- Android and desktop browsers: supported when HTTPS and Push API are available
- iOS/iPadOS: usually requires opening an installed Home Screen web app

## Settings / operation

The most relevant top-level configuration areas are:

- `notifications`
- `web-push`
- `admin-alerts`

Use Web Admin Settings for live-editable values; use `config.yml` for startup/deployment values. UI visibility never replaces server-side permission checks.

## How it works

Inbox timestamps use the original target message/event occurrence time, so a notification discovered later after reconnect does not appear as if it just happened. DM/Group summary fallback rows are tied to the latest message when possible; older room-only summary rows are retired only after the matching conversation is actually viewed at its latest edge.

- Ordinary public chat uses an idle one-shot gate (default 30 min; 15/30/60/120 choices).
- Ordinary group chat rings only for the first 3 unseen messages per room, then stays silent while inbox unread continues. Keyword, @mention and reply notifications bypass these ordinary throttles.

On mobile, returning the page to the foreground, opening or closing the software keyboard, rotating the device, or browser UI changing the visual viewport immediately re-checks the same exact-message visibility rule. These events do not acknowledge anything unless the exact target is actually visible.

The notification inbox is account-backed and separate from browser/OS delivery. Browser foreground Notification and server Web Push share category preferences, while delivery throttles may suppress external ringing without deleting unread inbox records.

## Troubleshooting

- No push: check HTTPS, browser permission, Service Worker and `web-push`.
- Too many alerts: verify saved account preferences and whether a priority category is matching.

## Server separation and visible-message acknowledgement

Push registration is separated by the public API URL, including its origin and path. Use a distinct public API route for each deployment; sharing login credentials or VAPID keys does not identify a server. Set `web-push.notification-title` separately for each server. After upgrading, reload each server page and re-enable notifications if needed. Viewing the exact target message acknowledges its inbox entry without clicking the alert. A message below the mobile visual viewport, including one hidden by the keyboard, is not acknowledged. The inbox is separate from notifications already displayed by the operating system.

---

← [Group Chat](04-group-chat.md) · [Documentation home](README.md) · [Search, Replies & Pins](06-search-replies-pins.md) →
