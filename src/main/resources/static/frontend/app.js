import {
  $,
  element,
  loading,
  avatar,
  toast,
  copy,
  action,
  form,
  time,
  day,
} from "./ui.js";
import { account, profile, forget } from "./account.js";
import { connect, request } from "./network.js";
import { historyView } from "./history.js";

account(start);
function start(user) {
  const conversations = new Map(),
    presence = new Map(),
    unseen = new Set();
  const sending = new Set(),
    failed = new Set();
  const key = "aura." + user.publicId + ".";
  const pins = new Set(JSON.parse(localStorage.getItem(key + "pins") || "[]"));
  const draft = (id) => key + "draft." + id;
  const input = $("input");
  let lastTyping = 0,
    typingUntil,
    stopTimer,
    typing = false;
  function notifyTyping(value) {
    clearTimeout(stopTimer);
    if (!value) {
      if (lastTyping) live.typing(false);
      lastTyping = 0;
      return;
    }
    if (Date.now() - lastTyping > 1200) {
      live.typing(true);
      lastTyping = Date.now();
    }
    stopTimer = setTimeout(() => notifyTyping(false), 1800);
  }
  function showTyping(value) {
    clearTimeout(typingUntil);
    typing = value;
    render();
    if (value) typingUntil = setTimeout(() => showTyping(false), 3000);
  }
  $("filter").oninput = render;
  $("pin").onclick = () => {
    if (pins.has(active)) pins.delete(active);
    else pins.add(active);
    localStorage.setItem(key + "pins", JSON.stringify([...pins]));
    render();
  };
  $("emoji").onclick = () => {
    const r = $("emoji").getBoundingClientRect();
    $("emojis").style.left =
      Math.max(5, Math.min(r.left, innerWidth - 300)) + "px";
    $("emojis").style.bottom = innerHeight - r.top + 10 + "px";
  };
  for (const emoji of "😀 😄 😂 🥹 😊 😍 🥰 😎 🤔 😅 😭 😬 🙏 👍 👋 👏 🙌 🤝 ❤️ 💛 💜 💔 ✨ 🔥 🎉 🌸 🌙 ☕ 💡 🚀".split(
    " ",
  )) {
    $("emojis").append(
      action(emoji, () => {
        if (
          input.readOnly ||
          input.value.length +
            emoji.length -
            (input.selectionEnd - input.selectionStart) >
            2000
        )
          return;
        input.setRangeText(
          emoji,
          input.selectionStart,
          input.selectionEnd,
          "end",
        );
        $("emojis").hidePopover();
        input.focus();
        input.oninput();
      }),
    );
  }
  let active,
    live,
    connected = false,
    closed = false;
  function end(expired = false) {
    if (closed) return;
    closed = true;
    live?.close();
    forget();
    if (expired) sessionStorage.setItem("aura.expired", "1");
    else request("auth/logout", user.token, undefined, "POST").catch(() => {});
    if (navigator.onLine) {
      location.reload();
      return;
    }
    // Offline sign-out must work without navigating to a network error page.
    document
      .querySelectorAll("dialog[open]")
      .forEach((dialog) => dialog.close());
    document
      .querySelectorAll(":popover-open")
      .forEach((popup) => popup.hidePopover());
    $("shell").hidden = true;
    $("auth").hidden = false;
    $("messages").replaceChildren();
    $("list").replaceChildren();
    input.value = "";
    $("password").type = "password";
    $("reveal").title = "Show password";
    account(() => location.reload());
  }
  async function api(path, body, method) {
    try {
      return await request(path, user.token, body, method);
    } catch (error) {
      if (error.status === 401) end(true);
      throw error;
    }
  }
  const history = historyView(user, api);
  $("logout").onclick = () => end();
  $("auth").hidden = true;
  $("shell").hidden = false;
  profile(user, api);
  function peer(c) {
    const prefix =
      c.participant1PublicId === user.publicId
        ? "participant2"
        : "participant1";
    return {
      publicId: c[prefix + "PublicId"],
      username: c[prefix + "Username"],
      avatarColor: c[prefix + "AvatarColor"],
    };
  }
  function render() {
    if (closed) return;
    const list = $("list");
    const items = [];
    const query = $("filter").value.toLowerCase().trim();
    const recent = (c) => Date.parse(c.lastMessage?.timestamp || c.createdAt);
    const sorted = [...conversations.values()].sort(
      (a, b) =>
        Number(pins.has(b.id)) - Number(pins.has(a.id)) ||
        recent(b) - recent(a),
    );
    const focused = document.activeElement?.dataset.chat;
    for (const c of sorted) {
      const person = peer(c);
      if (
        ![person.username, person.publicId].some((v) =>
          v.toLowerCase().includes(query),
        )
      )
        continue;
      const button = action("", () => select(c.id));
      button.dataset.chat = c.id;
      button.className = "contact" + (active === c.id ? " current" : "");
      const image = element("span", "avatar");
      avatar(image, person);
      image.classList.toggle("online", !!presence.get(person.publicId)?.online);
      const info = element("span", "info");
      const last = c.lastMessage;
      const saved = sessionStorage.getItem(draft(c.id));
      const preview =
        saved && active !== c.id
          ? "Draft · " + saved
          : last
            ? (last.senderPublicId === user.publicId ? "You: " : "") +
              last.content
            : person.publicId;
      info.append(
        element("strong", "", person.username),
        element("small", "", preview),
      );
      button.append(image, info);
      const meta = element("span", "meta");
      if (last)
        meta.append(
          element(
            "time",
            "",
            day(last.timestamp) === "Today"
              ? time(last.timestamp)
              : new Date(last.timestamp).toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                }),
          ),
        );
      if (unseen.has(c.id)) meta.append(element("small", "", "New"));
      else if (pins.has(c.id)) meta.append(element("small", "", "Pinned"));
      button.append(meta);
      items.push(button);
    }
    if (!items.length)
      items.push(
        element(
          "p",
          "center",
          query
            ? "No matching conversations."
            : "No conversations yet. Use + to start one.",
        ),
      );
    list.replaceChildren(...items);
    if (focused)
      items
        .find((b) => b.dataset.chat === focused)
        ?.focus({ preventScroll: true });
    if (!active) return;
    const person = peer(conversations.get(active));
    $("pin").setAttribute("aria-pressed", pins.has(active));
    $("pin").title = pins.has(active) ? "Unpin chat" : "Pin chat";
    $("title").textContent = person.username;
    $("peerId").textContent = person.publicId;
    $("peerId").onclick = () => copy(person.publicId);
    avatar($("avatar"), person);
    const state = presence.get(person.publicId);
    $("presence").textContent = !connected
      ? $("connection").textContent
      : typing
        ? "Typing…"
        : state?.online
          ? "Online"
          : state?.lastSeen
            ? "Last seen " +
              day(state.lastSeen).toLowerCase() +
              " at " +
              time(state.lastSeen)
            : state
              ? "Offline"
              : "Checking status…";
    $("presence").classList.toggle("online", connected && !!state?.online);
  }
  function merge(c) {
    const previous = conversations.get(c.id);
    if (
      previous?.lastMessage &&
      previous.lastMessage.id > (c.lastMessage?.id || 0)
    )
      c.lastMessage = previous.lastMessage;
    conversations.set(c.id, c);
  }
  async function refresh() {
    const snapshot = new Map(conversations);
    try {
      const data = await api("conversations");
      for (const c of data) {
        if (conversations.get(c.id) === snapshot.get(c.id)) merge(c);
      }
      render();
    } catch {
      if (!conversations.size)
        $("list").replaceChildren(
          action("Couldn’t load chats · Retry", refresh),
        );
    }
  }
  async function status(id) {
    const before = presence.get(id);
    try {
      const current = await api("presence/" + encodeURIComponent(id));
      if (connected && before === presence.get(id)) {
        presence.set(id, current);
        render();
      }
    } catch {
      if (active && peer(conversations.get(active)).publicId === id)
        $("presence").textContent = "Status unavailable";
    }
  }
  function resize() {
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
    $("count").textContent = input.value.length
      ? input.value.length + "/2000"
      : "";
    $("retry").disabled = !connected;
    $("send").disabled =
      !connected || !input.value.trim() || sending.has(active);
    $("failure").hidden = !failed.has(active);
    input.readOnly = sending.has(active);
  }
  function select(id) {
    notifyTyping(false);
    typing = false;
    clearTimeout(typingUntil);
    active = id;
    unseen.delete(id);
    $("options").hidePopover();
    $("emojis").hidePopover();
    $("chat").hidden = !id;
    $("welcome").hidden = !!id;
    input.value = sessionStorage.getItem(draft(id)) || "";
    resize();
    render();
    live.select(id);
    history.open(id);
    if (id) status(peer(conversations.get(id)).publicId);
  }
  $("back").onclick = () => select(null);
  $("newChat").onclick = $("begin").onclick = () => {
    $("findForm").querySelector(".error").textContent = "";
    $("find").showModal();
  };
  form("findForm", async () => {
    const otherPublicId = $("lookup").value.trim().toUpperCase();
    if (otherPublicId === user.publicId)
      throw Error("Enter someone else’s public ID.");
    const c = await api("conversations", { otherPublicId });
    merge(c);
    $("filter").value = "";
    $("find").close();
    $("lookup").value = "";
    select(c.id);
  });
  input.oninput = () => {
    sessionStorage.setItem(draft(active), input.value);
    notifyTyping(!!input.value.trim());
    failed.delete(active);
    resize();
  };
  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      send();
    }
  };
  $("composer").onsubmit = (e) => {
    e.preventDefault();
    send();
  };
  $("retry").onclick = send;
  async function send() {
    const id = active,
      content = input.value.trim();
    if (!id || !content || !connected || sending.has(id)) return;
    notifyTyping(false);
    sending.add(id);
    failed.delete(id);
    resize();
    try {
      const message = await api("chat/messages", {
        conversationId: id,
        content,
        type: "CHAT",
      });
      history.receive(message);
      merge({ ...conversations.get(id), lastMessage: message });
      sessionStorage.removeItem(draft(id));
      render();
      if (active === id) input.value = "";
    } catch {
      failed.add(id);
    } finally {
      sending.delete(id);
      resize();
      if (active === id) input.focus();
    }
  }
  function onEvent(dest, data) {
    if (dest === "/topic/presence") {
      presence.set(data.publicId, data);
      render();
    } else if (dest === "/topic/chat/" + active) {
      if ("typing" in data) {
        if (data.senderPublicId !== user.publicId) showTyping(data.typing);
      } else history.receive(data);
    } else if (dest.endsWith("/conversations")) {
      const last = data.lastMessage,
        previous = conversations.get(data.id)?.lastMessage;
      merge(data);
      if (last && last.id > (previous?.id || 0)) {
        if (data.id === active) {
          history.receive(last);
          if (last.senderPublicId !== user.publicId) showTyping(false);
        } else if (last.senderPublicId !== user.publicId) {
          unseen.add(data.id);
          toast("New message from " + peer(data).username);
        }
      }
      render();
    }
  }
  function state(label) {
    connected = label === "Connected";
    $("connection").textContent = label;
    $("connection").classList.toggle("online", connected);
    if (!connected) {
      if (label === "Reconnecting…" && !conversations.size) refresh();
      presence.clear();
      typing = false;
    }
    if (connected) {
      refresh();
      if (active) {
        history.open(active);
        status(peer(conversations.get(active)).publicId);
      }
    }
    if (active || conversations.size) render();
    resize();
  }
  loading($("list"));
  live = connect(user, state, onEvent);
  let expires;
  try {
    const payload = user.token
      .split(".")[1]
      .replaceAll("-", "+")
      .replaceAll("_", "/");
    expires = JSON.parse(atob(payload)).exp * 1000;
    if (!Number.isFinite(expires)) throw Error();
  } catch {
    return end(true);
  }
  function checkExpiry() {
    if (closed) return;
    const remaining = expires - Date.now();
    if (remaining <= 0) end(true);
    else setTimeout(checkExpiry, Math.min(remaining, 2147483647));
  }
  checkExpiry();
}
