import { errorMessage } from "./messages";
import type { Request, Response } from "./protocol";
import PdfWorker from "./worker?worker";

type Pending = {
  resolve: (result: number | Uint8Array) => void;
  reject: (error: Error) => void;
};

let worker: Worker | undefined;
let nextId = 0;
const pending = new Map<number, Pending>();

function getWorker(): Worker {
  if (worker) return worker;
  worker = new PdfWorker();
  worker.onmessage = ({ data }: MessageEvent<Response>) => {
    const request = pending.get(data.id);
    pending.delete(data.id);
    if (data.ok) request?.resolve(data.result);
    else request?.reject(new Error(errorMessage(data.code, data.fileName)));
  };
  // メモリ不足などで Worker ごと落ちた場合は作り直す
  worker.onerror = () => {
    for (const request of pending.values()) {
      request.reject(new Error(errorMessage("unknown")));
    }
    pending.clear();
    worker?.terminate();
    worker = undefined;
  };
  return worker;
}

function call<T extends number | Uint8Array>(request: Request): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve: resolve as Pending["resolve"], reject });
    getWorker().postMessage({ ...request, id });
  });
}

export const countPages = (file: File) => call<number>({ type: "count", file });
export const mergePdfs = (files: File[]) =>
  call<Uint8Array>({ type: "merge", files });
export const splitPdf = (file: File) =>
  call<Uint8Array>({ type: "split", file });
