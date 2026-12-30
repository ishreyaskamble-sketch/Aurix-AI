/* ==========================================
   AURIX AI — MATCHED FRONTEND JAVASCRIPT
========================================== */

const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";
const STORAGE_KEY = "aurix_v4_conversations";

const $ = id => document.getElementById(id);

const sidebar = $("sidebar");
const overlay = $("mobileMenu");
const historyBox = $("history");
const welcome = $("welcome");
const messages = $("messages");
const input = $("messageInput");
const sendButton = $("sendButton");

let chats = loadChats();
let activeId = chats[0]?.id || null;
let busy = false;
let attachedText = "";

function loadChats() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveChats() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
}

function id() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function activeChat() {
  return chats.find(chat => chat.id === activeId);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[c]);
}

function formatMessage(value) {
  return escapeHTML(value)
    .replace(/```([\s\S]*?)```/g, "<pre><code>$1</code></pre>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
}

function createChat() {
  const chat = {
    id: id(),
    title: "New conversation",
    messages: []
  };

  chats.unshift(chat);
  activeId = chat.id;
  saveChats();
  renderAll();
  closeSidebar();
}

function deleteChat(chatId) {
  chats = chats.filter(chat => chat.id !== chatId);
  if (activeId === chatId) activeId = chats[0]?.id || null;
  saveChats();
  renderAll();
}

function renderHistory() {
  historyBox.innerHTML = "";

  chats.forEach(chat => {
    const row = document.createElement("div");
    row.className = "history-item" + (chat.id === activeId ? " active" : "");

    const title = document.createElement("span");
    title.className = "history-title";
    title.textContent = chat.title;
    title.onclick = () => {
      activeId = chat.id;
      renderAll();
      closeSidebar();
    };

    const remove = document.createElement("button");
    remove.className = "delete-history";
    remove.type = "button";
    remove.textContent = "×";
    remove.title = "Delete chat";
    remove.onclick = () => deleteChat(chat.id);

    row.append(title, remove);
    historyBox.appendChild(row);
  });
}

function renderAll() {
  renderHistory();
  renderChat();
}

function renderChat() {
  const chat = activeChat();
  messages.innerHTML = "";

  if (!chat || !chat.messages.length) {
    welcome.hidden = false;
    messages.hidden = true;
    return;
  }

  welcome.hidden = true;
  messages.hidden = false;

  chat.messages.forEach((message, index) => {
    addMessage(message.role, message.content, index);
  });
}

function addMessage(role, content, index = -1) {
  const row = document.createElement("div");
  row.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "Y" : "A";

  const contentBox = document.createElement("div");
  contentBox.className = "message-content";

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.innerHTML = formatMessage(content);

  contentBox.appendChild(bubble);

  if (role === "assistant") {
    const actions = document.createElement("div");
    actions.className = "message-actions";

    const copy = document.createElement("button");
    copy.textContent = "Copy";
    copy.onclick = () => navigator.clipboard.writeText(content)
      .then(() => setStatus("Copied"))
      .catch(() => setStatus("Copy unavailable"));

    const speak = document.createElement("button");
    speak.textContent = "Read aloud";
    speak.onclick = () => {
      if (!("speechSynthesis" in window)) return setStatus("Voice unavailable");
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(content));
    };

    const retry = document.createElement("button");
    retry.textContent = "Regenerate";
    retry.onclick = () => regenerate(index);

    actions.append(copy, speak, retry);
    contentBox.appendChild(actions);
  }

  row.append(avatar, contentBox);
  messages.appendChild(row);
  messages.scrollTop = messages.scrollHeight;
}

function setStatus(text) {
  $("connectionStatus").textContent = text;
}

function showTyping() {
  const row = document.createElement("div");
  row.className = "message assistant";
  row.id = "typing";

  row.innerHTML = `
    <div class="message-avatar">A</div>
    <div class="message-content">
      <div class="message-bubble typing-dots">
        <span></span><span></span><span></span>
      </div>
    </div>`;

  messages.appendChild(row);
  messages.scrollTop = messages.scrollHeight;
}

function removeTyping() {
  $("typing")?.remove();
}

async function requestChat(message, history) {
  const response = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history })
  });

  if (!response.ok) throw new Error(`Chat request failed (${response.status})`);

  const data = await response.json();
  const reply = data.reply ?? data.response ?? data.message ?? data.text;

  if (typeof reply !== "string" || !reply.trim()) {
    throw new Error("Unexpected chat response from the backend.");
  }

  return reply;
}

async function sendMessage(text = input.value) {
  if (busy) return;

  text = String(text || "").trim();
  if (!text && !attachedText) return;

  if (!activeChat()) createChat();

  const chat = activeChat();
  const finalText = attachedText
    ? `${text}\n\nDocument contents:\n${attachedText}`
    : text;

  attachedText = "";
  input.value = "";

  chat.messages.push({ role: "user", content: finalText });

  if (chat.messages.length === 1) {
    chat.title = (text || "Document conversation").slice(0, 32);
  }

  saveChats();
  renderAll();

  busy = true;
  sendButton.disabled = true;
  setStatus("Thinking...");
  showTyping();

  try {
    const history = chat.messages.slice(-12).map(item => ({
      role: item.role,
      content: item.content
    }));

    const reply = await requestChat(finalText, history);

    chat.messages.push({ role: "assistant", content: reply });
    saveChats();
    removeTyping();
    addMessage("assistant", reply, chat.messages.length - 1);
    renderHistory();
    setStatus("Ready");
  } catch (error) {
    console.error(error);
    removeTyping();
    addMessage("assistant", "I couldn't connect to AURIX right now. Please try again.");
    setStatus("Connection error");
  } finally {
    busy = false;
    sendButton.disabled = false;
    input.focus();
  }
}

async function regenerate(index) {
  const chat = activeChat();
  if (!chat || busy || index < 0) return;

  const previousUser = chat.messages
    .slice(0, index)
    .reverse()
    .find(item => item.role === "user");

  if (!previousUser) return;

  const prompt = previousUser.content;
  chat.messages = chat.messages.slice(0, index);
  saveChats();
  renderChat();
  await sendMessage(prompt);
}

/* IMAGE GENERATION */
async function generateImage() {
  const prompt = $("imagePrompt").value.trim();
  if (!prompt || busy) return;

  const preview = $("imagePreview");
  preview.textContent = "Generating your image...";
  busy = true;
  $("generateImage").disabled = true;

  try {
    const response = await fetch(`${API_URL}/image`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt })
    });

    if (!response.ok) throw new Error(`Image request failed (${response.status})`);

    const data = await response.json();
    const imageValue = data.image ?? data.imageUrl ?? data.url;

    if (typeof imageValue !== "string" || !imageValue) {
      throw new Error("Backend did not return a supported image field.");
    }

    const image = document.createElement("img");
    image.alt = "AURIX generated artwork";
    image.src = imageValue.startsWith("data:image/") || imageValue.startsWith("https://")
      ? imageValue
      : `data:image/png;base64,${imageValue}`;

    preview.replaceChildren(image);
    setStatus("Image ready");
  } catch (error) {
    console.error(error);
    preview.textContent = "Image generation failed. Check your backend response format.";
    setStatus("Image error");
  } finally {
    busy = false;
    $("generateImage").disabled = false;
  }
}

/* GAME MAKER */
async function generateGame() {
  const prompt = $("gamePrompt").value.trim();
  if (!prompt) return;

  $("gameStatus").textContent =
    "Game Maker needs a working game-generation endpoint on your Worker.";

  // No game endpoint is assumed here. Your existing Worker code
  // must be checked before connecting this feature.
}

/* VOICE INPUT */
function startVoice() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return setStatus("Voice input unsupported");

  const recognition = new Recognition();
  recognition.lang = "en-IN";
  recognition.onresult = event => {
    input.value += (input.value ? " " : "") + event.results[0][0].transcript;
    input.focus();
  };
  recognition.onerror = () => setStatus("Microphone unavailable");
  recognition.start();
}

/* DOCUMENT UPLOAD */
$("documentInput").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;

  if (file.size > 2 * 1024 * 1024) {
    alert("Choose a file smaller than 2 MB.");
    event.target.value = "";
    return;
  }

  if (!/\.(txt|md|csv)$/i.test(file.name)) {
    alert("This version supports TXT, MD and CSV files.");
    event.target.value = "";
    return;
  }

  attachedText = await file.text();
  input.placeholder = `Attached ${file.name} — ask a question...`;
  setStatus("Document attached");
  event.target.value = "";
});

/* PAGE NAVIGATION */
function showPage(name) {
  document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(button => button.classList.remove("active"));

  const page = $(`${name}Page`);
  if (page) page.classList.add("active");

  const nav = document.querySelector(`.nav-item[data-page="${name}"]`);
  nav?.classList.add("active");

  const titles = { chat: "AI Chat", image: "Image Generator", game: "Game Maker" };
  $("pageTitle").textContent = titles[name] || "AURIX AI";
  closeSidebar();
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.page) {
      showPage(button.dataset.page);
    } else if (button.dataset.prompt) {
      showPage("chat");
      input.value = button.dataset.prompt;
      sendMessage(button.dataset.prompt);
    }
  });
});

/* SIDEBAR */
function openSidebar() {
  sidebar.classList.add("open");
  overlay.classList.add("active");
}

function closeSidebar() {
  sidebar.classList.remove("open");
  overlay.classList.remove("active");
}

$("menuButton").addEventListener("click", openSidebar);
$("closeMenu").addEventListener("click", closeSidebar);
overlay.addEventListener("click", closeSidebar);

/* BUTTONS */
$("newChat").addEventListener("click", () => {
  showPage("chat");
  createChat();
});

$("sendButton").addEventListener("click", () => sendMessage());

input.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

$("clearButton").addEventListener("click", () => {
  const chat = activeChat();
  if (!chat) return;
  if (confirm("Delete this conversation?")) deleteChat(chat.id);
});

$("voiceButton").addEventListener("click", startVoice);
$("documentButton").addEventListener("click", () => $("documentInput").click());
$("generateImage").addEventListener("click", generateImage);
$("generateGame").addEventListener("click", generateGame);

/* START */
renderAll();
showPage("chat");
setStatus("Ready");
console.log("AURIX AI frontend loaded.");
