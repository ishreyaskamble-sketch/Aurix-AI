/* ==========================================
   AURIX AI — COMPLETE FRONTEND JAVASCRIPT
   VERSION 4 — CHAT + IMAGE + HISTORY
========================================== */

// YOUR EXISTING BACKEND
const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";

// STORAGE
const STORAGE_KEY = "aurix_ai_v4_chats";
const ACTIVE_KEY = "aurix_ai_v4_active";

// ELEMENTS
const $ = (selector) => document.querySelector(selector);
const byId = (id) => document.getElementById(id);

const sidebar = byId("sidebar");
const newChatBtn = byId("newChat");
const historyContainer = byId("history");
const menuButton = byId("menuButton");
const mobileMenu = byId("mobileMenu");
const clearButton = byId("clearButton");

const chatArea = byId("chatArea");
const welcome = byId("welcome");
const messages = byId("messages");

const messageInput = byId("messageInput");
const sendButton = byId("sendButton");
const imageButton = byId("imageButton");
const voiceButton = byId("voiceButton");
const documentButton = byId("documentButton");
const documentInput = byId("documentInput");

let chats = loadChats();
let activeChatId = localStorage.getItem(ACTIVE_KEY);
let isGenerating = false;
let attachedDocument = "";

// HELPERS
function createId() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);
}

function loadChats() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveChats() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
}

function getActiveChat() {
  return chats.find(chat => chat.id === activeChatId);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatText(text) {
  return escapeHTML(text)
    .replace(/```([\s\S]*?)```/g, "<pre><code>$1</code></pre>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
}

// CHAT MANAGEMENT
function createNewChat() {
  const chat = {
    id: createId(),
    title: "New conversation",
    messages: [],
    createdAt: Date.now()
  };

  chats.unshift(chat);
  activeChatId = chat.id;

  localStorage.setItem(ACTIVE_KEY, activeChatId);
  saveChats();

  renderChat();
  renderHistory();
  closeMobileSidebar();
}

function deleteChat(id) {
  chats = chats.filter(chat => chat.id !== id);

  if (activeChatId === id) {
    activeChatId = chats.length ? chats[0].id : null;
  }

  if (activeChatId) {
    localStorage.setItem(ACTIVE_KEY, activeChatId);
  } else {
    localStorage.removeItem(ACTIVE_KEY);
  }

  saveChats();
  renderChat();
  renderHistory();
}

function selectChat(id) {
  activeChatId = id;
  localStorage.setItem(ACTIVE_KEY, id);

  renderChat();
  renderHistory();
  closeMobileSidebar();
}

function renderHistory() {
  if (!historyContainer) return;

  historyContainer.innerHTML = "";

  chats.forEach(chat => {
    const item = document.createElement("div");
    item.className = "history-item";
    item.style.display = "flex";
    item.style.alignItems = "center";
    item.style.justifyContent = "space-between";
    item.style.gap = "8px";

    const title = document.createElement("span");
    title.textContent = chat.title || "New conversation";
    title.style.flex = "1";
    title.style.overflow = "hidden";
    title.style.textOverflow = "ellipsis";
    title.style.cursor = "pointer";

    title.addEventListener("click", () => selectChat(chat.id));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.title = "Delete conversation";
    remove.style.border = "0";
    remove.style.background = "transparent";
    remove.style.color = "#999";
    remove.style.cursor = "pointer";
    remove.style.fontSize = "17px";

    remove.addEventListener("click", event => {
      event.stopPropagation();
      deleteChat(chat.id);
    });

    item.append(title, remove);

    if (chat.id === activeChatId) {
      item.style.background = "#eeeaff";
      item.style.color = "#7759e8";
    }

    historyContainer.appendChild(item);
  });
}

function renderChat() {
  const chat = getActiveChat();

  if (messages) messages.innerHTML = "";

  if (!chat || chat.messages.length === 0) {
    if (welcome) welcome.style.display = "block";
    if (messages) messages.style.display = "none";
    return;
  }

  if (welcome) welcome.style.display = "none";
  if (messages) messages.style.display = "flex";

  chat.messages.forEach((message, index) => {
    addMessageToScreen(
      message.role,
      message.content,
      index
    );
  });
}

function addMessageToScreen(role, content, index = -1) {
  if (!messages) return;

  const wrapper = document.createElement("div");
  wrapper.className = `message ${role === "user" ? "user" : "assistant"}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "Y" : "A";

  const contentBox = document.createElement("div");
  contentBox.className = "message-content";

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.innerHTML = formatText(content);

  contentBox.appendChild(bubble);

  if (role === "assistant") {
    const actions = document.createElement("div");
    actions.className = "message-actions";

    const copy = document.createElement("button");
    copy.textContent = "Copy";
    copy.onclick = () => copyText(content);

    const read = document.createElement("button");
    read.textContent = "Read aloud";
    read.onclick = () => readAloud(content);

    const regenerate = document.createElement("button");
    regenerate.textContent = "Regenerate";
    regenerate.onclick = () => regenerateResponse(index);

    actions.append(copy, read, regenerate);
    contentBox.appendChild(actions);
  }

  wrapper.append(avatar, contentBox);
  messages.appendChild(wrapper);

  messages.scrollTop = messages.scrollHeight;
}

function showTyping() {
  if (!messages) return;

  const typing = document.createElement("div");
  typing.className = "message assistant";
  typing.id = "typingIndicator";

  typing.innerHTML = `
    <div class="message-avatar">A</div>
    <div class="message-content">
      <div class="message-bubble typing">
        <span></span><span></span><span></span>
      </div>
    </div>
  `;

  messages.appendChild(typing);
  messages.scrollTop = messages.scrollHeight;
}

function removeTyping() {
  byId("typingIndicator")?.remove();
}

// SEND MESSAGE
async function sendMessage(customText = null) {
  if (isGenerating) return;

  const text = (customText ?? messageInput?.value ?? "").trim();

  if (!text && !attachedDocument) return;

  if (!getActiveChat()) createNewChat();

  const chat = getActiveChat();
  const finalMessage = attachedDocument
    ? `${text}\n\nUploaded document content:\n${attachedDocument}`
    : text;

  attachedDocument = "";

  if (messageInput) messageInput.value = "";

  chat.messages.push({
    role: "user",
    content: finalMessage
  });

  if (chat.messages.length === 1) {
    chat.title = text.slice(0, 35) || "Document conversation";
  }

  saveChats();
  renderHistory();

  if (welcome) welcome.style.display = "none";
  if (messages) messages.style.display = "flex";

  addMessageToScreen("user", finalMessage);

  isGenerating = true;
  if (sendButton) sendButton.disabled = true;

  showTyping();

  try {
    const response = await fetch(`${API_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: finalMessage,
        history: chat.messages.slice(-12)
      })
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();

    const reply =
      data.reply ||
      data.response ||
      data.message ||
      data.text ||
      data.result;

    if (!reply) {
      throw new Error("The AI returned an empty response.");
    }

    chat.messages.push({
      role: "assistant",
      content: String(reply)
    });

    saveChats();

    removeTyping();
    addMessageToScreen("assistant", String(reply));

  } catch (error) {
    console.error("AURIX Chat Error:", error);

    removeTyping();

    const errorMessage =
      "I couldn't connect to the AI right now. Please try again in a moment.";

    chat.messages.push({
      role: "assistant",
      content: errorMessage
    });

    saveChats();
    addMessageToScreen("assistant", errorMessage);

  } finally {
    isGenerating = false;
    if (sendButton) sendButton.disabled = false;
    messageInput?.focus();
  }
}

// REGENERATE RESPONSE
async function regenerateResponse(index) {
  const chat = getActiveChat();
  if (!chat || isGenerating) return;

  const userMessage = [...chat.messages]
    .slice(0, index)
    .reverse()
    .find(message => message.role === "user");

  if (!userMessage) return;

  chat.messages = chat.messages.slice(0, index);
  saveChats();
  renderChat();

  if (messageInput) messageInput.value = userMessage.content;

  await sendMessage(userMessage.content);
}

// IMAGE GENERATOR
async function generateImage(prompt) {
  if (!prompt.trim()) return;

  if (!getActiveChat()) createNewChat();

  const chat = getActiveChat();

  chat.messages.push({
    role: "user",
    content: `Generate an image: ${prompt}`
  });

  saveChats();
  renderChat();

  isGenerating = true;
  if (sendButton) sendButton.disabled = true;

  showTyping();

  try {
    const response = await fetch(`${API_URL}/image`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ prompt })
    });

    if (!response.ok) {
      throw new Error(`Image server error: ${response.status}`);
    }

    const data = await response.json();

    const imageUrl =
      data.image ||
      data.url ||
      data.imageUrl ||
      data.result;

    if (!imageUrl) {
      throw new Error("No image was returned.");
    }

    const message = "Your image has been generated!";

    chat.messages.push({
      role: "assistant",
      content: message
    });

    saveChats();
    removeTyping();
    addMessageToScreen("assistant", message);

    if (typeof imageUrl === "string" &&
        imageUrl.startsWith("data:image/")) {
      const image = document.createElement("img");
      image.src = imageUrl;
      image.alt = "AI generated image";
      image.style.maxWidth = "100%";
      image.style.borderRadius = "14px";
      messages?.appendChild(image);
    }

  } catch (error) {
    console.error("Image generation error:", error);
    removeTyping();

    addMessageToScreen(
      "assistant",
      "Image generation failed. Please try another prompt."
    );

  } finally {
    isGenerating = false;
    if (sendButton) sendButton.disabled = false;
  }
}

// COPY
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    alert("Copied!");
  } catch {
    alert("Copy was unavailable in this browser.");
  }
}

// READ ALOUD
function readAloud(text) {
  if (!("speechSynthesis" in window)) {
    alert("Read aloud is not supported in this browser.");
    return;
  }

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "en-IN";
  speech.rate = 1;

  window.speechSynthesis.speak(speech);
}

// VOICE INPUT
function startVoiceInput() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Voice input is not supported in this browser.");
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "en-IN";
  recognition.interimResults = false;

  recognition.onresult = event => {
    const transcript = event.results[0][0].transcript;

    if (messageInput) {
      messageInput.value +=
        (messageInput.value ? " " : "") + transcript;
    }
  };

  recognition.onerror = () => {
    alert("Voice input could not start. Check microphone permission.");
  };

  recognition.start();
}

// DOCUMENT UPLOAD
function setupDocumentUpload() {
  if (!documentInput) return;

  documentInput.addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("Please choose a document smaller than 2 MB.");
      documentInput.value = "";
      return;
    }

    const allowed = [
      "text/plain",
      "text/markdown",
      "text/csv"
    ];

    if (!allowed.includes(file.type) &&
        !file.name.match(/\.(txt|md|csv)$/i)) {
      alert("This version supports TXT, MD and CSV files.");
      documentInput.value = "";
      return;
    }

    try {
      attachedDocument = await file.text();
      if (messageInput) {
        messageInput.placeholder =
          `Attached: ${file.name}. Ask a question...`;
      }
    } catch {
      alert("Could not read this document.");
    }

    documentInput.value = "";
  });
}

// MOBILE SIDEBAR
function openMobileSidebar() {
  sidebar?.classList.add("open");
  mobileMenu?.classList.add("active");
}

function closeMobileSidebar() {
  sidebar?.classList.remove("open");
  mobileMenu?.classList.remove("active");
}

// EVENT LISTENERS
newChatBtn?.addEventListener("click", createNewChat);

sendButton?.addEventListener("click", () => sendMessage());

messageInput?.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

imageButton?.addEventListener("click", () => {
  const prompt = messageInput?.value.trim();

  if (!prompt) {
    alert("Enter an image description first.");
    messageInput?.focus();
    return;
  }

  messageInput.value = "";
  generateImage(prompt);
});

voiceButton?.addEventListener("click", startVoiceInput);

documentButton?.addEventListener("click", () => {
  documentInput?.click();
});

menuButton?.addEventListener("click", openMobileSidebar);
mobileMenu?.addEventListener("click", closeMobileSidebar);

clearButton?.addEventListener("click", () => {
  if (!activeChatId) return;

  if (confirm("Delete this conversation?")) {
    deleteChat(activeChatId);
  }
});

setupDocumentUpload();

// STARTUP
if (!getActiveChat() && chats.length > 0) {
  activeChatId = chats[0].id;
}

if (activeChatId) {
  localStorage.setItem(ACTIVE_KEY, activeChatId);
} else {
  localStorage.removeItem(ACTIVE_KEY);
}

renderHistory();
renderChat();

console.log("AURIX AI V4 initialized successfully.");
