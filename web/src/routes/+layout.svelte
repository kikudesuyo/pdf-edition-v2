<script lang="ts">
  import { resolve } from "$app/paths";
  import { page } from "$app/state";
  import "../app.css";

  let { children } = $props();

  const links = [
    { href: resolve("/merge-pdf"), label: "結合" },
    { href: resolve("/split-pdf"), label: "分割" },
  ] as const;
</script>

<div class="flex min-h-screen flex-col">
  <header class="border-b border-line bg-surface">
    <div
      class="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-8"
    >
      <a href={resolve("/")} class="text-lg font-bold">PDF Tools</a>
      <nav class="flex gap-1">
        {#each links as link (link.href)}
          <a
            href={link.href}
            aria-current={page.url.pathname === link.href ? "page" : undefined}
            class="rounded-md px-4 py-1.5 text-sm font-semibold text-muted hover:bg-accent-soft aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent"
          >
            {link.label}
          </a>
        {/each}
      </nav>
    </div>
  </header>

  <main class="mx-auto w-full max-w-6xl grow px-4 py-8 sm:px-8 lg:py-12">
    {@render children()}
  </main>

  <footer class="border-t border-line">
    <div
      class="mx-auto flex max-w-6xl flex-wrap justify-end gap-x-6 gap-y-1 px-4 py-4 text-xs text-muted sm:px-8"
    >
      <a class="hover:text-ink" href="mailto:h.kiku1224@gmail.com">
        お問い合わせ
      </a>
      <a
        class="hover:text-ink"
        href="https://github.com/kikudesuyo/pdf-edition-v2"
        target="_blank"
        rel="noopener noreferrer"
      >
        GitHub
      </a>
    </div>
  </footer>
</div>
