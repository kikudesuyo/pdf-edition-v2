# pdf-edition-v2

PDF ファイルの結合と分割を行うアプリケーション

## 使用技術

Web frontend: [![My Skills](https://skillicons.dev/icons?i=react,typescript,nextjs,tailwindcss,vercel)](https://skillicons.dev)

Api backend: [![My Skills](https://skillicons.dev/icons?i=go,gcp)](https://skillicons.dev)



## 開発

```bash
# API (http://localhost:8080)
cd api && go run ./cmd

# Web (http://localhost:3000)
cd frontend && npm ci && NEXT_PUBLIC_API_BASE_URL=http://localhost:8080 npm run dev
```

API の仕様は `http://localhost:8080/docs`（定義は `api/router/openapi.yaml`）。

PDF の処理には [pdfcpu](https://github.com/pdfcpu/pdfcpu)（Apache-2.0）を使っています。ライセンスキーは不要です。
