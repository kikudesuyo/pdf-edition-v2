<script lang="ts">
  type Props = {
    multiple?: boolean;
    disabled?: boolean;
    onfiles: (files: File[]) => void;
  };

  let { multiple = false, disabled = false, onfiles }: Props = $props();
  let dragging = $state(false);
  let input: HTMLInputElement;

  // 並べ替えのドラッグには反応せず、ファイルのドラッグだけを扱う
  const hasFiles = (event: DragEvent) =>
    event.dataTransfer?.types.includes("Files") ?? false;

  function ondrop(event: DragEvent) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragging = false;
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (!disabled && files.length) onfiles(files);
  }

  function onchange() {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length) onfiles(files);
  }
</script>

<!-- 枠の外に落としたときに、ブラウザがファイルを開かないようにする -->
<svelte:window
  ondragover={(event) => hasFiles(event) && event.preventDefault()}
  ondrop={(event) => hasFiles(event) && event.preventDefault()}
/>

<button
  type="button"
  class={[
    "flex min-h-56 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 text-center lg:min-h-72",
    dragging
      ? "border-accent bg-accent-soft"
      : "border-line bg-surface hover:border-accent",
    "disabled:cursor-not-allowed disabled:opacity-50",
  ]}
  {disabled}
  onclick={() => input.click()}
  ondragover={(event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragging = true;
  }}
  ondragleave={() => (dragging = false)}
  {ondrop}
>
  <svg
    class="pointer-events-none size-10 text-accent"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M14 3H6v18h12V7l-4-4Z M14 3v4h4 M12 17v-6 M9 14l3-3 3 3" />
  </svg>
  <span class="pointer-events-none text-lg font-semibold">
    PDF をここにドロップ
  </span>
  <span class="pointer-events-none text-sm text-muted">
    またはクリックしてファイルを選択
  </span>
</button>

<input
  bind:this={input}
  type="file"
  accept="application/pdf,.pdf"
  class="hidden"
  {multiple}
  {onchange}
/>
