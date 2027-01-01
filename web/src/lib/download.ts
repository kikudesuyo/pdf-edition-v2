export function download(bytes: Uint8Array, fileName: string, type: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // クリック直後に解放すると保存に失敗するブラウザがある
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
