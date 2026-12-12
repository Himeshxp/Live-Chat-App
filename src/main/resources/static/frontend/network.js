const base = (window.AURA_API_BASE || location.origin).replace(/\/$/, "");
export async function request(
  path,
  token,
  body,
  method = body ? "POST" : "GET",
) {
  const res = await fetch(base + "/api/" + path, {
    method,
    signal: AbortSignal.timeout(15000),
    headers: {
      ...(token && { Authorization: "Bearer " + token }),
      ...(body && { "Content-Type": "application/json" }),
    },
    keepalive: path === "auth/logout",
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = data?.fields
      ? Object.values(data.fields).join(" ")
      : data?.error;
    throw Object.assign(
      new Error(message || "Request failed. Please try again."),
      { status: res.status },
    );
  }
  return data;
}
// Keep subscriptions local to one socket. Late events from a replaced socket are ignored.
export function connect(user, onState, onEvent) {
  let socket,
    retry,
    watch,
    attempt = 0,
    stopped = false,
    ready = false,
    active;
  function frame(command, headers, body = "") {
    const lines = Object.entries(headers).map(([k, v]) => k + ":" + v);
    socket.send([command, ...lines, "", body].join("\n") + "\0");
  }
  function sub(id, destination) {
    frame("SUBSCRIBE", { id, destination });
  }
  function open() {
    if (stopped) return;
    clearTimeout(retry);
    onState(attempt ? "Reconnecting…" : "Connecting…");
    const ws = (socket = new WebSocket(
      base.replace(/^http/, "ws") + "/ws/websocket",
    ));
    let buffer = "";
    watch = setTimeout(() => ws.close(), 12000);
    ws.onopen = () =>
      frame("CONNECT", {
        "accept-version": "1.2",
        host: new URL(base).host,
        Authorization: "Bearer " + user.token,
      });
    ws.onmessage = (e) => {
      if (ws !== socket || stopped) return;
      buffer += e.data;
      const frames = buffer.split("\0");
      buffer = frames.pop();
      for (const raw of frames) {
        const message = raw.trimStart(),
          index = message.indexOf("\n\n");
        const [cmd, ...lines] = message.slice(0, index).split("\n");
        if (cmd === "CONNECTED") {
          clearTimeout(watch);
          ready = true;
          attempt = 0;
          sub("presence", "/topic/presence");
          sub("inbox", "/topic/users/" + user.publicId + "/conversations");
          if (active) sub("chat", "/topic/chat/" + active);
          onState("Connected");
        } else if (cmd === "ERROR") ws.close();
        else if (cmd === "MESSAGE") {
          const dest = lines
            .find((l) => l.startsWith("destination:"))
            ?.slice(12);
          try {
            onEvent(dest, JSON.parse(message.slice(index + 2)));
          } catch (error) {
            console.error(error);
          }
        }
      }
    };
    ws.onclose = () => {
      if (stopped || socket !== ws) return;
      clearTimeout(watch);
      ready = false;
      onState("Reconnecting…");
      retry = setTimeout(open, Math.min(30000, 750 * 2 ** attempt++));
    };
  }
  function resume() {
    if (!stopped && !ready && socket.readyState === WebSocket.CLOSED) open();
  }
  function pause() {
    socket.close();
  }
  window.addEventListener("offline", pause);
  window.addEventListener("online", resume);
  open();
  return {
    typing(typing) {
      if (ready && active && socket.readyState === 1)
        frame(
          "SEND",
          {
            destination: "/app/chat.typing",
            "content-type": "application/json",
          },
          JSON.stringify({ conversationId: active, typing }),
        );
    },
    select(id) {
      if (ready && socket.readyState === 1 && active)
        frame("UNSUBSCRIBE", { id: "chat" });
      active = id;
      if (ready && socket.readyState === 1 && id)
        sub("chat", "/topic/chat/" + id);
    },
    close() {
      stopped = true;
      window.removeEventListener("offline", pause);
      clearTimeout(watch);
      clearTimeout(retry);
      window.removeEventListener("online", resume);
      socket.close();
    },
  };
}
