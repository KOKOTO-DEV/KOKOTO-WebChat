# リアクションと絵文字

[ドキュメントホーム](README.md)

## 使い方

- message action から reaction を追加します。
- emoji/reaction picker は検索、recent、favorite に対応します。
- custom emoji は canonical token を使い Web UI で animation 表示できます。

### 詳しい使い方

### カスタム絵文字

```yaml
emoji:
  enabled: true
  show-button: true
  directory: "emojis"
  max-file-size-kb: 512
  max-total-size-mb: 64
  render-size-px: 32
  picker-size-px: 44
  message-token-limit: 12
  token-format: "short"
```

ファイル配置:

```text
<KWC data dir>/emojis/default/wave.png
<KWC data dir>/emojis/reaction/happy.gif
```

token:

```text
:default/wave:
:reaction/happy:
:emoji:default/wave:
```

`token-format: short` は `:pack/name:` を挿入し、`legacy` は `:emoji:pack/name:` を挿入します。解析時は両形式を受け付けます。

管理者は Web emoji manager から folder 作成、**1 回の picker で複数 PNG/JPG/JPEG/GIF/WEBP を選択して即時 upload**、item rename、delete を実行できます。multi-file upload は順番に処理し、既存の per-file validation、storage accounting、unique-name allocation、audit log、PNG sidecar generation を維持します。file/pack rename 後は古い token を含む過去メッセージが表示できなくなる場合があります。

既存および新規の pack directory 名/file 名/token は canonicalize されます。未対応文字と空白は保存前に除去し、同一 pack 内の衝突は数値 suffix で解決します。同じ emoji 名を別 pack で使うことはできます。

一時的に `/emojis` の取得に失敗しても、ブラウザーは直前に正常取得したカタログを保持し、上限付き指数バックオフで再試行します。SSE 再接続後はカタログを強制再同期し、管理者がカタログを変更した場合は `emoji-catalog` SSE イベントで他のブラウザーにも更新を通知します。`emoji.message-token-limit: 0` は再同期後も無制限として扱います。

### 21.1 ゲーム内絵文字処理

既定:

```yaml
emoji:
  game-link:
    enabled: false
```

この状態では token を保持し、ImageEmojis-Bero など game-side renderer に任せます。

KWC conversion mode:

```yaml
emoji:
  game-link:
    enabled: true
    mode: "link"
    label-format: ":{id}:"
    max-links-per-message: 4
```

mode:

- `preserve`: token をそのまま保持
- `label`: 設定した label だけを出力
- `link`: label と短い image URL を出力

### ImageEmojis-Bero 1.9.x

推奨設定:

```yaml
emojisFolder: "/KOKOTO-WebChat/emojis"
templateFormat: ":<emoji>:"
replaceInCommands: true
```

権限:

```text
imageemojis.use
```

`replaceInCommands` は `/kchat reply`, `/kchat dm`, `/kchat group` の token 変換に必要です。Relay server すべてで pack/file name を一致させます。

```text
/emojis reload
/emojis update
```

詳細は `08-reactions-emojis.md`。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `emoji`
- `notifications.notify-reactions`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- emoji ID/metadata/permission/reaction state は server authority です。
- Relay は browser-specific markup ではなく canonical token を保持します。

リアクションの権威はメッセージ元サーバーです。カスタム絵文字 ID/メタデータはサーバー管理、検索/お気に入りは表示・アカウント設定です。

## トラブルシューティング

- emoji 不足は catalog/permission/file limit/public URL を確認します。
- game に raw token が出る場合は game-side emoji integration を確認します。

同名の絵文字を差し替える場合：管理者の削除操作は元ファイルと対応する PNG ファイルを実際に削除します。画像 URL に内容のバージョンを含めるため、名前とサイズが同じでも内容が変われば新しい画像になります。表示中のチャットやリアクションもカタログ更新時に更新します。修正版の導入後はページを再読み込みしてください。管理画面以外でファイルを直接差し替えた場合は、サーバーの reload/restart でカタログも更新してください。

絵文字の多いフォルダーはスクロール全体の高さを固定し、表示行の更新でモバイルのスクロール位置が飛ばないようにします。

---

← [プロフィール・プレゼンス・ブロック](07-profiles-presence-blocking.md) · [ドキュメントホーム](README.md) · [ファイルアップロードとメディア](09-file-uploads.md) →
