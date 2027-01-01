<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
</script>

<h1 class="text-2xl font-bold">
  {page.status === 404 ? "ページが見つかりません" : "エラーが発生しました"}
</h1>
<p class="mt-4 text-sm">
  <a class="text-accent underline" href={resolve("/")}>トップへ戻る</a>
</p>
