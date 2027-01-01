<script lang="ts">
  import { resolve } from "$app/paths";
</script>

<svelte:head>
  <title>PDF Tools</title>
</svelte:head>

<h1 class="text-2xl font-bold">PDF の結合と分割</h1>
<p class="mt-2 text-sm text-muted">
  ファイルはこのブラウザ内で処理され、アップロードされません
</p>

<div class="mt-8 grid gap-4 md:grid-cols-2 lg:gap-6">
  <a
    href={resolve("/merge-pdf")}
    class="panel block p-6 hover:border-accent lg:p-8"
  >
    <h2 class="text-lg font-bold text-accent">PDF 結合</h2>
    <p class="mt-2 text-sm text-muted">
      複数の PDF を好きな順番で 1 つのファイルにまとめます
    </p>
  </a>
  <a
    href={resolve("/split-pdf")}
    class="panel block p-6 hover:border-accent lg:p-8"
  >
    <h2 class="text-lg font-bold text-accent">PDF 分割</h2>
    <p class="mt-2 text-sm text-muted">
      1 ページずつの PDF に分けて zip で保存します
    </p>
  </a>
</div>
