# pdf-edition-v2

PDF ファイルの結合と分割を行うアプリケーション（https://pdf-edition.kikudesuyo.dev）

PDF はすべてブラウザ内（Web Worker）で処理し、ファイルをどこにも送信しません。サーバー側の API はありません。

## 使用技術

[![My Skills](https://skillicons.dev/icons?i=svelte,typescript,tailwindcss,cloudflare)](https://skillicons.dev)

SvelteKit（`adapter-static`）+ TypeScript + Tailwind CSS 4。PDF の処理は [@cantoo/pdf-lib](https://github.com/cantoo-scribe/pdf-lib)、zip の作成は [fflate](https://github.com/101arrowz/fflate) です（どちらも MIT）。

## 開発

Node.js 24 を使います。

```bash
cd web
npm ci
npm run dev        # http://localhost:5173
npm test
npm run lint
npm run check
npm run build      # build/ に静的ファイルを出力
npm run preview    # build 後に、本番と同じヘッダーで確認（wrangler dev）
```

## 制限

- 暗号化された PDF（閲覧パスワードや権限制限）と、壊れた PDF は処理しません
- 結合・分割では、ページ内リンクは飛び先が外れます。しおり、入力フォームの入力機能、文書のプロパティは引き継がれないことがあります。電子署名は無効になります
- 処理できるサイズは端末のメモリ次第です

## セキュリティヘッダー

`web/static/_headers` で設定しています。SvelteKit のページ読み上げ要素のインラインスタイルはハッシュで許可しています。起動用インラインスクリプトのハッシュは、ビルド時に `web/scripts/csp-headers.js` が `script-src` に追加します。

## デプロイ

`main` への push で Cloudflare Workers Builds（ルートディレクトリは `web`）がビルドとデプロイをします。設定は `web/wrangler.jsonc` です。
