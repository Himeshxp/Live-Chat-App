export const $ = (id) => document.getElementById(id);
export function element(tag, cls = "", text = "") {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
}
const paths = {
  pin: "M8 3h8l-1 8 4 4H5l4-4-1-8ZM12 15v7",
  smile: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 5 8 0M9 9v1m6-1v1",
  moon: "M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1",
  send: "M3 3l18 9-18 9 3-9-3-9ZM6 12h15",
  plus: "M12 4v16M4 12h16",
  close: "M5 5l14 14M19 5 5 19",
  back: "M20 12H4m7-7-7 7 7 7",
  exit: "M10 4H4v16h6M9 12h12l-5-5m5 5-5 5",
  settings:
    "M3 7h6m4 0h8M3 17h10m4 0h4M13 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  eye: "M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
};
export function icon(node, name) {
  node.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[name] +
    '"/></svg>';
}
document
  .querySelectorAll("[data-icon]")
  .forEach((n) => icon(n, n.dataset.icon));
document
  .querySelectorAll("[data-close]")
  .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
function mode(dark) {
  document.documentElement.classList.toggle("dark", dark);
  icon($("mode"), dark ? "sun" : "moon");
  $("mode").setAttribute("aria-pressed", dark);
}
mode(localStorage.getItem("aura.dark") === "true");
$("mode").onclick = () => {
  const dark = !document.documentElement.classList.contains("dark");
  mode(dark);
  localStorage.setItem("aura.dark", dark);
};
let timer;
export function toast(message) {
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 3200);
}
export async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    toast("Copied to clipboard");
  } catch {
    toast("Copy unavailable. Select the text to copy it manually.");
  }
}
export function avatar(node, user, color) {
  node.textContent = user.username[0].toUpperCase();
  node.style.backgroundColor = user.avatarColor || "";
  node.style.backgroundImage = user.avatarColor ? "none" : "";
  node.style.color = color || "";
}
export function loading(node) {
  node.replaceChildren(
    ...Array.from({ length: 3 }, () => element("div", "skeleton")),
  );
}
export function action(label, fn) {
  const b = element("button", "", label);
  b.type = "button";
  b.onclick = fn;
  return b;
}
export function form(id, submit) {
  const node = $(id);
  node.onsubmit = async (e) => {
    e.preventDefault();
    const btn = node.querySelector(".primary");
    if (btn.disabled) return;
    const label = btn.textContent;
    const error = node.querySelector(".error");
    error.textContent = "";
    btn.disabled = true;
    btn.textContent = "Please wait…";
    try {
      await submit();
    } catch (err) {
      error.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  };
}
export const time = (t) =>
  new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
export function day(t) {
  const date = new Date(t),
    now = new Date();
  if (date.toDateString() === now.toDateString()) return "Today";
  now.setDate(now.getDate() - 1);
  return date.toDateString() === now.toDateString()
    ? "Yesterday"
    : date.toLocaleDateString([], { dateStyle: "medium" });
}
// Mobile keyboards can shrink the visual viewport without changing CSS viewport units.
if (window.visualViewport) {
  const fit = () => {
    if (visualViewport.scale === 1)
      document.documentElement.style.setProperty(
        "--viewport",
        visualViewport.height + "px",
      );
  };
  visualViewport.addEventListener("resize", fit);
  fit();
}
