import { $, element, loading, action, time, day, copy } from "./ui.js";
export function historyView(user, api) {
  const pane = $("messages");
  let current;
  function menu(msg, anchor) {
    const options = $("options");
    $("copyMessage").onclick = () => {
      options.hidePopover();
      copy(msg.content);
    };
    $("copyTime").onclick = () => {
      options.hidePopover();
      copy(new Date(msg.timestamp).toLocaleString());
    };
    options.showPopover();
    const { left, bottom } = anchor.getBoundingClientRect();
    options.style.left =
      Math.max(5, Math.min(innerWidth - options.offsetWidth - 5, left)) + "px";
    options.style.top =
      Math.max(5, Math.min(innerHeight - options.offsetHeight - 5, bottom)) +
      "px";
  }
  function bottom() {
    pane.scrollTop = pane.scrollHeight;
    $("jump").hidden = true;
    $("jump").textContent = "Latest ↓";
  }
  $("jump").onclick = bottom;
  function nearBottom() {
    return pane.scrollHeight - pane.scrollTop - pane.clientHeight < 72;
  }
  pane.onscroll = () => {
    $("jump").hidden = nearBottom();
    if (
      current?.more &&
      !current.error &&
      pane.scrollTop < 50 &&
      pane.scrollHeight > pane.clientHeight
    )
      load(current);
    if (nearBottom()) $("jump").textContent = "Latest ↓";
  };
  function draw(view, follow = false) {
    const gap = pane.scrollHeight - pane.scrollTop;
    const fragment = document.createDocumentFragment();
    if (view.error)
      fragment.append(
        action("Couldn’t load history · Retry", () => load(view)),
      );
    else if (view.more)
      fragment.append(action("Load older messages", () => load(view)));
    if (!view.messages.size && !view.error)
      fragment.append(element("p", "center", "No messages yet. Say hello!"));
    let previous, date;
    for (const msg of [...view.messages.values()].sort((a, b) => a.id - b.id)) {
      const label = day(msg.timestamp);
      if (label !== date) {
        fragment.append(element("div", "day", label));
        date = label;
      }
      const row = element(
        "div",
        msg.senderPublicId === user.publicId ? "row mine" : "row",
      );
      const bubble = element("div", "bubble", msg.content);
      const stamp = element("time", "", time(msg.timestamp));
      stamp.dateTime = msg.timestamp;
      if (
        previous?.senderPublicId === msg.senderPublicId &&
        day(previous.timestamp) === label &&
        new Date(msg.timestamp) - new Date(previous.timestamp) < 300000
      )
        row.classList.add("grouped");
      previous = msg;
      const more = action("⋯", () => menu(msg, more));
      more.title = "Message options";
      bubble.oncontextmenu = (e) => {
        if (!window.getSelection().toString()) {
          e.preventDefault();
          menu(msg, more);
        }
      };
      bubble.append(stamp);
      row.append(bubble, more);
      fragment.append(row);
    }
    pane.replaceChildren(fragment);
    if (follow) bottom();
    else pane.scrollTop = pane.scrollHeight - gap;
  }
  async function load(view) {
    if (!view || view.busy) return;
    view.busy = true;
    try {
      const batch = await api(
        "chat/conversations/" + view.id + "/messages?page=" + view.page,
      );
      if (current !== view) return;
      for (const m of batch) view.messages.set(m.id, m);
      view.error = false;
      view.more = batch.length === 40;
      view.page++;
    } catch {
      view.error = true;
    } finally {
      view.busy = false;
      if (view === current)
        draw(view, (view.page <= 1 && !view.error) || !view.page);
    }
  }
  function open(id) {
    current = id ? { id, messages: new Map(), page: 0 } : null;
    $("jump").hidden = true;
    if (id) {
      loading(pane);
      load(current);
    } else pane.replaceChildren();
  }
  function receive(msg) {
    if (
      !current ||
      msg.conversationId !== current.id ||
      current.messages.has(msg.id)
    )
      return;
    const follow = nearBottom() || msg.senderPublicId === user.publicId;
    current.messages.set(msg.id, msg);
    if (current.busy && !current.page) return;
    const position = pane.scrollTop;
    draw(current, follow);
    if (!follow) {
      pane.scrollTop = position;
      $("jump").hidden = false;
      $("jump").textContent = "New messages ↓";
    }
  }
  return { open, receive };
}
