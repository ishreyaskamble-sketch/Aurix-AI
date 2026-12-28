// ========================================
// AURIX AI - FRONTEND JAVASCRIPT
// ========================================

const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";

const chatArea = document.getElementById("chatArea");
const messagesContainer = document.getElementById("messages");
const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const welcomeScreen = document.getElementById("welcomeScreen");
const newChatButton = document.getElementById("newChatButton");
const clearButton = document.getElementById("clearButton");
const imageButton = document.getElementById("imageButton");
const voiceButton = document.getElementById("voiceButton");
const documentButton = document.getElementById("documentButton");
const fileInput = document.getElementById("fileInput");
const historyList = document.getElementById("historyList");
const menuButton = document.getElementById("menuButton");
const sidebar = document.getElementById("sidebar");

let messages = [];
let currentChatId = Date.now().toString();
let imageMode = false;
let isLoading = false;
let lastUserMessage = "";

// ========================================
// CHAT STORAGE
// ========================================

function saveChat() {
  const chats = JSON.parse(localStorage.getItem("aurix_chats") || "[]");

  const existingIndex = chats.findIndex(
    chat => chat.id === currentChatId
  );

  const chat = {
    id: currentChatId,
    title: messages.find(m => m.role === "user")?.content?.slice(0, 40) || "New Chat",
    messages: messages,
    updatedAt: Date.now()
  };

  if (existingIndex >= 0) {
    chats[existingIndex] = chat;
  } else if (messages.length > 0) {
    chats.unshift(chat);
  }

  localStorage.setItem("aurix_chats", JSON.stringify(chats.slice(0, 40)));
  renderHistory();
}

function renderHistory() {
  if (!historyList) return;

  const chats = JSON.parse(localStorage.getItem("aurix_chats") || "[]");
  historyList.innerHTML = "";

  chats.forEach(chat => {
    const item = document.createElement("div");
    item.className = "history-item";
    item.textContent = chat.title || "New Chat";

    if (chat.id === currentChatId) {
      item.classList.add("active");
    }

    item.addEventListener("click", () => loadChat(chat.id));
    historyList.appendChild(item);
  });
}

function loadChat(id) {
  const chats = JSON.parse(localStorage.getItem("aurix_chats") || "[]");
  const chat = chats.find(item => item.id === id);

  if (!chat) return;

  currentChatId = chat.id;
  messages = chat.messages || [];

  messagesContainer.innerHTML = "";
  showChat();

  messages.forEach(message => {
    addMessage(message.role, message.content, false);
  });

  renderHistory();
  closeSidebarOnMobile();
}

function startNewChat() {
  messages = [];
  currentChatId = Date.now().toString();
  messagesContainer.innerHTML = "";

  if (welcomeScreen) welcomeScreen.style.display = "block";

  imageMode = false;
  updateImageButton();
  renderHistory();
  closeSidebarOnMobile();
}

function showChat() {
  if (welcomeScreen) welcomeScreen.style.display = "none";
}

// ========================================
// DISPLAY MESSAGES
// ========================================

function addMessage(role, content, save = true) {
  showChat();

  const message = document.createElement("div");
  message.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "YOU" : "A";

  const contentWrapper = document.createElement("div");
  contentWrapper.className = "message-content";

  const bubble = document.createElement("div");
  bubble.className = "message-bubble";
  bubble.textContent = content;

  contentWrapper.appendChild(bubble);

  if (role === "assistant") {
    const actions = document.createElement("div");
    actions.className = "message-actions";

    const copyButton = makeActionButton("Copy", () => {
      copyText(content);
    });

    const speakButton = makeActionButton("Read aloud", () => {
      speakText(content);
    });

    const regenerateButton = makeActionButton("Regenerate", () => {
      regenerateResponse();
    });

    actions.append(copyButton, speakButton, regenerateButton);
    contentWrapper.appendChild(actions);
  }

  message.append(avatar, contentWrapper);
  messagesContainer.appendChild(message);

  if (chatArea) {
    chatArea.scrollTop = chatArea.scrollHeight;
  }

  if (save) saveChat();

  return message;
}

function makeActionButton(label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.addEventListener("click", action);
  return button;
}

function showTyping() {
  const element = document.createElement("div");
  element.className = "message";
  element.id = "typingIndicator";

  element.innerHTML = `
    <div class="message-avatar">A</div>
    <div class="message-content">
      <div class="typing">
        <span></span><span></span><span></span>
      </div>
    </div>
  `;

  messagesContainer.appendChild(element);

  if (chatArea) {
    chatArea.scrollTop = chatArea.scrollHeight;
  }
}

function removeTyping() {
  document.getElementById("typingIndicator")?.remove();
}

// ========================================
// SEND MESSAGE
// ========================================

async function sendMessage() {
  if (isLoading) return;

  const text = messageInput.value.trim();
  if (!text && !imageMode) return;

  if (imageMode && !text) {
    alert("Please describe the image you want to create.");
    return;
  }

  lastUserMessage = text;
  imageMode = false;
  updateImageButton();

  messageInput.value = "";
  messageInput.style.height = "auto";

  messages.push({
    role: "user",
    content: text
  });

  addMessage("user", text, false);

  isLoading = true;
  sendButton.disabled = true;
  showTyping();

  try {
    if (text && lastUserMessage && window.__aurixImageRequest) {
      // Reserved for image mode; normal chat is handled below.
    }

    const response = await fetch(`${API_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messages: messages.map(message => ({
          role: message.role,
          content: message.content
        }))
      })
    });

    const data = await response.json();

    if (!response.ok || !data.reply) {
      throw new Error(
        data.error || data.message || "The AI provider did not return a reply."
      );
    }

    removeTyping();

    messages.push({
      role: "assistant",
      content: data.reply
    });

    addMessage("assistant", data.reply, false);
    saveChat();

  } catch (error) {
    removeTyping();

    const errorText = `I couldn't complete that request. ${error.message}`;

    messages.push({
      role: "assistant",
      content: errorText
    });

    addMessage("assistant", errorText, false);
    saveChat();

  } finally {
    isLoading = false;
    sendButton.disabled = false;
    messageInput.focus();
  }
}

// ========================================
// IMAGE GENERATION
// ========================================

async function generateImage(prompt) {
  if (isLoading) return;

  isLoading = true;
  sendButton.disabled = true;

  showTyping();

  try {
    const response = await fetch(`${API_URL}/image`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ prompt })
    });

    const data = await response.json();

    if (!response.ok || !data.image) {
      throw new Error(data.error || "Image generation failed.");
    }

    removeTyping();
    showChat();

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

    const mimeType = data.mimeType || "image/png";
    image.src = `data:${mimeType};base64,${data.image}`;
    image.alt = prompt;

    content.append(bubble, image);
    message.append(avatar, content);
    messagesContainer.appendChild(message);

  } catch (error) {
    removeTyping();
    addMessage("assistant", `Image generation failed: ${error.message}`);
  } finally {
    isLoading = false;
    sendButton.disabled = false;
  }
}

// ========================================
// IMAGE BUTTON
// ========================================

function updateImageButton() {
  if (!imageButton) return;

  imageButton.classList.toggle("active", imageMode);
  imageButton.textContent = imageMode ? "Image mode ON" : "Image";
}

imageButton?.addEventListener("click", () => {
  imageMode = !imageMode;
  updateImageButton();

  messageInput.placeholder = imageMode
    ? "Describe the image you want AURIX to create..."
    : "Message AURIX AI...";

  messageInput.focus();
});

// ========================================
// SEND BUTTON AND ENTER KEY
// ========================================

sendButton?.addEventListener("click", () => {
  const text = messageInput.value.trim();

  if (imageMode && text) {
    messageInput.value = "";
    imageMode = false;
    updateImageButton();
    messageInput.placeholder = "Message AURIX AI...";
    generateImage(text);
  } else {
    sendMessage();
  }
});

messageInput?.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendButton.click();
  }
});

messageInput?.addEventListener("input", () => {
  messageInput.style.height = "auto";
  messageInput.style.height =
    Math.min(messageInput.scrollHeight, 160) + "px";
});

// ========================================
// VOICE INPUT
// ========================================

voiceButton?.addEventListener("click", () => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Voice input is not supported in this browser. Try Chrome.");
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.interimResults = false;
  recognition.continuous = false;

  voiceButton.classList.add("active");
  voiceButton.textContent = "Listening...";

  recognition.onresult = event => {
    const transcript = event.results[0][0].transcript;
    messageInput.value = (
      messageInput.value + " " + transcript
    ).trim();
  };

  recognition.onerror = () => {
    alert("Microphone error. Check your browser microphone permission.");
  };

  recognition.onend = () => {
    voiceButton.classList.remove("active");
    voiceButton.textContent = "Voice";
  };

  recognition.start();
});

// ========================================
// DOCUMENT UPLOAD
// Supports TXT, MD and CSV files
// ========================================

documentButton?.addEventListener("click", () => {
  fileInput?.click();
});

fileInput?.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) return;

  const allowed = /\.(txt|md|csv)$/i.test(file.name);

  if (!allowed) {
    alert("Currently supported: TXT, MD and CSV files.");
    fileInput.value = "";
    return;
  }

  if (file.size > 1024 * 1024) {
    alert("Please upload a document smaller than 1 MB.");
    fileInput.value = "";
    return;
  }

  try {
    const content = await file.text();

    messageInput.value =
      `Please read and help me with this document: ${file.name}\n\n${content}`;

    messageInput.focus();

  } catch (error) {
    alert("Could not read this document.");
  }

  fileInput.value = "";
});

// ========================================
// COPY AND READ ALOUD
// ========================================

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    alert("Copied!");
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
    alert("Copied!");
  }
}

function speakText(text) {
  if (!("speechSynthesis" in window)) {
    alert("Read aloud is not supported in this browser.");
    return;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-IN";
  utterance.rate = 1;

  window.speechSynthesis.speak(utterance);
}

// ========================================
// REGENERATE RESPONSE
// ========================================

async function regenerateResponse() {
  if (isLoading) return;

  const lastAssistantIndex = messages.map(m => m.role).lastIndexOf("assistant");

  if (lastAssistantIndex === -1) return;

  messages = messages.slice(0, lastAssistantIndex);

  messagesContainer.innerHTML = "";

  messages.forEach(message => {
    addMessage(message.role, message.content, false);
  });

  const lastMessage = messages[messages.length - 1];

  if (!lastMessage || lastMessage.role !== "user") {
    return;
  }

  isLoading = true;
  sendButton.disabled = true;
  showTyping();

  try {
    const response = await fetch(`${API_URL}/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messages: messages.map(message => ({
          role: message.role,
          content: message.content
        }))
      })
    });

    const data = await response.json();

    if (!response.ok || !data.reply) {
      throw new Error(data.error || "Regeneration failed.");
    }

    removeTyping();

    messages.push({
      role: "assistant",
      content: data.reply
    });

    addMessage("assistant", data.reply, false);
    saveChat();

  } catch (error) {
    removeTyping();
    addMessage("assistant", `Regeneration failed: ${error.message}`);
  } finally {
    isLoading = false;
    sendButton.disabled = false;
  }
}

// ========================================
// NEW CHAT AND CLEAR CHAT
// ========================================

newChatButton?.addEventListener("click", startNewChat);

clearButton?.addEventListener("click", () => {
  if (!messages.length) return;

  if (confirm("Clear this conversation?")) {
    startNewChat();
  }
});

// ========================================
// SIDEBAR MOBILE MENU
// ========================================

menuButton?.addEventListener("click", () => {
  sidebar?.classList.toggle("open");
});

function closeSidebarOnMobile() {
  if (window.innerWidth <= 760) {
    sidebar?.classList.remove("open");
  }
}

// ========================================
// SUGGESTION BUTTONS
// ========================================

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    messageInput.value = button.textContent.trim();
    sendMessage();
  });
});

// ========================================
// STARTUP
// ========================================

renderHistory();
updateImageButton();
