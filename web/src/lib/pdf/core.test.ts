import { PDFArray, PDFDocument, PDFName, PDFString } from "@cantoo/pdf-lib";
import { unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { PdfError, countPages, mergePdfs, splitPdf } from "./core";
import { toPdfFileName } from "./filename";

// ページの幅で順番を見分ける
async function pdf(widths: number[], name = "a.pdf", objectStreams = true) {
  const doc = await PDFDocument.create();
  for (const width of widths) {
    doc.addPage([width, 300]).drawText(`width ${width}`);
  }
  return {
    name,
    bytes: await doc.save({ useObjectStreams: objectStreams }),
  };
}

const widths = async (bytes: Uint8Array) =>
  (await PDFDocument.load(bytes)).getPages().map((page) => page.getWidth());

const failsWith = (code: string, fileName = "bad.pdf") =>
  expect.objectContaining({ code, fileName });

const text = (value: string) => ({
  name: "bad.pdf",
  bytes: new TextEncoder().encode(value),
});

describe("mergePdfs", () => {
  it("指定した順にすべてのページを結合する", async () => {
    const merged = await mergePdfs([await pdf([200, 201]), await pdf([300])]);
    expect(await widths(merged)).toEqual([200, 201, 300]);
  });

  it("1 ファイルだけでは結合しない", async () => {
    await expect(mergePdfs([await pdf([200])])).rejects.toEqual(
      failsWith("too-few", "")
    );
  });

  it("壊れたファイルが混ざると名前を示して失敗する", async () => {
    await expect(
      mergePdfs([await pdf([200]), text("%PDF-1.7\nhello\n%%EOF")])
    ).rejects.toEqual(failsWith("broken"));
  });
});

describe("splitPdf", () => {
  it("1 ページずつの PDF を順番どおり zip にする", async () => {
    const entries = unzipSync(await splitPdf(await pdf([200, 201, 202])));
    expect(Object.keys(entries)).toEqual([
      "page_1.pdf",
      "page_2.pdf",
      "page_3.pdf",
    ]);
    expect(await widths(entries["page_2.pdf"])).toEqual([201]);
  });

  it("ページ内リンクの飛び先ページを出力に含めない", async () => {
    const doc = await PDFDocument.create();
    const first = doc.addPage([200, 300]);
    const second = doc.addPage([201, 300]);
    second.drawText("secret ".repeat(20));
    const link = doc.context.register(
      doc.context.obj({
        Type: "Annot",
        Subtype: "Link",
        Rect: [0, 0, 10, 10],
        P: first.ref,
        Dest: [second.ref, "Fit"],
        Contents: PDFString.of("link"),
      })
    );
    first.node.set(PDFName.of("Annots"), doc.context.obj([link]));
    const entries = unzipSync(
      await splitPdf({ name: "a.pdf", bytes: await doc.save() })
    );

    const output = await PDFDocument.load(entries["page_1.pdf"]);
    const pageObjects = output.context
      .enumerateIndirectObjects()
      .filter(([, object]) => /\/Type \/Page\b/.test(object.toString()));
    expect(pageObjects).toHaveLength(1);
    const annots = output.getPage(0).node.Annots() as PDFArray;
    expect(annots.size()).toBe(1);
  });
});

describe("不正な入力", () => {
  it("PDF でないファイル", async () => {
    await expect(countPages(text("not a pdf"))).rejects.toEqual(
      failsWith("not-pdf")
    );
  });

  it.each([true, false])(
    "途中で切れたファイル (object streams: %s)",
    async (objectStreams) => {
      const { bytes } = await pdf([200, 201, 202], "bad.pdf", objectStreams);
      for (const ratio of [0.5, 0.9]) {
        const truncated = bytes.slice(0, Math.floor(bytes.length * ratio));
        await expect(
          countPages({ name: "bad.pdf", bytes: truncated })
        ).rejects.toBeInstanceOf(PdfError);
      }
    }
  );

  it.each([
    ["開くのにパスワードが必要", "user"],
    ["権限制限のみ", ""],
  ])("暗号化された PDF: %s", async (_label, userPassword) => {
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.encrypt({ userPassword, ownerPassword: "owner" });
    const input = { name: "bad.pdf", bytes: await doc.save() };
    await expect(countPages(input)).rejects.toEqual(failsWith("encrypted"));
    await expect(splitPdf(input)).rejects.toEqual(failsWith("encrypted"));
  });
});

describe("toPdfFileName", () => {
  it.each([
    ["", "merged.pdf"],
    ["report", "report.pdf"],
    ["report.PDF", "report.pdf"],
    ["../a/b:c", "abc.pdf"],
    ["  .pdf ", "merged.pdf"],
    ["年次報告", "年次報告.pdf"],
  ])("%j → %s", (input, expected) => {
    expect(toPdfFileName(input)).toBe(expected);
  });
});
