/** 脚注の番号にホバーやフォーカスをすると、内容を番号の下に出す */
import prose from "../components/Prose.module.css";

export function addFootnotePopups(body: HTMLElement) {
  const popup = document.createElement("div");
  popup.className = prose.footnotePopup!;
  let timer = 0;

  const keep = () => clearTimeout(timer);
  const hide = () => popup.remove();
  // 番号から内容へマウスを移す間は消さない
  const hideLater = () => {
    keep();
    timer = window.setTimeout(hide, 150);
  };

  const show = (ref: HTMLAnchorElement) => {
    const note = document.getElementById(decodeURIComponent(ref.hash.slice(1)));
    if (!note) return;
    keep();
    const content = note.cloneNode(true) as HTMLElement;
    content.querySelectorAll("[data-footnote-backref]").forEach((link) => link.remove());
    content.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
    popup.replaceChildren(...content.childNodes);
    body.append(popup);

    // 本文の幅からはみ出さない位置に置く
    const area = body.getBoundingClientRect();
    const target = ref.getBoundingClientRect();
    popup.style.top = `${target.bottom - area.top + 6}px`;
    popup.style.left = `${Math.max(0, Math.min(target.left - area.left, area.width - popup.offsetWidth))}px`;
  };

  popup.addEventListener("mouseenter", keep);
  popup.addEventListener("mouseleave", hideLater);
  body.addEventListener("focusout", hideLater);
  popup.addEventListener("focusin", keep);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hide();
  });

  body.querySelectorAll<HTMLAnchorElement>("[data-footnote-ref]").forEach((ref) => {
    // タッチ操作では、押すと脚注の欄へ移動するだけにする
    ref.addEventListener("mouseenter", () => matchMedia("(hover: hover)").matches && show(ref));
    ref.addEventListener("focus", () => ref.matches(":focus-visible") && show(ref));
    ref.addEventListener("mouseleave", hideLater);
    ref.addEventListener("click", hide);
  });
}
