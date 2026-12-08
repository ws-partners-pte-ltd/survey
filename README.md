# WSP Radar Survey Site

`survey.ws-partners.com.sg`（GitHub Pages, 組織 `ws-partners-pte-ltd` / リポジトリ `survey`）。

サーベイは**完全な静的サイト**です。React/ReactDOM はバージョン固定でローカル同梱し、JSXは事前コンパイル済み（`app.js`）。ブラウザは外部CDNのBabelを読み込みません（CDN更新で画面が真っ白になる事故の防止）。

## ディレクトリ構成

```
survey/                              ← survey.ws-partners.com.sg
├── CNAME                            survey.ws-partners.com.sg（GitHub Pagesカスタムドメイン）
├── .nojekyll                        Jekyll無効化（静的ファイルをそのまま配信）
├── assets/                          共通ライブラリ（CDN非依存）
│   ├── react.production.min.js          React 18.3.1（固定）
│   └── react-dom.production.min.js       ReactDOM 18.3.1（固定）
├── favicon.png / apple-touch-icon.png
│
├── organization/                    ★組織最適化サーベイ（組織）
│   └── <code>/<year>/  index.html, app.js, config.js
│       （indonesia/sample/2026/ は旧構成のサンプル）
│
├── individual/                      ★強み解放サーベイ（個人）
│   └── <code>/<year>/  index.html, app.js, config.js
│       （indonesia/sample/2026/ は旧構成のサンプル）
│
└── tools/                           運用ツール（サイト表示には不要）
    ├── new-engagement.js            新規案件フォルダ生成
    ├── build.js                     JSX事前コンパイル
    ├── package.json
    └── templates/
        ├── organization/  index.html, app.js, app.src.jsx, config.js  （共通エンジン）
        └── individual/    index.html, app.js, app.src.jsx, config.js
```

階層は **サービス（organization / individual）→ code → 年度**。code は推測できない12文字の乱数です。
URL例: `https://survey.ws-partners.com.sg/organization/k7m2x9pq4rtn/2026/`
（`indonesia/sample*/` は以前の構成で作ったサンプルで、そのまま残しています）

## 新しい案件を追加する

```bash
node tools/new-engagement.js --service organization --company-name "PT ACME Indonesia"
```

`<service>/<code>/<year>/` を生成し、`config.js` の `PROJECT_ID` を自動設定します。
対応サービス: `organization`（組織最適化）/ `individual`（強み解放）。

- **社名はリポジトリに一切書かれません。** `--company-name` は、実行後に表示される「対応表に控える1行」にだけ使います。
  その1行を社内の対応表（Drive の `サーベイURL・DB対応一覧.md`）に貼ってください。
- `config.js` の `COMPANY` は空になります。会社名は回答者が画面で入力します。
- 2年目以降は `--code <既存code> --year 2027` で、同じ code・同じ `PROJECT_ID` のまま年度フォルダを増やします。

> `PROJECT_ID` は**年度も社名も含めません**（`ORG_<CODE>` / `IND_<CODE>`）。同じ案件の回答を
> 年度をまたいで同じスプレッドシートに蓄積し、経年比較できるようにするためです。

公開（デプロイ）はGit。コミットメッセージにも社名を書きません:
```bash
git add -A && git commit -m "add organization/k7m2x9pq4rtn/2026" && git push
```

## エンジン（画面の挙動）を変えたとき＝再ビルド

`tools/templates/<service>/app.src.jsx` を編集したら、デプロイ前に再ビルドが必要です（`config.js` だけの変更や新規案件追加では不要）。

```bash
cd tools
npm install        # 初回のみ（@babel/core, @babel/preset-react）
node build.js      # テンプレ＋全案件フォルダの app.js を最新エンジンに同期
```

`build.js` は `app.src.jsx` を `React.createElement` 形式（`import` 無し）にコンパイルし、
各サービス配下の全案件フォルダの `app.js` も同じ内容に上書き同期します。

## 厳守ルール（重要）

- **ブラウザ内Babel（`@babel/standalone` のCDN読み込み・`type="text/babel"`）は使わない。** 必ず事前コンパイル。
- **React/ReactDOM は `assets/` のローカル同梱を使う**（外部CDNを実行時に読み込まない）。
- **Tailwind も事前ビルド**（`assets/tailwind-<service>.css`）。`cdn.tailwindcss.com` を読み込まない。クラスや配色を変えたら `node tools/build.js`。配色は `tools/tailwind.<service>.config.js`、独自CSSは `tools/styles/<service>.css`。
- **`index.html` に CSP を入れている**（スクリプトは自サイトのみ、送信先は script.google.com のみ）。インラインの `<script>`・`<style>`・`onclick=` などは CSP で止まるので書かない。`index.html` はテンプレートを直し、`build.js` で全案件へ同期する。
- **案件フォルダ・URL・config.js に社名や国名を入れない**（このリポジトリは公開）。`tools/new-engagement.js` が推測できない code を発行し、`<service>/<code>/<year>/` に作る。社名と code の対応は社内の対応表にだけ控える。コミットメッセージにも社名を書かない。
- **回答URLは招待トークン付きで案内する（組織最適化・強み解放とも）**（`.../2026/#k=<トークン>`。`#` 以降は配信元のサーバーに送られない）。トークンは受付側（GAS: WSP_Radar_Database）の `PROJECTS` に登録したものと一致しないと記録されない。トークンをこのリポジトリに書かない。
- 公開ソースに社内向けの言葉（設問IDやコメントを含む）を書かない。
- 詳細な背景は survey-generator スキルの `references/web-survey-deploy-guardrail.md` を参照。
