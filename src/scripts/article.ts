/** 記事本文に、コードのコピーボタンと見出しのリンクを足す */
import prose from "../components/Prose.module.css";
import { addFootnotePopups } from "./footnote-popup";

const icon = (paths: string) =>
  `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

const COPY_ICONS = {
  copy: icon('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'),
  done: icon('<path d="M4 12.5 9.5 18 20 6.5"/>'),
  failed: icon('<path d="M6 6l12 12M18 6 6 18"/>'),
};

const LINK_ICON = icon(
  '<path d="M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5"/><path d="M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>',
);

function addCopyButton(pre: HTMLPreElement) {
  const wrapper = document.createElement("div");
  wrapper.className = prose.codeBlock!;
  const button = document.createElement("button");
  button.type = "button";
  button.className = prose.copy!;
  const status = document.createElement("span");
  status.className = prose.status!;
  status.setAttribute("role", "status");

  // 見た目はアイコンだけ。状態の言葉は title と読み上げ用に持つ
  const show = (state: keyof typeof COPY_ICONS, label: string) => {
    button.innerHTML = COPY_ICONS[state];
    button.title = label;
    button.setAttribute("aria-label", label);
    status.textContent = state === "copy" ? "" : label;
  };

  let timer = 0;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pre.querySelector("code")?.textContent ?? "");
      show("done", "コピーしました");
    } catch {
      show("failed", "コピーできません");
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => show("copy", "コピー"), 2000);
  });

  show("copy", "コピー");
  pre.replaceWith(wrapper);
  wrapper.append(pre, button, status);
}

/** 見出し自体をリンクにして、押すと URL がその見出しを指すようにする */
function linkHeading(heading: HTMLElement) {
  // リンクを含む見出しは、入れ子にできないのでそのままにする
  if (heading.querySelector("a")) return;
  const anchor = document.createElement("a");
  anchor.href = `#${heading.id}`;
  anchor.className = prose.anchor!;
  anchor.append(...heading.childNodes);
  anchor.insertAdjacentHTML("beforeend", LINK_ICON);
  heading.append(anchor);
}

/** X のポストがあるページでだけ、X のスクリプトを読み込む */
function loadTweets(body: HTMLElement) {
  const tweets = body.querySelectorAll<HTMLElement>(".twitter-tweet");
  if (!tweets.length) return;
  tweets.forEach((tweet) => (tweet.dataset.theme = document.documentElement.dataset.theme));
  const script = document.createElement("script");
  script.src = "https://platform.twitter.com/widgets.js";
  script.async = true;
  document.head.append(script);
}

export function enhanceArticle(body: HTMLElement) {
  loadTweets(body);
  addFootnotePopups(body);
  body.querySelectorAll("pre").forEach(addCopyButton);
  // 脚注の欄の見出しは画面に出さないので除く
  body.querySelectorAll<HTMLElement>(":is(h2, h3)[id]:not(#footnote-label)").forEach(linkHeading);
}
