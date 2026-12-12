import { $, action, element } from "./ui.js";

const themes = {
  aura: ["#bb355d", "#d65a43"],
  ocean: ["#1760ba", "#077f81"],
  violet: ["#7435c8", "#bb347e"],
  forest: ["#126d51", "#4d7a18"],
  sunset: ["#bd343f", "#c35b12"],
  glacier: ["#2849bb", "#057b98"],
  cocoa: ["#653a3d", "#a66035"],
  midnight: ["#222e50", "#614696"],
  orchid: ["#a52d7a", "#743cae"],
  slate: ["#303442", "#616a78"],
};
const groups = {
  theme: ["Colour", Object.keys(themes)],
  wallpaper: ["Wallpaper", ["plain", "glow", "dots", "grid", "waves"]],
  shape: ["Bubbles", ["classic", "round", "square"]],
  size: ["Text size", ["small", "normal", "large"]],
  spacing: ["Spacing", ["compact", "relaxed"]],
};
const defaults = {
  theme: "aura",
  wallpaper: "plain",
  shape: "classic",
  size: "normal",
  spacing: "relaxed",
};

function apply(area, look) {
  const [start, end] = themes[look.theme];
  area.style.setProperty("--accent", start);
  area.style.setProperty("--end", end);
  for (const key of ["wallpaper", "shape", "size", "spacing"])
    area.dataset[key] = look[key];
}

export function appearance(publicId) {
  const key = "aura." + publicId + ".appearance";
  const saved = { ...defaults };
  let draft;
  let stored;
  try {
    stored = JSON.parse(localStorage.getItem(key));
  } catch {
    /* Ignore damaged preferences. */
  }
  stored ??= { theme: localStorage.getItem("aura.theme") };
  for (const [name, [, values]] of Object.entries(groups)) {
    if (values.includes(stored[name])) saved[name] = stored[name];
  }

  function commit() {
    const pane = $("messages");
    const atEnd = pane.scrollHeight - pane.clientHeight - pane.scrollTop < 72;
    for (const id of ["shell", "settings", "find", "options", "emojis"])
      apply($(id), saved);
    if (atEnd) pane.scrollTop = pane.scrollHeight;
  }
  const controls = [];
  function preview() {
    apply($("settings"), draft);
    for (const { button, name, value } of controls) {
      button.setAttribute("aria-pressed", draft[name] === value);
    }
    $("colourName").textContent = draft.theme;
  }
  for (const [name, [title, values]] of Object.entries(groups)) {
    const group = element("div", "choice");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", title);
    const caption = element("span", "field-label", title);
    if (name === "theme") {
      const current = element("small");
      current.id = "colourName";
      caption.append(current);
    }
    const buttons = element("div", name === "theme" ? "palette" : "segments");
    for (const value of values) {
      const button = action(name === "theme" ? "" : value, () => {
        draft[name] = value;
        preview();
      });
      button.title = value[0].toUpperCase() + value.slice(1);
      if (name === "theme") {
        button.dataset.theme = value;
        button.style.background =
          "linear-gradient(115deg," + themes[value].join(",") + ")";
        button.setAttribute("aria-label", button.title);
      }
      controls.push({ button, name, value });
      buttons.append(button);
    }
    group.append(caption, buttons);
    $("choices").append(group);
  }
  $("resetLook").onclick = () => {
    draft = { ...defaults };
    preview();
  };
  $("settings").addEventListener("close", () => apply($("settings"), saved));
  commit();
  return {
    open() {
      draft = { ...saved };
      preview();
    },
    save() {
      localStorage.setItem(key, JSON.stringify(draft));
      Object.assign(saved, draft);
      commit();
    },
  };
}
