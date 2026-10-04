# KOKOTO WebChat ドキュメント

インストールから始め、実際に使う機能へ移動してください。各ページは **使い方 → 設定 / 運用 → 動作の仕組み → トラブルシューティング** の順です。

WebChat: **ユーザー設定 → ヘルプ**。KWC は内蔵/ユーザー Markdown を通常の HTML ドキュメントとして表示し、ページ間リンクもローカル Help 内で移動できるため、インターネット接続なしでも利用できます。各ページの上部と下部には、同じ言語のオンライン GitHub ドキュメントと英語 Wiki へのリンクも表示されます。Game: `/kchat docs ja`. Wiki: `/kchat wiki`.

別の言語を追加する場合は、自動生成される `plugins/KOKOTO-WebChat/docs/_template/en/` を `plugins/KOKOTO-WebChat/docs/<locale>/`（例: `docs/de/`）へコピーし、Markdown を翻訳してください。サーバー側のカスタム翻訳が内蔵文書より優先され、未提供言語は内蔵英語へフォールバックします。

1. [インストールと初回起動](01-installation.md)
2. [公開チャット](02-public-chat.md)
3. [DM（ダイレクトメッセージ）](03-direct-messages.md)
4. [グループチャット](04-group-chat.md)
5. [通知と Web Push](05-notifications.md)
6. [検索・返信・ピン](06-search-replies-pins.md)
7. [プロフィール・プレゼンス・ブロック](07-profiles-presence-blocking.md)
8. [リアクションと絵文字](08-reactions-emojis.md)
9. [ファイルアップロードとメディア](09-file-uploads.md)
10. [イベント](10-events.md)
11. [モデレーションと権限](11-moderation-permissions.md)
12. [Standalone・アダプター・PiP](12-standalone-adapters.md)
13. [Relay とマルチサーバー](13-relay-multi-server.md)
14. [HTTPS と Web ホスティング](14-https-hosting.md)
15. [アップグレードと移行](15-upgrades-migration.md)
16. [トラブルシューティング](16-troubleshooting.md)
17. [リファレンス](17-reference.md)

---

GitHub: https://github.com/KOKOTO-DEV/KOKOTO-WebChat
