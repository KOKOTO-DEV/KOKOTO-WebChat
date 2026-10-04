# ファイルアップロードとメディア

> **機能の場所:** 入力欄 → 添付 / ドラッグ＆ドロップ

[ドキュメントホーム](README.md)

## 使い方

- upload button、drag-and-drop、対応 clipboard paste で添付します。
- 公開/DM/group compose は server limit 内で multi-file に対応します。
- 画像/video/audio は設定により preview できます。

### 詳しい使い方

### ファイル/クリップボードアップロード

```yaml
upload:
  enabled: true
  allow-guest-upload: false
  allow-user-upload: true
  allow-moderator-upload: true
  allow-admin-upload: true
  cooldown-seconds: 5
  max-uploads-per-minute: 4
  max-file-size-mb: 20
  max-total-size-mb: 0
  max-files-per-message: 3
  directory: "uploads"
  retention-days: 5
  clipboard-upload-enabled: true
  clipboard-upload-send-mode: "insert"
```

対応: PNG/JPG/JPEG/GIF/WEBP, MP4/WEBM, MP3/M4A/OGG/WAV/FLAC。

`max-total-size-mb: 0` は無制限です。Clipboard mode は `insert` または `send` です。

**Standalone のデスクトップ・マルチウィンドウモード**では、分離した各 DM/グループ会話ウィンドウ自体がドラッグ＆ドロップのアップロード先になります。子ウィンドウへファイルをドロップすると、その DM スレッド/グループルームを有効化してから、その会話の入力欄へアップロード URL を挿入します。従来どおり DM/グループ一覧の親ウィンドウへドロップすることもできます。埋め込み map adapter 表示はサポート対象のマルチウィンドウ配備モードとして文書化しません。

`filename-mode: original` では sanitize 済み Unicode 元名を保持しつつ、連続する空白を `-` に変換します。たとえば `My Screenshot 01.png` は `My-Screenshot-01.png` になります。クリップボードアップロードは `clipboardData.files` から取得できる長いファイル名を優先します。Windows/Chromium が別のクリップボード項目で `202608~1.JPG` のような DOS 8.3 別名を返しても、長い名前を取得できる場合は元の長い名前を使用します。ブラウザーが 8.3 別名しか公開しない場合は、その別名を元ファイル名として保存せず `clipboard-...` 形式の名前へ置き換えます。

### メディアとリンクプレビュー

アップロードメディアの preview:

```yaml
upload:
  preview-images: true
  preview-videos: true
  preview-audio: true
```

YouTube:

```yaml
preview:
  youtube-embed-enabled: true
  youtube-click-to-load: true
  youtube-nocookie: true
  youtube-max-embeds-per-message: 1
```

YouTube Shorts も通常の YouTube preview 経路を使い、縦長レイアウトで表示します。`ui.image-preview-max-per-message` は 1 メッセージ内の画像 preview 数を制限します。`ui.image-preview-max-height` は明示的 px 上限で、`0` にしても viewport ベースの安全上限は残ります。Google Drive image preview は `ui.google-drive-image-preview` で有効化し、`ui.google-drive-preview-mode` で動作を選択できます。

TikTok / X:

```yaml
preview:
  social-embeds:
    enabled: true
    click-to-load: true
    max-embeds-per-message: 2
    tiktok:
      enabled: false
    x:
      enabled: false
      theme: "auto"
      dnt: true
```

外部埋め込みはサードパーティーサービスへのブラウザーリクエストを発生させます。公開サーバーでは自動読み込みを明示的に許可する場合を除き、`click-to-load: true` を維持してください。

Discord CDN cache:

```yaml
preview:
  external-media-cache-enabled: true
  cache-discord-cdn: true
  external-media-cache-retention-days: 5
```

期限付き Discord attachment URL の preview を保存するために使用します。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `upload`
- `preview`
- `moderation`
- `content-filter`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- upload は server 管理で message は managed file reference を保存します。
- `upload.retention-days` は実際の保存期間です。通常メッセージから参照中でも期限を過ぎた upload は削除され、起動時・upload 時だけでなく長時間稼働中も定期的に cleanup されます。
- `pinned.preserve-uploads: true` の場合、公開/グループの pin snapshot が参照する添付は期間 cleanup から除外されます。

アップロードは保存前にサイズ・種類・ファイル名をサーバー検証します。プレビュー表示はアップロード権限を変更しません。

## トラブルシューティング

- media 404 は proxy path と `upload.public-base-url` を確認します。
- 特定 window だけ drag/drop できる場合は compose surface の drop handler を確認します。

---

← [リアクションと絵文字](08-reactions-emojis.md) · [ドキュメントホーム](README.md) · [イベント](10-events.md) →
