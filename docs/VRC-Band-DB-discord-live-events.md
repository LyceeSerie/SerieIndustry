# Discordからの本人用ライブ予定登録

## 利用手順

1. チャンネル `1577166092034379797` で `/live-add` だけを実行する。引数は不要。
2. 本人のDiscord IDに紐づくバンドを選び、続けて形態（VRChat／Cluster／リアル／その他）を選択する。選択肢と応答は操作した本人だけに表示する。
3. 入力画面でイベント名、日本時間の開始・終了日時、任意の場所名・場所リンクを入力し送信する。
4. 保存後、公開イベントカレンダーと該当バンドのライブ予定に反映する。ビルド・審査・通知用PCは不要。

管理人・モデレーターを含め、ロールに関係なく本人が所有するバンドだけを対象にする。運営所有・所有者未設定のバンドは選択できない。対象バンドが出ない場合は、Discord IDへの編集権の移譲を依頼する。

選択肢は25件ごとに表示する。25件を超える場合のみ「前のページ」「次のページ」ボタンを表示する。ページ切替でも所有者を再確認し、コマンドにpageやformatを入力する必要はない。バンド数の上限を追加して回避する方式は採用しない。

## 入力・保存

- 登録画面の有効期限はバンド選択画面の発行から15分。
- 日時の形式は `YYYY-MM-DD HH:mm`。初期値はWebと共通の日本時間20:00開始・3時間後終了。
- Discordの入力画面内では開始日時の変更に連動した終了日時の再計算はできないため、開始を変更した場合は終了も確認する。日付をまたぐ場合は終了日も入力する。
- 場所名と場所リンクはそれぞれ独立した入力欄。リンクだけを設定せず、場所名も入力する。
- 登録元・参加バンドには選択した本人のバンドを設定する。サブタイトル・他の参加バンドの追加、既存イベントの編集・削除はWeb登録画面で行う。
- 保存先・公開先はWebのライブ予定登録と同じ。既存の `managementEvents_` と `BandEvents.normalize` に処理を集約する。
- 同じDiscord送信の再配信はinteraction IDから生成するrequest IDで重複保存を防ぐ。

## 認証と権限

- WorkerはDiscord署名、サーバー、チャンネル、本人のユーザーIDを検証する。このコマンドだけを既存の運営ロール必須処理から分離する。他の管理コマンド・承認操作の制限は維持する。
- 選択・入力画面は発行対象のユーザーIDと期限を含む。別のユーザーや期限切れの操作をWorkerが拒否する。
- Worker→GASは既存の `GAS_HMAC_SECRET` で署名。通知専用鍵では実行できない。
- GASも指定サーバー・チャンネル・actor IDを検証し、保存時に現在の所有者と削除状態を再確認する。クライアント由来の管理者フラグや参加バンド名を信用せず、現在の登録データから設定する。
- Webセッションは不要。署名済みDiscord操作を認証元とし、保存サービスには `portalAdmin:false` を固定して渡す。
- 一覧取得・イベント保存で審査通知ワークフローは起動しない。

## 設定と反映

- Worker設定：`automation/discord/worker/wrangler.jsonc` の `DISCORD_EVENT_CHANNEL_ID`。
- GAS設定：同名のスクリプトプロパティ。未設定の場合も `1577166092034379797` を使う。チャンネル変更時は両方を一致させる。
- `EVENTS_ENABLED=true` と既存イベントシートの設定を使用する。新しい公開シートや秘密値は不要。
- GAS・Workerを更新し、Discordコマンド定義を再登録する。既存のmainへのPush後の「Deploy Discord integration」で配置とコマンド登録を行う。
- Discord側では、そのチャンネルで利用者が「アプリコマンドを使う」権限を持ち、アプリのコマンド権限で `/live-add` が制限されていないことを確認する。

## ソースの役割

| 対象 | ファイル |
| --- | --- |
| コマンド定義・入力画面・送信値の解釈 | `automation/discord/worker/src/user-events.mjs` |
| 署名検証後のルーティング・応答 | `automation/discord/worker/src/index.mjs` |
| 所有バンド取得・保存時の再確認 | `automation/discord/gas/Code.gs` の `userEventOperation_` |
| 保存・公開シート同期 | 同ファイルの `managementEvents_` |
| 日本時間の変換・初期日時・形態 | `SI-HP/src/event-input.mjs`（Webと共通、外部依存なし） |
| 時刻と標準所要時間の設定 | `SI-HP/src/config/event-editor.json` |

Discordモーダルは最大5項目のため、今回の登録画面は基本項目に絞る。参照：[Discord公式のInteraction応答仕様](https://github.com/discord/discord-api-docs/blob/main/developers/interactions/receiving-and-responding.mdx)。
