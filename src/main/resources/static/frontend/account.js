import { $, avatar, copy, form, toast } from "./ui.js";
import { request } from "./network.js";
const keys = ["token", "username", "publicId", "avatarColor"];
export function forget() {
  for (const k of keys) {
    sessionStorage.removeItem("aura." + k);
    localStorage.removeItem("aura." + k);
  }
}
function remember(user) {
  forget();
  for (const k of keys) sessionStorage.setItem("aura." + k, user[k] || "");
}
const themes = {
  aura: ["#bb355d", "#d65a43"],
  ocean: ["#1760ba", "#077f81"],
  violet: ["#7435c8", "#bb347e"],
  forest: ["#126d51", "#4d7a18"],
  sunset: ["#bd343f", "#c35b12"],
};
function applyTheme(theme) {
  const [accent, end] = themes[theme] || themes.aura;
  document.documentElement.style.setProperty("--accent", accent);
  document.documentElement.style.setProperty("--end", end);
}
export function account(start) {
  const source = sessionStorage.getItem("aura.token")
    ? sessionStorage
    : localStorage;
  const saved = Object.fromEntries(
    keys.map((k) => [k, source.getItem("aura." + k)]),
  );
  applyTheme(localStorage.getItem("aura.theme"));
  let register = false;
  function changeMode(create) {
    if ($("submit").disabled) return;
    register = create;
    $("usernameGroup").hidden = !create;
    $("username").disabled = !create;
    $("username").required = create;
    $("login").setAttribute("aria-pressed", !create);
    $("register").setAttribute("aria-pressed", create);
    $("heading").textContent = create ? "Join Aura" : "Welcome back";
    $("intro").textContent = create
      ? "Choose a username to start chatting."
      : "Sign in to pick up where you left off.";
    $("password").autocomplete = create ? "new-password" : "current-password";
    $("password").minLength = create ? 8 : 1;
    $("password").placeholder = create
      ? "At least 8 characters"
      : "Enter your password";
    $("submit").textContent = create ? "Create account" : "Sign in";
    $("authForm").querySelector(".error").textContent = "";
  }
  $("login").onclick = () => changeMode(false);
  $("register").onclick = () => changeMode(true);
  changeMode(false);
  $("reveal").onclick = () => {
    const show = $("password").type === "password";
    $("password").type = show ? "text" : "password";
    $("reveal").title = show ? "Hide password" : "Show password";
  };
  form("authForm", async () => {
    const user = await request(
      "auth/" + (register ? "register" : "login"),
      null,
      {
        email: $("email").value.trim(),
        password: $("password").value,
        ...(register && { username: $("username").value.trim() }),
      },
    );
    if (!user?.token || !user.publicId)
      throw Error("Invalid sign-in response.");
    $("authForm").reset();
    remember(user);
    start(user);
  });
  if (saved.token && saved.username && saved.publicId) {
    remember(saved);
    start(saved);
  }
  if (sessionStorage.getItem("aura.expired")) {
    sessionStorage.removeItem("aura.expired");
    toast("Your session expired. Please sign in again.");
  }
}
export function profile(user, api) {
  let initial = localStorage.getItem("aura.initialColor") || "#F8FAFC";
  let theme = localStorage.getItem("aura.theme") || "aura",
    color;
  function display() {
    $("name").textContent = user.username;
    $("publicId").textContent = user.publicId;
    $("publicId").onclick = () => copy(user.publicId);
    avatar($("me"), user, initial);
  }
  function preview() {
    const username = $("rename").value.trim() || user.username;
    avatar($("preview"), { username, avatarColor: color }, initial);
    $("previewName").textContent = username;
    document.querySelectorAll(".settings-card button").forEach((b) => {
      const d = b.dataset;
      b.setAttribute(
        "aria-pressed",
        d.theme === theme ||
          (d.color === color && !!color) ||
          d.initialColor === initial,
      );
    });
  }
  $("profile").onclick = () => {
    color = user.avatarColor || null;
    theme = localStorage.getItem("aura.theme") || "aura";
    initial = localStorage.getItem("aura.initialColor") || "#F8FAFC";
    $("rename").value = user.username;
    $("profileForm").querySelector(".error").textContent = "";
    preview();
    $("settings").showModal();
  };
  $("rename").oninput = preview;
  document.querySelectorAll(".settings-card button").forEach(
    (b) =>
      (b.onclick = () => {
        const d = b.dataset;
        if (d.color) color = d.color;
        if (d.initialColor) initial = d.initialColor;
        if (d.theme) theme = d.theme;
        preview();
      }),
  );
  form("profileForm", async () => {
    const patch = {};
    if ($("rename").value !== user.username) patch.username = $("rename").value;
    if (color && color !== user.avatarColor) patch.avatarColor = color;
    if (Object.keys(patch).length) {
      const result = await api("users/me", patch, "PATCH");
      user.username = result.username;
      user.avatarColor = result.avatarColor;
      remember(user);
    }
    localStorage.setItem("aura.theme", theme);
    localStorage.setItem("aura.initialColor", initial);
    applyTheme(theme);
    display();
    $("settings").close();
    toast("Changes saved");
  });
  display();
}
