# アップグレードと移行


## 5.4.0

5.4.0 は設定スキーマを 5.3.0 から 5.4.0 に更新し、Relay Protocol 2.2 は維持します。最後の公開版 5.3.3 から更新する前に KWC データをバックアップしてください。未公開の 5.3.4 開発変更は 5.4.0 に含みます。設定移行、Web 専用アカウント、プロフィール UUID、保存した会話の PDF 画面を検証環境で確認してください。

`release-version` は現在の KWC 製品リリース表示で、自動的に現在のバージョンへ同期されます。`config-version` はそれとは独立した設定スキーマ/移行マーカーです。

[ドキュメントホーム](README.md)

## 使い方

- upgrade 前に KWC data directory を backup します。
- binary を交換して data/config を維持し、migration log と login/public/DM/group/upload/notification/Relay を試験します。
- KWC は version/config 変更ごとに browser を強制 reload しません。

### 詳しい使い方

### 設定マイグレーション

既存値は保持しますが、active migration では古い config text を継承しません。現在の bundled `config.yml` を新しい template として作成し、既存 operator 値だけを overlay します。旧 comment・順序・空白・indent は破棄され、最新 bundled comment/layout を使用します。

現在 version の完全な reference は常に次へ生成されます。

```text
<KWC data dir>/config-reference-5.4.0.yml
```

これは `ui.language` で選択した内蔵言語（`en-US`、`ko-KR`、`ja-JP`、`zh-CN`）と同じ言語で表示した現在のデフォルト設定の管理者向けコピーです。未対応/カスタム UI 言語では英語の設定表示を使用します。reference は migration 入力には使用しません。`/kchat reload` は live service を停止する前に YAML を検証し、不正な YAML なら現在の実行設定を維持します。

`config-version` がない、または現在の config スキーマ version と異なる場合、KWC は実 `config.yml` に対して一度だけ migration を行います。

- 最新 bundled `config.yml` を新しい file の template にします。
- 既存 operator 値をその template に overlay します。
- 旧 comment・順序・空白・indent は引き継ぎません。
- 旧 marker が `*_auto_migration` でない場合、実 version upgrade 前に元の `config.yml` を backup します。
- 既存設定の bundled default が新 version で変わった場合は自動上書きせず review 対象に残します。
- 実ファイルを `config-version: "5.4.0_auto_migration"` とします。

その後、次を生成します。

```text
<KWC data dir>/config-migration-5.4.0.yml
```

これは不足設定を copy/paste する fragment ではなく **review report** です。自動挿入数、operator 判断が必要な default 変更、最終確認用の正確な version marker、current-vs-reference の**設定値セマンティック差分**を記録します。Difference は解析済み YAML の path/value だけを比較し、comment、空行、indent、引用符形式、行位置、key 順は無視します。各 Difference block は説明 comment を重複コピーせず、その設定の実際の YAML 値 block だけを表示し、list/map は複数行構造を維持します。不足設定と comment はすでに実 config の適切な位置へ挿入されるため、diff の先頭に巨大な reference-only block として並びません。

判定基準:

| 実 `config.yml` | 動作 |
|---|---|
| `config-version` がない/以前/異なる | migration を実行し `5.4.0_auto_migration` にして migration/review report を生成 |
| `config-version: "5.4.0_auto_migration"` | 自動 migration 有効。startup/reload ごとに最新 bundled `config.yml` から再構築し、現在値を overlay して report/diff を更新 |
| `config-version: "5.4.0"` | 現在 version の自動 migration を停止。同一 version の migration/backfill を skip し、古い migration 案内を削除 |

この marker は **review 状態ではなく自動 migration の有効/無効**を表します。

```yaml
# 確認済みでも自動 migration を継続
config-version: "5.4.0_auto_migration"

# 同一 version の自動 migration を停止
config-version: "5.4.0"
```

後で実際の plugin version upgrade が発生した場合は、新しい version の `_auto_migration` 状態に入ります。

### リロードと再起動

`/kchat reload`:

- 多くの config 変更
- HTTP service と relay の再生成
- UI default 更新

Restart 必須:

- JAR 交換
- Java code 変更
- load order 変更

`/kchat reload` は `bluemap reload light` を自動要求します。asset がまだ古い場合または自動実行に失敗した場合は `/bluemap reload light` を手動実行してください。

## 設定 / 運用

この機能に直接関係する主な設定領域は次のとおりです。

- `config-version`
- `migration fragment`
- `update-check`

ライブ変更可能な値は Web Admin Settings、起動/配備値は `config.yml` で管理します。UI 非表示はサーバー側権限確認の代わりにはなりません。

## 動作の仕組み

- config migration と stored-data migration は別です。
- frontend asset は source fragment から再生成され adapter は startup/reload で static file を再設置できます。

設定/データは可能な限り既存値を保持して前方移行し、推測できない値は migration fragment で明示します。

## トラブルシューティング

- upgrade 後も旧 frontend に見える場合は proxy/browser cache と adapter asset を確認します。
- default は実行 build 同梱 config を基準にします。

---

← [HTTPS と Web ホスティング](14-https-hosting.md) · [ドキュメントホーム](README.md) · [トラブルシューティング](16-troubleshooting.md) →
