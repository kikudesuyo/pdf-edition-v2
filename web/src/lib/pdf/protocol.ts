import type { PdfErrorCode } from "./core";

export type Request =
  | { type: "count"; file: File }
  | { type: "merge"; files: File[] }
  | { type: "split"; file: File };

export type Response =
  | { id: number; ok: true; result: number | Uint8Array }
  | {
      id: number;
      ok: false;
      code: PdfErrorCode | "unknown";
      fileName: string;
    };
