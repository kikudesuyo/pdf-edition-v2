<script lang="ts">
  import DropZone from "#lib/components/DropZone.svelte";
  import ErrorList from "#lib/components/ErrorList.svelte";
  import PageHeading from "#lib/components/PageHeading.svelte";
  import { download } from "#lib/download.js";
  import { formatSize } from "#lib/format.js";
  import { countPages, mergePdfs } from "#lib/pdf/client.js";
  import { toPdfFileName } from "#lib/pdf/filename.js";

  type Item = { id: number; file: File; pages: number };

  let items = $state.raw<Item[]>([]);
  let errors = $state<string[]>([]);
  let fileName = $state("");
  let busy = $state<"" | "reading" | "merging">("");
  let done = $state("");
  let draggedId = $state<number | null>(null);
  let nextId = 0;

  const totalPages = $derived(items.reduce((sum, item) => sum + item.pages, 0));

  async function add(files: File[]) {
    busy = "reading";
    errors = [];
    done = "";
    for (const file of files) {
      try {
        const pages = await countPages(file);
        items = [...items, { id: nextId++, file, pages }];
      } catch (error) {
        errors.push((error as Error).message);
      }
    }
    busy = "";
  }

  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= items.length) return;
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    items = next;
    done = "";
  }

  function remove(id: number) {
    items = items.filter((item) => item.id !== id);
    errors = [];
    done = "";
  }

  function dragOver(event: DragEvent, index: number) {
    if (draggedId === null) return;
    event.preventDefault();
    move(
      items.findIndex((item) => item.id === draggedId),
      index
    );
  }

  async function merge() {
    busy = "merging";
    errors = [];
    done = "";
    try {
      const output = toPdfFileName(fileName);
      const bytes = await mergePdfs(items.map((item) => item.file));
      download(bytes, output, "application/pdf");
      done = `${output} を保存しました`;
    } catch (error) {
      errors = [(error as Error).message];
    }
    busy = "";
  }
</script>

<PageHeading
  title="PDF 結合"
  description="一覧の上から順番に 1 つの PDF にまとめます"
/>

<div
  class="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8"
>
  <div class="space-y-4 lg:sticky lg:top-6">
    <DropZone multiple disabled={busy !== ""} onfiles={add} />
    <ErrorList {errors} />

    <form
      class="panel space-y-4 p-5"
      onsubmit={(event) => {
        event.preventDefault();
        if (items.length >= 2 && !busy) merge();
      }}
    >
      <label class="block text-sm font-semibold">
        出力ファイル名
        <input
          type="text"
          bind:value={fileName}
          placeholder="merged.pdf"
          maxlength="100"
          class="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 font-normal"
        />
      </label>
      <button
        type="submit"
        class="btn-primary w-full"
        disabled={items.length < 2 || busy !== ""}
      >
        {busy === "merging" ? "結合中" : "結合して保存"}
      </button>
      <p class="text-xs text-muted" aria-live="polite">
        {#if done}
          {done}
        {:else if items.length < 2}
          PDF を 2 つ以上追加してください
        {:else}
          しおりや入力フォームは引き継がれないことがあります
        {/if}
      </p>
    </form>
  </div>

  <section class="panel p-5">
    <div class="mb-4 flex items-center justify-between gap-4">
      <h2 class="font-semibold">
        ファイル一覧
        <span class="ml-2 text-sm font-normal text-muted">
          {items.length} 件・{totalPages} ページ
        </span>
      </h2>
      <button
        type="button"
        class="btn-quiet"
        disabled={!items.length || busy !== ""}
        onclick={() => {
          items = [];
          errors = [];
          done = "";
        }}
      >
        すべて削除
      </button>
    </div>

    {#if items.length}
      <p class="mb-3 text-xs text-muted">
        ドラッグか矢印ボタンで順番を変更できます
      </p>
      <ol class="space-y-2">
        {#each items as item, index (item.id)}
          <li
            class={[
              "flex cursor-grab flex-wrap items-center gap-3 rounded-lg border border-line bg-white px-3 py-2",
              draggedId === item.id && "border-accent bg-accent-soft",
            ]}
            draggable={busy === ""}
            ondragstart={(event) => {
              draggedId = item.id;
              event.dataTransfer?.setData("text/plain", item.file.name);
            }}
            ondragover={(event) => dragOver(event, index)}
            ondrop={(event) => draggedId !== null && event.preventDefault()}
            ondragend={() => (draggedId = null)}
          >
            <span class="w-6 text-right text-sm text-muted tabular-nums">
              {index + 1}
            </span>
            <span class="min-w-0 flex-1 basis-40">
              <span class="block truncate text-sm font-medium">
                {item.file.name}
              </span>
              <span class="block text-xs text-muted">
                {item.pages} ページ・{formatSize(item.file.size)}
              </span>
            </span>
            <span class="ml-auto flex gap-1">
              <button
                type="button"
                class="btn-quiet"
                aria-label={`${item.file.name} を上へ`}
                disabled={index === 0 || busy !== ""}
                onclick={() => move(index, index - 1)}
              >
                ↑
              </button>
              <button
                type="button"
                class="btn-quiet"
                aria-label={`${item.file.name} を下へ`}
                disabled={index === items.length - 1 || busy !== ""}
                onclick={() => move(index, index + 1)}
              >
                ↓
              </button>
              <button
                type="button"
                class="btn-quiet"
                aria-label={`${item.file.name} を削除`}
                disabled={busy !== ""}
                onclick={() => remove(item.id)}
              >
                削除
              </button>
            </span>
          </li>
        {/each}
      </ol>
    {:else}
      <p class="py-16 text-center text-sm text-muted">
        {busy === "reading" ? "読み込み中" : "まだファイルがありません"}
      </p>
    {/if}
  </section>
</div>
