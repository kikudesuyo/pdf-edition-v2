// SvelteKit の起動用インラインスクリプトは中身がビルドごとに変わるので、
// ビルド後にハッシュを計算して _headers の script-src に足す
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const hashes = new Set();
for (const file of readdirSync("build", { recursive: true })) {
  if (!file.endsWith(".html")) continue;
  const html = readFileSync(`build/${file}`, "utf8");
  for (const [, body] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    hashes.add(
      `'sha256-${createHash("sha256").update(body).digest("base64")}'`
    );
  }
}

const headers = readFileSync("build/_headers", "utf8");
if (!headers.includes("script-src 'self';")) {
  throw new Error("_headers に script-src 'self'; がありません");
}
const result = headers.replace(
  "script-src 'self';",
  `script-src 'self' ${[...hashes].join(" ")};`
);
// Cloudflare は 1 行 2,000 文字まで
if (result.split("\n").some((line) => line.length > 2000)) {
  throw new Error("_headers の行が 2,000 文字を超えています");
}
writeFileSync("build/_headers", result);
