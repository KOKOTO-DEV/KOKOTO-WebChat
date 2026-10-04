# KOKOTO WebChat Documentation

Start with installation, then jump to the feature you actually use. Every feature page is ordered **How to use → Settings / operation → How it works → Troubleshooting** so normal users can stop early while operators/developers can continue deeper.

WebChat: open **User settings → Help**. KWC renders the bundled/local Markdown as a normal HTML manual, keeps links between Help pages inside the local Help site, and works without Internet access. The top and bottom of every Help page also link to the matching online GitHub documentation and the English Wiki. Game: `/kchat docs en`. Wiki: `/kchat wiki`.

For another language, copy the generated `plugins/KOKOTO-WebChat/docs/_template/en/` directory to `plugins/KOKOTO-WebChat/docs/<locale>/` (for example `docs/de/`) and translate the Markdown files. Server-local translations take priority over bundled docs; unsupported locales fall back to bundled English.

1. [Installation & First Start](01-installation.md)
2. [Public Chat](02-public-chat.md)
3. [Direct Messages](03-direct-messages.md)
4. [Group Chat](04-group-chat.md)
5. [Notifications & Web Push](05-notifications.md)
6. [Search, Replies & Pins](06-search-replies-pins.md)
7. [Profiles, Presence & Blocking](07-profiles-presence-blocking.md)
8. [Reactions & Emoji](08-reactions-emojis.md)
9. [File Uploads & Media](09-file-uploads.md)
10. [Events](10-events.md)
11. [Moderation & Permissions](11-moderation-permissions.md)
12. [Standalone, Adapters & PiP](12-standalone-adapters.md)
13. [Relay & Multi-Server](13-relay-multi-server.md)
14. [HTTPS & Web Hosting](14-https-hosting.md)
15. [Upgrades & Migration](15-upgrades-migration.md)
16. [Troubleshooting](16-troubleshooting.md)
17. [Reference](17-reference.md)

---

GitHub: https://github.com/KOKOTO-DEV/KOKOTO-WebChat
