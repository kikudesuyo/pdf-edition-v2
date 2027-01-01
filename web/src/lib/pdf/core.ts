// PDF の結合・分割。DOM に依存しないので Web Worker とテストの両方から使う
import {
  EncryptedPDFError,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNull,
  PDFRef,
  PDFStream,
  type PDFObject,
} from "@cantoo/pdf-lib";
import { zipSync, type Zippable } from "fflate";

export type PdfErrorCode = "not-pdf" | "encrypted" | "broken" | "too-few";

export class PdfError extends Error {
  constructor(
    readonly code: PdfErrorCode,
    readonly fileName = ""
  ) {
    super(code);
    this.name = "PdfError";
  }
}

export type PdfInput = { name: string; bytes: Uint8Array };

const latin1 = new TextDecoder("latin1");

async function load({ name, bytes }: PdfInput): Promise<PDFDocument> {
  if (!latin1.decode(bytes.subarray(0, 1024)).includes("%PDF-")) {
    throw new PdfError("not-pdf", name);
  }
  // 末尾が欠けたファイルは、読めても一部が抜けた出力になりうるので拒否する
  if (!latin1.decode(bytes.subarray(-65536)).includes("%%EOF")) {
    throw new PdfError("broken", name);
  }
  try {
    const doc = await PDFDocument.load(bytes, {
      throwOnInvalidObject: true,
      updateMetadata: false,
    });
    if (doc.getPageCount() === 0) throw new PdfError("broken", name);
    return doc;
  } catch (error) {
    if (error instanceof PdfError) throw error;
    // 暗号化されたオブジェクトは解析エラーになることもあるので、読み直して確かめる
    if (error instanceof EncryptedPDFError || (await isEncrypted(bytes))) {
      throw new PdfError("encrypted", name);
    }
    throw new PdfError("broken", name);
  }
}

async function isEncrypted(bytes: Uint8Array): Promise<boolean> {
  try {
    const doc = await PDFDocument.load(bytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });
    return doc.isEncrypted;
  } catch {
    return false;
  }
}

/**
 * ページ以外のオブジェクトからページへの参照を外す。
 * 残すと、リンクの飛び先などをたどって別のページの内容まで出力にコピーされる
 */
function detachPageReferences(doc: PDFDocument): void {
  const pageRefs = new Set<PDFObject>(doc.getPages().map((page) => page.ref));
  const isTreeNode = (dict: PDFDict) => {
    const type = dict.get(PDFName.of("Type"));
    return type === PDFName.of("Pages") || type === PDFName.of("Catalog");
  };
  const visit = (object: PDFObject) => {
    if (object instanceof PDFStream) {
      visit(object.dict);
    } else if (object instanceof PDFArray) {
      for (let i = 0; i < object.size(); i++) {
        const value = object.get(i);
        if (value instanceof PDFRef) {
          if (pageRefs.has(value)) object.set(i, PDFNull);
        } else visit(value);
      }
    } else if (object instanceof PDFDict && !isTreeNode(object)) {
      for (const [key, value] of object.entries()) {
        if (value instanceof PDFRef) {
          if (pageRefs.has(value)) object.set(key, PDFNull);
        } else visit(value);
      }
    }
  };
  for (const [, object] of doc.context.enumerateIndirectObjects()) {
    visit(object);
  }
}

async function copyInto(
  target: PDFDocument,
  source: PDFDocument,
  indices: number[]
) {
  const pages = await target.copyPages(source, indices);
  for (const page of pages) target.addPage(page);
}

export async function countPages(input: PdfInput): Promise<number> {
  return (await load(input)).getPageCount();
}

export async function mergePdfs(inputs: PdfInput[]): Promise<Uint8Array> {
  if (inputs.length < 2) throw new PdfError("too-few");
  const merged = await PDFDocument.create();
  for (const input of inputs) {
    const source = await load(input);
    detachPageReferences(source);
    try {
      await copyInto(merged, source, source.getPageIndices());
    } catch {
      throw new PdfError("broken", input.name);
    }
  }
  return merged.save();
}

/** 1 ページずつに分割して zip にまとめる */
export async function splitPdf(input: PdfInput): Promise<Uint8Array> {
  const source = await load(input);
  detachPageReferences(source);
  const entries: Zippable = {};
  try {
    for (const index of source.getPageIndices()) {
      const single = await PDFDocument.create();
      await copyInto(single, source, [index]);
      entries[`page_${index + 1}.pdf`] = await single.save();
    }
  } catch {
    throw new PdfError("broken", input.name);
  }
  return zipSync(entries);
}
