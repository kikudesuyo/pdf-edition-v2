<script lang="ts">
  let { errors }: { errors: string[] } = $props();
</script>

<div role="alert">
  {#if errors.length}
    <ul
      class="space-y-1 rounded-lg bg-danger-soft px-4 py-3 text-sm break-all text-danger"
    >
      {#each errors as error, i (i)}
        <li>{error}</li>
      {/each}
    </ul>
  {/if}
</div>
