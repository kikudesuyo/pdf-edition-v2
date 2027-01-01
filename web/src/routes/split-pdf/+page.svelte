<script lang="ts">
  import DropZone from "#lib/components/DropZone.svelte";
  import ErrorList from "#lib/components/ErrorList.svelte";
  import PageHeading from "#lib/components/PageHeading.svelte";
  import { download } from "#lib/download.js";
  import { formatSize } from "#lib/format.js";
  import { countPages, splitPdf } from "#lib/pdf/client.js";

  let selected = $state.raw<{ file: File; pages: number } | null>(null);
  let errors = $state<string[]>([]);
  let busy = $state<"" | "reading" | "splitting">("");
  let done = $state("");

  async function add(files: File[]) {
    done = "";
    if (files.length > 1) {
      errors = ["分割できるのは一度に 1 ファイルです"];
      return;
    }
    busy = "reading";
    errors = [];
    selected = null;
    try {
      selected = { file: files[0], pages: await countPages(files[0]) };
    } catch (error) {
      errors = [(error as Error).message];
    }
    busy = "";
  }

  async function split() {
    if (!selected) return;
    busy = "splitting";
    errors = [];
    done = "";
    try {
      const bytes = await splitPdf(selected.file);
      download(bytes, "split_pdfs.zip", "application/zip");
      done = "split_pdfs.zip を保存しました";
    } catch (error) {
      errors = [(error as Error).message];
    }
    busy = "";
  }
</script>

<PageHeading
  title="PDF 分割"
  description="1 ページずつの PDF に分けて zip で保存します"
/>

<div
  class="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-8"
>
  <div class="space-y-4">
    <DropZone disabled={busy !== ""} onfiles={add} />
    <ErrorList {errors} />
  </div>

  <section class="panel space-y-4 p-5 lg:sticky lg:top-6">
    <h2 class="font-semibold">選択中のファイル</h2>
    {#if selected}
      <div
        class="flex items-center gap-3 rounded-lg border border-line bg-white px-3 py-2"
      >
        <span class="min-w-0 flex-1">
          <span class="block truncate text-sm font-medium">
            {selected.file.name}
          </span>
          <span class="block text-xs text-muted">
            {selected.pages} ページ・{formatSize(selected.file.size)}
          </span>
        </span>
        <button
          type="button"
          class="btn-quiet"
          disabled={busy !== ""}
          onclick={() => {
            selected = null;
            errors = [];
            done = "";
          }}
        >
          削除
        </button>
      </div>
    {:else}
      <p class="py-6 text-center text-sm text-muted">
        {busy === "reading" ? "読み込み中" : "まだファイルがありません"}
      </p>
    {/if}
    <button
      type="button"
      class="btn-primary w-full"
      disabled={!selected || busy !== ""}
      onclick={split}
    >
      {busy === "splitting" ? "分割中" : "分割して保存"}
    </button>
    <p class="text-xs text-muted" aria-live="polite">
      {done || "zip の中身は page_1.pdf、page_2.pdf のようにページ順に並びます"}
    </p>
  </section>
</div>
