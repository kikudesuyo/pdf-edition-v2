import type { PdfErrorCode } from "./core";

export function errorMessage(code: PdfErrorCode | "unknown", fileName = "") {
  const target = fileName ? `「${fileName}」` : "このファイル";
  switch (code) {
    case "not-pdf":
      return `${target}は PDF ではありません`;
    case "encrypted":
      return `${target}はパスワードや権限制限で暗号化されているため処理できません。保護を解除してから追加してください`;
    case "broken":
      return `${target}は壊れているか、対応していない形式のため処理できません`;
    case "too-few":
      return "結合するには PDF を 2 つ以上追加してください";
    default:
      return "処理に失敗しました。ファイルが大きすぎるとメモリが不足することがあります";
  }
}
