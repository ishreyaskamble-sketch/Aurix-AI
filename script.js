/* ==========================================
   AURIX AI — COMPLETE FRONTEND JAVASCRIPT
   VERSION: V2 + DELETE CHAT
========================================== */

const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";

// HTML ELEMENTS
const sidebar = document.getElementById("sidebar");
const newChatButton = document.getElementById("newChat");
const historyElement = document.getElementById("history");
const menuButton = document.getElementById("menuButton");
const clearButton = document.getElementById("clearButton");
const connectionStatus = document.getElementById("connectionStatus");

const chatArea = document.getElementById("chatArea");
const welcome = document.getElementById("welcome");
const messagesElement = document.getElementById("messages");

const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");

const imageButton = document.getElementById("imageButton");
const voiceButton = document.getElementById("voiceButton");
const documentButton = document.getElementById("documentButton");
const documentInput = document.getElementById("documentInput");
const modeLabel = document.getElementById("modeLabel");

// APP STATE
let messages = [];
let currentChatId = createId();
let imageMode = false;
let isLoading = false;
let recognition = null;

const STORAGE_KEY = "aurix_ai_chats_v2";

// ==========================================
// UTILITIES
// ==========================================

function createId() {
  return Date.now().toString() +
    Math.random().toString(36).slice(2, 8);
}

function scrollToBottom() {
  chatArea.scrollTop = chatArea.scrollHeight;
}

function setConnectionStatus(text, online = false) {
  connectionStatus.textContent = text;

  const dot = document.querySelector(".connection .online-dot");

  if (dot) {
    dot.style.background = online ? "#20c982" : "#f0a33a";
    dot.style.boxShadow = online
      ? "0 0 0 4px #20c98220"
      : "0 0 0 4px #f0a33a20";
  }
}

function setLoading(loading) {
  isLoading = loading;
  sendButton.disabled = loading;
  sendButton.textContent = loading ? "…" : "↑";
}

// ==========================================
// BACKEND CONNECTION CHECK
// ==========================================

async function checkBackend() {
  setConnectionStatus("Connecting...");

  try {
    const response = await fetch(API_URL, {
      method: "GET",
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Backend returned HTTP " + response.status);
    }

    const data = await response.json();

    if (data.success && data.status === "online") {
      setConnectionStatus("Connected", true);
    } else {
      setConnectionStatus("Backend unavailable");
    }
  } catch (error) {
    console.error("AURIX connection error:", error);
    setConnectionStatus("Connection failed");
  }
}

// ==========================================
// LOCAL CHAT STORAGE
// ==========================================

function getSavedChats() {
  try {
    const chats = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    return Array.isArray(chats) ? chats : [];
  } catch (error) {
    console.error("Could not read saved chats:", error);
    return [];
  }
}

function saveChat() {
  if (messages.length === 0) return;

  const chats = getSavedChats();

  const firstUserMessage = messages.find(
    item => item.role === "user"
  );

  const title = firstUserMessage
    ? firstUserMessage.content.slice(0, 42)
    : "New conversation";

  const chat = {
    id: currentChatId,
    title,
    messages,
    updatedAt: Date.now()
  };

  const index = chats.findIndex(
    item => item.id === currentChatId
  );

  if (index >= 0) {
    chats[index] = chat;
  } else {
    chats.unshift(chat);
  }

  chats.sort((a, b) => b.updatedAt - a.updatedAt);

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(chats.slice(0, 40))
    );
  } catch (error) {
    console.error("Could not save chat:", error);
  }

  renderHistory();
}

// ==========================================
// RENDER CHAT HISTORY + DELETE BUTTON
// ==========================================

function renderHistory() {
  historyElement.innerHTML = "";

  const chats = getSavedChats();

  chats.forEach(chat => {
    const item = document.createElement("div");

    item.className = "history-item";

    if (chat.id === currentChatId) {
      item.classList.add("active");
    }

    // Chat title
    const title = document.createElement("span");
    title.className = "history-title";
    title.textContent = chat.title || "New conversation";

    // Delete button
    const deleteButton = document.createElement("button");

    deleteButton.className = "history-delete";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.title = "Delete conversation";
    deleteButton.setAttribute(
      "aria-label",
      "Delete conversation"
    );

    // Delete selected conversation
    deleteButton.addEventListener("click", event => {
      event.stopPropagation();
      deleteChat(chat.id);
    });

    // Open selected conversation
    item.addEventListener("click", () => {
      loadChat(chat.id);
    });

    item.append(title, deleteButton);
    historyElement.appendChild(item);
  });
}

// ==========================================
// DELETE CHAT
// ==========================================

function deleteChat(chatId) {
  const chats = getSavedChats();

  const chat = chats.find(
    item => item.id === chatId
  );

  if (!chat) return;

  const confirmed = confirm(
    'Are you sure you want to delete "' +
    (chat.title || "New conversation") +
    '"?\n\nThis action cannot be undone.'
  );

  if (!confirmed) return;

  // Remove only the selected conversation
  const updatedChats = chats.filter(
    item => item.id !== chatId
  );

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updatedChats)
    );
  } catch (error) {
    console.error("Could not delete chat:", error);
    alert("Unable to delete this conversation.");
    return;
  }

  // If the deleted chat is currently open,
  // start a fresh conversation.
  if (currentChatId === chatId) {
    startNewChat();
  } else {
    renderHistory();
  }

  console.log("AURIX: Conversation deleted.");
}

// ==========================================
// LOAD CHAT
// ==========================================

function loadChat(id) {
  const chat = getSavedChats().find(
    item => item.id === id
  );

  if (!chat) return;

  currentChatId = chat.id;
  messages = chat.messages || [];

  messagesElement.innerHTML = "";
  welcome.style.display = "none";

  messages.forEach(message => {
    addMessage(message.role, message.content, false);
  });

  renderHistory();
  closeMobileSidebar();
  scrollToBottom();
}

// ==========================================
// NEW CHAT
// ==========================================

function startNewChat() {
  messages = [];
  currentChatId = createId();

  messagesElement.innerHTML = "";
  welcome.style.display = "block";

  messageInput.value = "";
  messageInput.placeholder = "Message AURIX...";

  setImageMode(false);
  renderHistory();

  closeMobileSidebar();
  messageInput.focus();
}

// ==========================================
// MESSAGE DISPLAY
// ==========================================

function addMessage(role, content, save = true) {
  welcome.style.display = "none";

  const message = document.createElement("div");
  message.className = "message " + role;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "YOU" : "A";

  const contentBox = document.createElement("div");
  contentBox.className = "message-content";

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.textContent = content;

  contentBox.appendChild(bubble);

  if (role === "assistant") {
    const actions = document.createElement("div");
    actions.className = "message-actions";

    const copy = document.createElement("button");
    copy.textContent = "Copy";
    copy.addEventListener("click", () => {
      copyText(content, copy);
    });

    const speak = document.createElement("button");
    speak.textContent = "Read aloud";
    speak.addEventListener("click", () => {
      speakText(content);
    });

    const regenerate = document.createElement("button");
    regenerate.textContent = "Regenerate";
    regenerate.addEventListener("click", regenerateResponse);

    actions.append(copy, speak, regenerate);
    contentBox.appendChild(actions);
  }

  message.append(avatar, contentBox);
  messagesElement.appendChild(message);

  scrollToBottom();

  if (save) saveChat();

  return message;
}

// ==========================================
// TYPING INDICATOR
// ==========================================

function showTyping() {
  const typing = document.createElement("div");

  typing.className = "message";
  typing.id = "aurixTyping";

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = "A";

  const content = document.createElement("div");
  content.className = "message-content";

  const dots = document.createElement("div");
  dots.className = "typing";

  for (let i = 0; i < 3; i++) {
    dots.appendChild(document.createElement("span"));
  }

  content.appendChild(dots);
  typing.append(avatar, content);

  messagesElement.appendChild(typing);
  scrollToBottom();
}

function removeTyping() {
  document.getElementById("aurixTyping")?.remove();
}

// ==========================================
// CHAT API
// ==========================================

async function requestChat(history) {
  const response = await fetch(API_URL + "/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messages: history.map(item => ({
        role: item.role,
        content: item.content
      }))
    })
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok || !data.reply) {
    const details = data.failures
      ?.map(item => item.provider + ": " + item.error)
      .join("\n");

    throw new Error(
      details || data.error || "The AI request failed."
    );
  }

  if (data.provider) {
    console.log("AURIX provider:", data.provider);
  }

  return data.reply;
}

// ==========================================
// SEND MESSAGE
// ==========================================

async function sendMessage() {
  if (isLoading) return;

  const text = messageInput.value.trim();

  if (!text) return;

  if (imageMode) {
    messageInput.value = "";
    setImageMode(false);
    await generateImage(text);
    return;
  }

  messageInput.value = "";
  messageInput.style.height = "auto";

  messages.push({
    role: "user",
    content: text
  });

  addMessage("user", text, false);

  setLoading(true);
  showTyping();

  try {
    const reply = await requestChat(messages);

    removeTyping();

    messages.push({
      role: "assistant",
      content: reply
    });

    addMessage("assistant", reply, false);
    saveChat();

  } catch (error) {
    removeTyping();

    console.error("Chat error:", error);

    const errorMessage =
      "AURIX couldn't complete your request.\n\n" +
      error.message;

    messages.push({
      role: "assistant",
      content: errorMessage
    });

    addMessage("assistant", errorMessage, false);
    saveChat();

  } finally {
    setLoading(false);
    messageInput.focus();
  }
}

// ==========================================
// REGENERATE LAST RESPONSE
// ==========================================

async function regenerateResponse() {
  if (isLoading || messages.length < 2) return;

  const lastAssistant = messages[messages.length - 1];

  if (lastAssistant.role !== "assistant") return;

  messages.pop();

  messagesElement.innerHTML = "";

  welcome.style.display = "none";

  messages.forEach(item => {
    addMessage(item.role, item.content, false);
  });

  setLoading(true);
  showTyping();

  try {
    const reply = await requestChat(messages);

    removeTyping();

    messages.push({
      role: "assistant",
      content: reply
    });

    addMessage("assistant", reply, false);
    saveChat();

  } catch (error) {
    removeTyping();

    const errorMessage =
      "Regeneration failed: " + error.message;

    messages.push({
      role: "assistant",
      content: errorMessage
    });

    addMessage("assistant", errorMessage, false);
    saveChat();

  } finally {
    setLoading(false);
  }
}

// ==========================================
// IMAGE GENERATION
// ==========================================

async function generateImage(prompt) {
  if (isLoading) return;

  setLoading(true);

  messages.push({
    role: "user",
    content: "Create an image: " + prompt
  });

  addMessage(
    "user",
    "Create an image: " + prompt,
    false
  );

  showTyping();

  try {
    const response = await fetch(API_URL + "/image", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ prompt })
    });

    const data = await response.json();

    if (!response.ok || !data.image) {
      throw new Error(
        data.error || "Image generation failed."
      );
    }

    removeTyping();

    const message = document.createElement("div");
    message.className = "message assistant";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = "A";

    const content = document.createElement("div");
    content.className = "message-content";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.textContent = "Your generated image:";

    const image = document.createElement("img");
    image.className = "message-image";
    image.alt = prompt;

    if (data.image.startsWith("data:")) {
      image.src = data.image;
    } else {
      image.src =
        "data:" + (data.mimeType || "image/png") +
        ";base64," + data.image;
    }

    content.append(bubble, image);
    message.append(avatar, content);

    messagesElement.appendChild(message);
    scrollToBottom();

    messages.push({
      role: "assistant",
      content: "[Image generated: " + prompt + "]"
    });

    saveChat();

  } catch (error) {
    removeTyping();

    console.error("Image error:", error);

    const errorMessage =
      "Image generation failed: " + error.message;

    messages.push({
      role: "assistant",
      content: errorMessage
    });

    addMessage("assistant", errorMessage, false);
    saveChat();

  } finally {
    setLoading(false);
  }
}

// ==========================================
// IMAGE MODE
// ==========================================

function setImageMode(enabled) {
  imageMode = enabled;

  imageButton.classList.toggle("active", enabled);

  imageButton.textContent = enabled
    ? "◈ Image ON"
    : "◈ Image";

  messageInput.placeholder = enabled
    ? "Describe the image you want AURIX to create..."
    : "Message AURIX...";

  modeLabel.textContent = enabled
    ? "IMAGE GENERATION"
    : "AI CHAT";
}

imageButton.addEventListener("click", () => {
  setImageMode(!imageMode);
  messageInput.focus();
});

// ==========================================
// VOICE INPUT
// ==========================================

voiceButton.addEventListener("click", () => {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Voice input is not supported here. Try Chrome.");
    return;
  }

  if (recognition) {
    recognition.stop();
    return;
  }

  recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.interimResults = false;
  recognition.continuous = false;

  voiceButton.textContent = "Listening...";
  voiceButton.classList.add("active");

  recognition.onresult = event => {
    const transcript = event.results[0][0].transcript;

    messageInput.value = (
      messageInput.value + " " + transcript
    ).trim();

    messageInput.focus();
  };

  recognition.onerror = event => {
    console.error("Voice input error:", event.error);
  };

  recognition.onend = () => {
    recognition = null;
    voiceButton.textContent = "🎙 Voice";
    voiceButton.classList.remove("active");
  };

  try {
    recognition.start();
  } catch (error) {
    recognition = null;
    voiceButton.textContent = "🎙 Voice";
    voiceButton.classList.remove("active");
  }
});

// ==========================================
// DOCUMENT UPLOAD
// TXT, MD AND CSV
// ==========================================

documentButton.addEventListener("click", () => {
  documentInput.click();
});

documentInput.addEventListener("change", async () => {
  const file = documentInput.files?.[0];

  if (!file) return;

  const allowed = /\.(txt|md|csv)$/i.test(file.name);

  if (!allowed) {
    alert("Supported files: TXT, MD and CSV.");
    documentInput.value = "";
    return;
  }

  if (file.size > 1024 * 1024) {
    alert("Please select a file smaller than 1 MB.");
    documentInput.value = "";
    return;
  }

  try {
    const content = await file.text();

    messageInput.value =
      "Please read and analyse this document: " +
      file.name +
      "\n\n" +
      content;

    messageInput.focus();

  } catch (error) {
    alert("Could not read the selected document.");
  }

  documentInput.value = "";
});

// ==========================================
// COPY RESPONSE
// ==========================================

async function copyText(text, button) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const temporary = document.createElement("textarea");

    temporary.value = text;
    document.body.appendChild(temporary);

    temporary.select();
    document.execCommand("copy");

    temporary.remove();
  }

  const oldText = button.textContent;
  button.textContent = "Copied!";

  setTimeout(() => {
    button.textContent = oldText;
  }, 1500);
}

// ==========================================
// READ ALOUD
// ==========================================

function speakText(text) {
  if (!window.speechSynthesis) {
    alert("Read aloud is not supported in this browser.");
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  utterance.lang = "en-IN";
  utterance.rate = 1;

  window.speechSynthesis.speak(utterance);
}

// ==========================================
// BUTTON EVENTS
// ==========================================

sendButton.addEventListener("click", sendMessage);

messageInput.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

messageInput.addEventListener("input", () => {
  messageInput.style.height = "auto";

  messageInput.style.height =
    Math.min(messageInput.scrollHeight, 150) + "px";
});

newChatButton.addEventListener("click", startNewChat);

// Clear button starts a new chat.
// It does not delete saved conversations.
clearButton.addEventListener("click", startNewChat);

menuButton.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

function closeMobileSidebar() {
  if (window.innerWidth <= 760) {
    sidebar.classList.remove("open");
  }
}

// ==========================================
// SUGGESTION BUTTONS
// ==========================================

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    const prompt = button.dataset.prompt;

    if (!prompt) return;

    messageInput.value = prompt;
    sendMessage();
  });
});

// ==========================================
// START AURIX
// ==========================================

renderHistory();
checkBackend();

console.log("AURIX AI frontend loaded successfully.");
