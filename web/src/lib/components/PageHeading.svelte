<script lang="ts">
  let { title, description }: { title: string; description: string } = $props();
</script>

<svelte:head>
  <title>{title} | PDF Tools</title>
</svelte:head>

<div class="mb-8">
  <h1 class="text-2xl font-bold">{title}</h1>
  <p class="mt-1 text-sm text-muted">{description}</p>
  <p class="mt-1 text-sm text-muted">
    ファイルはこのブラウザ内で処理され、アップロードされません
  </p>
</div>
