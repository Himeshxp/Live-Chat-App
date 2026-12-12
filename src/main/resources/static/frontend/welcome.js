const friends = document.getElementById("friends");
const motion = document.getElementById("motion");
const password = document.getElementById("password");
const caps = document.getElementById("caps");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function bubble(color, x, y, angle, direction) {
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
    <g class="friend ${color}">
      <g transform="scale(${direction} 1)">
        <path fill="url(#${color})" d="M-134 0C-134-70-86-113 0-113S134-70 134 0 84 110 5 110Q-10 110-30 108Q-57 130-94 133Q-105 133-99 121Q-85 100-87 86Q-134 60-134 0"/>
        <path d="M-104-38Q-89-73-45-83" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="10" stroke-linecap="round"/>
      </g>
      <g transform="translate(${direction * 12} 8)">
        <ellipse cx="-67" cy="18" rx="19" ry="10" fill="#ffb1b4"/>
        <ellipse cx="67" cy="18" rx="19" ry="10" fill="#ffb1b4"/>
        <g class="eyes" fill="#402642">
          <ellipse cx="-46" cy="-6" rx="10" ry="16"/><ellipse cx="46" cy="-6" rx="10" ry="16"/>
          <circle cx="-43" cy="-12" r="3.5" fill="white"/><circle cx="49" cy="-12" r="3.5" fill="white"/>
        </g>
        <g fill="none" stroke="#402642" stroke-width="7" stroke-linecap="round">
          <path class="closed" d="M-60-4q14 15 28 0 M32-4q14 15 28 0"/>
          <path d="M-15 14Q0 33 15 14"/>
        </g>
      </g>
    </g>
  </g>`;
}
friends.innerHTML = `<svg viewBox="0 0 740 560" aria-hidden="true">
  <defs>
    <radialGradient id="peach" cx=".33" cy=".2" r=".84">
      <stop stop-color="#ffb395"/><stop offset=".68" stop-color="#ff797c"/><stop offset="1" stop-color="#e34869"/>
    </radialGradient>
    <radialGradient id="lilac" cx=".3" cy=".2" r=".85">
      <stop stop-color="#e2d2ff"/><stop offset=".68" stop-color="#b8a2f9"/><stop offset="1" stop-color="#8968d9"/>
    </radialGradient>
    <path id="shine" d="M0-22Q3-3 19 0Q3 3 0 22Q-3 3-19 0Q-3-3 0-22"/>
  </defs>
  <circle cx="370" cy="278" r="255" fill="#fff" opacity=".18"/>
  <circle cx="370" cy="278" r="244" fill="none" stroke="white" opacity=".65" stroke-dasharray="3 10" stroke-linecap="round" stroke-width="3"/>
  <path d="M38 321C-8 127 214 115 178 70C130 10 85 211 641 100" fill="none" stroke="#b381ac" opacity=".6" stroke-width="3" stroke-dasharray="6 10" stroke-linecap="round"/>
  <g transform="translate(631 98) rotate(-14)">
    <g class="plane"><path fill="white" d="M-60-13 47-39-11 38-20 3Z"/><path fill="#ebb2c1" d="M-20 3 47-39-11 11-11 38Z"/><path fill="#fff5ef" d="M-11 11 47-39 14 39Z"/></g>
  </g>
  <g fill="#ffad43"><use href="#shine" x="292" y="180"/><use href="#shine" x="657" y="369"/></g>
  <g fill="#fff"><use href="#shine" x="79" y="249"/><use href="#shine" x="433" y="478"/></g>
  <g transform="translate(395 76) rotate(10)"><path class="heart" fill="url(#peach)" d="M0 38C-12 30-55 2-34-21Q-19-37 0-19Q19-37 34-21C55 2 12 30 0 38"/></g>
  ${bubble("lilac", 496, 269, 10, -1)}
  ${bubble("peach", 253, 342, -10, 1)}
</svg>`;

function setPaused(paused) {
  friends.classList.toggle("paused", paused);
  motion.title = paused ? "Play animation" : "Pause animation";
  motion.setAttribute("aria-label", motion.title);
  motion.textContent = paused ? "▶" : "Ⅱ";
}
setPaused(reduced.matches || localStorage.getItem("aura.pause") === "true");
motion.onclick = () => {
  const paused = !friends.classList.contains("paused");
  setPaused(paused);
  localStorage.setItem("aura.pause", paused);
};
reduced.onchange = () =>
  setPaused(reduced.matches || localStorage.getItem("aura.pause") === "true");

function passwordHints() {
  const hint = document.getElementById("requirements");
  hint.hidden = password.autocomplete !== "new-password" || !password.value;
  hint.classList.toggle("met", password.value.length >= 8);
}
password.addEventListener("input", passwordHints);
password.addEventListener(
  "keyup",
  (event) => (caps.hidden = !event.getModifierState("CapsLock")),
);
password.addEventListener("blur", () => (caps.hidden = true));
document.querySelector(".tabs").addEventListener("click", passwordHints);
document
  .getElementById("authForm")
  .addEventListener("reset", () => queueMicrotask(passwordHints));
