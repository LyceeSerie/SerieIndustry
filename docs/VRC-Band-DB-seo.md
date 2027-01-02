# SEO・AI検索向けの公開情報整備

## 目的と公開URL

従来の `/#/VRCBandDB?band=登録ID` は維持する。ハッシュの違いだけでは独立ページとしての検索登録が難しいため、ビルド時に同じ公開情報を読めるHTMLを追加する。

- `/VRCBandDB/`：バンド・アーティスト公開一覧。各紹介ページへの通常のリンクを持つ。
- `/VRCBandDB/bands/登録ID/`：公開情報の紹介ページ。名前、読み仮名、英語表記、紹介、活動形態、ジャンル、属性、募集、メンバー、公開リンク、最終更新を表示する。
- 紹介ページから既存の検索画面で対象バンドを開ける。自動転送・クローラー別の表示切替は行わない。利用者も同じ本文を読める。

一覧・紹介ページはJavaScriptなしで本文を読める。サイト本体のメニューにはDBへの項目を追加しない。DBトップから公開一覧へのリンクを設ける。検索に出る導線自体は今回のSEO対応として新設する。

## ビルドと安全性

`SI-HP/scripts/seo-pages.mjs` をViteプラグインとして実行する。通常の `npm run build` は既存prebuildで承認済み公開シートを同期した後、同じ `public/data/vrc-bands.json` から紹介HTMLを生成する。追加サービス・認証・通信・手作業は不要。GitHub Actionsのmainデプロイにも自動で含まれる。

本番生成はenvironment=productionの公開JSONのみを受け付ける。管理シート・ログイン情報・所有者・操作履歴は読み込まない。紹介本文・JSON-LDは公開フィールドだけを明示的に出力する。HTML、属性、JSON-LDの特殊文字をエスケープし、外部画像・リンクはhttp/httpsかつ認証情報なしのURLのみ使用する。

テストビルドでは架空データの確認用HTMLを同様に生成するが、全HTMLをnoindex,nofollowにし、robots.txtはDisallow:/、sitemap.xmlはURLなしとする。登録HTMLも環境を問わずnoindex,nofollowとする。robots.txtやnoindexはアクセス制御ではなく、秘密データを公開してよい根拠にはしない。

## メタ情報・構造化データ

元サイト名・説明・本番origin・既定画像は `src/config/seo.json` で管理する。DB名は既存の共通辞書brand.nameを参照し、別定義を増やさない。元サイトは日本語lang、description、canonical、OGP、Twitterカード、WebSite JSON-LDを持つ。紹介ページは個別title・description・canonical・OGP・Twitterカード、WebPageとMusicGroup（バンド/ユニット）またはPerson（弾き語り・歌・楽器ソロ）、Thing（形態未設定・不明）のJSON-LDを持つ。公開一覧はCollectionPageとItemListを使用する。構造化データは画面で読める事実に限定し、未確認の公認関係・本人認証・評価等は付与しない。

SPA側もルート遷移でdescription・canonical・OGPを更新し、バンド選択時のcanonicalは対応する通常URLの紹介ページとする。SSRされないハッシュURLを直接共有した場合、SNSクローラーのOGPはサイト共通の表示になることがある。個別OGPには通常URLの紹介ページを使う。イベント詳細は引き続きシートを直接読み込むため、今回個別の検索用HTMLやEvent JSON-LDは生成しない。元サイトの他のハッシュページも今回SSG化していない。

`/sitemap.xml` に元サイトルート、DB公開一覧、各バンド紹介、VPMページを記載する。バンドのlastmodは承認済みデータの更新日時を使用し、単なるビルド時刻は使わない。削除された掲載は次回ビルドでHTMLとサイトマップから除去される。検索エンジンの反映・キャッシュ削除は即時ではない。

## AI検索について

AI検索向けにも、読み取れる本文、明確な見出し、通常URL、出典リンク、更新日を用意する。特別なAI用文章の水増し、検索順位の保証、llms.txtの効果の保証は行わない。既存の公開情報を整理する対策であり、検索・AI回答への掲載や引用を保証しない。

## 公開後の確認

1. mainへ反映し、Pages公開後に `/VRCBandDB/`、紹介ページ、`/sitemap.xml`、`/robots.txt` を確認する。
2. 所有者のGoogle Search ConsoleとBing Webmaster Toolsでサイトマップを送信する。所有権確認が未設定なら各サービスで本人が設定する。認証用タグ・DNS変更は今回行わない。
3. Search ConsoleのURL検査、リッチリザルトテスト等で取得とcanonicalを確認する。MusicGroupは構造化データとして有効でも専用リッチリザルトを保証しない。
4. 反映まで日数がかかる場合がある。Search Consoleの取得状況を見て判断する。

参照：

- [GoogleのURL構造ガイド](https://developers.google.com/search/docs/crawling-indexing/url-structure)
- [GoogleのAI検索最適化ガイド](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- [Bing Webmaster Guidelines](https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a)

DBの対象説明は「VRChatやClusterなど、VRで活動するバンド・アーティスト」とし、VRChatだけに限定しない。検索条件の活動プラットフォームでVRChat・Cluster等を選べる現実装に合わせる。公開一覧本文・description・OGP・構造化データ・SPAの既定説明はseo.jsonのbandDescriptionから共通反映する。
バンド詳細の最終更新表示と同じ行の右側に、コピーSVG付きの小さな「共有」ボタンを置く。独立した行は設けない。アクセシブル名とツールチップは「共有リンクをコピー」とする。コピー対象は共有専用URL /VRCBandDB/share/登録ID/ とし、URL生成をsrc/band-public-url.mjsで静的ページ生成・SPAのcanonical・共有ボタン間で共通化する。ローカルテストは現在のホスト、本番はseo.jsonのoriginを使用する。コピー失敗時は手動コピー可能な読取専用入力欄を表示する。共有専用HTMLは静的OGP（アー写を優先）を返し、ブラウザーではJavaScriptのlocation.replaceで /#/VRCBandDB?band=登録ID に自動遷移する。JavaScript無効時はバンド画面へのリンクを表示する。共有ページはnoindexでサイトマップに含めず、検索用紹介ページは従来どおり維持する。SNS側の既存キャッシュや画像配信元のアクセス制限によって画像の反映が遅延・失敗する場合がある。

共有ボタンはメニューを開く方式とする。最終更新行の右側の位置・高さを維持し、共有SVG＋「共有」から「X（Twitter）」「URLをコピー」を表示する。枠外クリック・Escape・フォーカス離脱で閉じ、バンド変更時も閉じる。Xは投稿画面を開くだけで自動投稿しない。投稿本文はバンド名、改行、#VRC_BAND_DBとし、共有専用URLも付ける。URL生成はband-public-url.mjsのbandXShareUrlへ集約する。


## 構造化データの見直し（2026-12-07）

生成処理は `src/structured-data.mjs` に集約し、静的HTMLの生成（scripts/seo-pages.mjs）とSPAのhead更新（src/seo.ts）で共用する。HTMLへの埋め込みとDOM更新は共通シリアライザーを使い、入力値によるscript終端の混入を防ぐ。今回、スタッシュされた自動トップ表示の変更は戻さない。

| ページ | 型と役割 |
| --- | --- |
| ドメイン直下 | WebSite。Serie Industry全体の名前・URL・説明。IDは `https://serieindustry.com/#website` |
| DB公開一覧 | CollectionPageとItemList。掲載数・並び・名前・リンクは本文と一致させ、各アーティストのIDへ接続する |
| バンド紹介 | WebPageを主ページ、MusicGroup／Person／Thingを紹介対象として別IDで表現し、mainEntity／mainEntityOfPageで関連付ける |
| 静的公開一覧・紹介のパンくず | BreadcrumbList。各ListItemに1始まりのposition・name・item URLを設定し、同じ経路を本文に表示する |
| 通常SPA | 現在の表示内容に合わせて1つのJSON-LDを更新。表示していない全件一覧やパンくずは宣言しない |

- 未設定の活動形態をPersonと推測しない。バンド／ユニットだけをMusicGroup、既知の個人形態だけをPersonとする。
- sameAsはX・YouTubeチャンネル・Bluesky等のプロフィールや、公式サイトと明示されたURLへ限定する。YouTube動画、SNS投稿、招待URL、一般の外部リンクを同一人物・同一バンドの参照として扱わない。リンク先の所有者確認済みとは表明しない。
- 画像の構造化データは本文に表示するアー写だけにする。本文に表示していないロゴ／アイコンは含めない。OGP画像の補完規則とは分離する。
- バンドのdescriptionは公開コメント、alternateNameは本文に表示するよみがな・英語名を使用。MusicGroupのgenre、ページのkeywordsは表示中のジャンルに限定する。
- 日付は承認済み内容のupdatedAtからdateModifiedを出し、取得・ビルド時刻を登録日や更新日として捏造しない。
- /VRCBandDB/をドメインとは別のWebSite名として設定しない。Googleのサイト名はドメイン／サブドメイン単位で、サブディレクトリ単位の名前はサポート対象外。
- ProfilePage・Event・評価・本人認証・運営とアーティストの所属関係など、要件や事実を確認できない型・項目は追加しない。
- CollectionPage／ItemList／MusicGroupが有効なSchema.orgであることと、Googleの専用リッチリザルト対象であることは別。順位・検索結果表示やAI回答への採用は保証しない。

### 参照した公式資料

- [Google：構造化データの一般的なガイドライン](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)
- [Google：パンくずリスト](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb)
- [Google：サイト名](https://developers.google.com/search/docs/appearance/site-names)
- [Schema.org：MusicGroup](https://schema.org/MusicGroup)
- [Schema.org：sameAs](https://schema.org/sameAs)
- [Schema.org：WebPage](https://schema.org/WebPage)

### 検証

ローカルでは、JSONの解析、ページとアーティストの参照関係、パンくずの必須項目と本文表示、未設定形態・無効URL・非公開情報の除外、script終端エスケープをテストする。公開反映後はGoogleリッチリザルトテストでパンくず、Schema Markup Validatorで一般のSchema.orgを確認し、Search ConsoleのURL検査でレンダリング後のHTMLと再クロール結果を確認する。サイト名はGoogleリッチリザルトテストの対象外なので、WebSiteのJSON-LDとルートURLを別途確認する。

## サイト共通のリンクカード画像

トップとDB公開一覧は、共通画像 SI-HP/public/social-card.png をOGPとXのカードに使用する。差し替えるときは同名のPNGで上書きする。ファイル名を変更する場合は SI-HP/src/config/seo.json の siteImage を更新する。個別バンドの共有カードは従来の画像選択を使う。
