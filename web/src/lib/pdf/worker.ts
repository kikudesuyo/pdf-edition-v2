import {
  PdfError,
  countPages,
  mergePdfs,
  splitPdf,
  type PdfInput,
} from "./core";
import type { Request, Response } from "./protocol";

const read = async (file: File): Promise<PdfInput> => ({
  name: file.name,
  bytes: new Uint8Array(await file.arrayBuffer()),
});

async function run(request: Request): Promise<number | Uint8Array> {
  switch (request.type) {
    case "count":
      return countPages(await read(request.file));
    case "merge": {
      const inputs: PdfInput[] = [];
      for (const file of request.files) inputs.push(await read(file));
      return mergePdfs(inputs);
    }
    case "split":
      return splitPdf(await read(request.file));
  }
}

self.onmessage = async ({ data }: MessageEvent<Request & { id: number }>) => {
  let response: Response;
  try {
    response = { id: data.id, ok: true, result: await run(data) };
  } catch (error) {
    response =
      error instanceof PdfError
        ? {
            id: data.id,
            ok: false,
            code: error.code,
            fileName: error.fileName,
          }
        : { id: data.id, ok: false, code: "unknown", fileName: "" };
  }
  self.postMessage(response);
};
