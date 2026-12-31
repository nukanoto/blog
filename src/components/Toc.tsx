import { createEffect, createSignal, For, onSettled, Show } from "solid-js";
import { buildToc, type Heading } from "../lib/toc";
import styles from "./Toc.module.css";

export default function Toc(props: { headings: Heading[] }) {
  const [active, setActive] = createSignal(() => buildToc(props.headings)[0]?.slug ?? "");
  let card: HTMLElement | undefined;
  let details: HTMLDetailsElement | undefined;

  onSettled(() => {
    const slugs = buildToc(props.headings).flatMap((node) => [node.slug, ...node.children.map((child) => child.slug)]);
    let frame = 0;
    const measure = () => {
      frame = 0;
      let current = slugs[0] ?? "";
      for (const slug of slugs) {
        const top = document.getElementById(slug)?.getBoundingClientRect().top;
        if (top !== undefined && top <= 100) current = slug;
      }
      // 末尾の短い節は上端まで来ないので、ページの最下部では最後の見出しにする
      const root = document.documentElement;
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 2) {
        current = slugs.at(-1) ?? current;
      }
      setActive(current);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  });

  // 長い目次は、現在位置がカードの外に出ないようにカード内だけをスクロールする
  createEffect(
    () => active(),
    (slug) => {
      const link = card?.querySelector<HTMLElement>(`[data-slug="${CSS.escape(slug)}"]`);
      if (!card || !link) return;
      const box = card.getBoundingClientRect();
      const rect = link.getBoundingClientRect();
      if (rect.top < box.top + 40) card.scrollTop -= box.top + 40 - rect.top;
      else if (rect.bottom > box.bottom - 24) card.scrollTop += rect.bottom - box.bottom + 24;
    },
  );

  const Link = (linkProps: { heading: Heading }) => (
    <a
      href={`#${linkProps.heading.slug}`}
      data-slug={linkProps.heading.slug}
      aria-current={active() === linkProps.heading.slug ? "location" : undefined}
      onClick={() => {
        if (details) details.open = false;
      }}
    >
      <span class={styles.text}>{linkProps.heading.text}</span>
    </a>
  );

  const Tree = () => (
    <ol class={styles.tree}>
      <For each={buildToc(props.headings)}>
        {(node) => (
          <li>
            <Link heading={node} />
            <Show when={node.children.length > 0}>
              <ol class={styles.sub}>
                <For each={node.children}>
                  {(child) => (
                    <li>
                      <Link heading={child} />
                    </li>
                  )}
                </For>
              </ol>
            </Show>
          </li>
        )}
      </For>
    </ol>
  );

  return (
    <>
      <nav class={styles.card} aria-label="目次" ref={(el) => (card = el)}>
        <p class={styles.cardTitle}>目次</p>
        <Tree />
      </nav>

      <details class={styles.fold} ref={(el) => (details = el)}>
        <summary class={styles.summary}>
          目次
          <svg class={styles.chevron} viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path fill="none" stroke="currentColor" stroke-width="2.500" d="m5 9 7 7 7-7" />
          </svg>
        </summary>
        <nav class={styles.foldBody} aria-label="目次">
          <Tree />
        </nav>
      </details>
    </>
  );
}
