/** 出力ファイル名を整える。拡張子がなければ .pdf を付ける */
export function toPdfFileName(input: string, fallback = "merged"): string {
  const name = input
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f/\\:*?"<>|]/g, "")
    .trim()
    .replace(/\.pdf$/i, "")
    .replace(/^\.+/, "")
    .trim();
  return `${name || fallback}.pdf`;
}
