(() => {
  const socket = io();
  const messagesEl = document.getElementById("messages");
  const input = document.getElementById("messageInput");
  const sendButton = document.getElementById("sendButton");
  const form = document.getElementById("composer");
  const status = document.getElementById("status");
  const count = document.getElementById("charCount");
  let myName = "";
  let historyLoaded = false;
  let pendingMessages = [];

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function setConnected(connected) {
    input.disabled = !connected;
    sendButton.disabled = !connected;
    status.textContent = connected ? "أنت متصل بالغرفة العامة." : "انقطع الاتصال. جارٍ إعادة المحاولة...";
  }
  function addMessage(message) {
    const empty = document.getElementById("emptyState");
    if (empty) empty.remove();
    const item = document.createElement("article");
    item.className = "message" + (message.name === myName ? " mine" : "");
    const meta = document.createElement("div");
    meta.className = "message-meta";
    const name = document.createElement("strong");
    name.textContent = message.name;
    const time = document.createElement("time");
    const date = new Date(message.time);
    time.textContent = date.toLocaleTimeString("ar-IQ", {hour:"2-digit",minute:"2-digit"});
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = message.text;
    meta.append(name, time);
    item.append(meta, bubble);
    messagesEl.appendChild(item);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  socket.on("connect", () => setConnected(true));
  socket.on("disconnect", () => setConnected(false));
  socket.on("welcome", data => {
    myName = data.nickname;
    document.getElementById("nickname").textContent = myName;
    messagesEl.replaceChildren();
    historyLoaded = false;
    pendingMessages = [];
    const empty = document.createElement("div");
    empty.id = "emptyState";
    empty.className = "empty-state";
    empty.innerHTML = '<div class="empty-symbol">✧</div><strong>أهلاً بك ' + escapeHtml(myName) + '</strong><span>يتم تحميل سجل المحادثة في الخلفية...</span>';
    messagesEl.appendChild(empty);
  });

  socket.on("history", data => {
    messagesEl.replaceChildren();
    const history = Array.isArray(data.history) ? data.history : [];
    if (!history.length && !pendingMessages.length) {
      const empty = document.createElement("div");
      empty.id = "emptyState";
      empty.className = "empty-state";
      empty.innerHTML = '<div class="empty-symbol">✧</div><strong>ابدأ المحادثة</strong><span>كن أول من يرسل رسالة في الغرفة.</span>';
      messagesEl.appendChild(empty);
    } else {
      history.forEach(addMessage);
    }
    historyLoaded = true;
    pendingMessages.forEach(addMessage);
    pendingMessages = [];
  });

  socket.on("new-message", message => {
    if (!historyLoaded) pendingMessages.push(message);
    else addMessage(message);
  });
  socket.on("online", data => document.getElementById("onlineCount").textContent = data.count);
  socket.on("notice", data => { status.textContent = data.text; });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value || !socket.connected) return;
    socket.emit("send-message", value);
    input.value = "";
    count.textContent = "0 / 700";
    input.focus();
  });
  input.addEventListener("input", () => count.textContent = `${input.value.length} / 700`);
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
})();