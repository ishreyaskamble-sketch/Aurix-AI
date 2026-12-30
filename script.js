/* =========================================
   AURIX AI — COMPLETE FRONTEND JAVASCRIPT
   Version: Premium V3
   Features:
   - AI Chat
   - Chat History
   - Delete Chats
   - Image Generation
   - Voice Input
   - Document Text Upload
   - GitHub Studio
========================================= */

const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";

// =========================================
// ELEMENTS
// =========================================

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

const githubStudioButton = document.getElementById("githubStudioButton");
const githubStudio = document.getElementById("githubStudio");
const githubBackButton = document.getElementById("githubBackButton");
const githubSearchForm = document.getElementById("githubSearchForm");
const githubSearchInput = document.getElementById("githubSearchInput");
const githubResults = document.getElementById("githubResults");
const githubRepositoryPanel = document.getElementById("githubRepositoryPanel");
const githubRepositoryName = document.getElementById("githubRepositoryName");
const githubRepositoryDescription = document.getElementById("githubRepositoryDescription");
const githubFileList = document.getElementById("githubFileList");
const githubCodeContent = document.getElementById("githubCodeContent");
const githubCopyCode = document.getElementById("githubCopyCode");
const githubAskAI = document.getElementById("githubAskAI");

// =========================================
// APP STATE
// =========================================

let chats = [];
let currentChatId = null;
let isGenerating = false;
let imageMode = false;
let lastUserPrompt = "";

const STORAGE_KEY = "aurix_ai_chats_v3";

// =========================================
// UTILITIES
// =========================================

function createId() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function setStatus(message, type = "ready") {
  if (!connectionStatus) return;

  connectionStatus.textContent = message;

  const colors = {
    ready: ["#20a779", "#eafaf3"],
    loading: ["#7057f5", "#eeeaff"],
    error: ["#e65b69", "#fff0f1"]
  };

  const selected = colors[type] || colors.ready;

  connectionStatus.style.color = selected[0];
  connectionStatus.style.background = selected[1];
}

function saveChats() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
}

function getCurrentChat() {
  return chats.find(chat => chat.id === currentChatId);
}

function scrollToBottom() {
  messagesElement.scrollTop = messagesElement.scrollHeight;
}

function showChatArea() {
  welcome.hidden = true;
  messagesElement.hidden = false;
}

function showWelcome() {
  welcome.hidden = false;
  messagesElement.hidden = true;
}

// =========================================
// LOAD AND SAVE HISTORY
// =========================================

function loadChats() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    chats = Array.isArray(saved) ? saved : [];
  } catch {
    chats = [];
  }

  if (chats.length > 0) {
    currentChatId = chats[0].id;
    renderHistory();
    loadChat(currentChatId);
  } else {
    startNewChat();
  }
}

function renderHistory() {
  historyElement.innerHTML = "";

  chats.forEach(chat => {
    const item = document.createElement("div");

    item.style.display = "flex";
    item.style.alignItems = "center";
    item.style.gap = "4px";

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.textContent = "▤ " + (chat.title || "New chat");
    openButton.className = chat.id === currentChatId ? "active" : "";
    openButton.style.flex = "1";
    openButton.style.minWidth = "0";
    openButton.style.overflow = "hidden";
    openButton.style.textOverflow = "ellipsis";
    openButton.style.whiteSpace = "nowrap";

    openButton.addEventListener("click", () => {
      loadChat(chat.id);
      sidebar.classList.remove("open");
    });

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.title = "Delete chat";
    deleteButton.style.width = "32px";
    deleteButton.style.flexShrink = "0";
    deleteButton.style.justifyContent = "center";
    deleteButton.style.padding = "7px";

    deleteButton.addEventListener("click", event => {
      event.stopPropagation();
      deleteChat(chat.id);
    });

    item.append(openButton, deleteButton);
    historyElement.appendChild(item);
  });
}

function createChat() {
  const chat = {
    id: createId(),
    title: "New chat",
    messages: [],
    createdAt: Date.now()
  };

  chats.unshift(chat);
  currentChatId = chat.id;

  saveChats();
  renderHistory();

  return chat;
}

function startNewChat() {
  createChat();
  messagesElement.innerHTML = "";
  showWelcome();
  renderHistory();
  messageInput.value = "";
  imageMode = false;
  setStatus("● Ready", "ready");
}

function loadChat(id) {
  const chat = chats.find(item => item.id === id);
  if (!chat) return;

  currentChatId = id;
  messagesElement.innerHTML = "";

  if (chat.messages.length === 0) {
    showWelcome();
  } else {
    showChatArea();

    chat.messages.forEach(message => {
      addMessage(message.role, message.content, false);
    });
  }

  renderHistory();
  scrollToBottom();
}

function deleteChat(id) {
  const chat = chats.find(item => item.id === id);
  if (!chat) return;

  const confirmed = confirm("Delete this conversation?");
  if (!confirmed) return;

  chats = chats.filter(item => item.id !== id);

  if (currentChatId === id) {
    currentChatId = null;
    messagesElement.innerHTML = "";

    if (chats.length > 0) {
      currentChatId = chats[0].id;
      loadChat(currentChatId);
    } else {
      startNewChat();
    }
  }

  saveChats();
  renderHistory();
}

function clearCurrentChat() {
  const chat = getCurrentChat();
  if (!chat || chat.messages.length === 0) return;

  if (!confirm("Clear messages in this conversation?")) return;

  chat.messages = [];
  chat.title = "New chat";

  saveChats();
  renderHistory();

  messagesElement.innerHTML = "";
  showWelcome();
}

// =========================================
// MESSAGE DISPLAY
// =========================================

function formatMessage(content) {
  let safe = escapeHTML(content);

  safe = safe.replace(
    /```([\s\S]*?)```/g,
    (_, code) => `<pre><code>${code.trim()}</code></pre>`
  );

  safe = safe.replace(
    /`([^`]+)`/g,
    "<code>$1</code>"
  );

  safe = safe.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  safe = safe.replace(/\*(.*?)\*/g, "<em>$1</em>");
  safe = safe.replace(/\n/g, "<br>");

  return safe;
}

function addMessage(role, content, save = true) {
  showChatArea();

  const message = document.createElement("div");
  message.className = `message ${role}`;

  const messageContent = document.createElement("div");
  messageContent.className = "message-content";
  messageContent.innerHTML = formatMessage(content);

  message.appendChild(messageContent);

  if (role === "assistant") {
    const actions = document.createElement("div");
    actions.className = "message-actions";

    const copyButton = document.createElement("button");
    copyButton.textContent = "Copy";
    copyButton.addEventListener("click", () => {
      navigator.clipboard.writeText(content).then(() => {
        copyButton.textContent = "Copied!";
        setTimeout(() => copyButton.textContent = "Copy", 1500);
      }).catch(() => alert("Unable to copy this message."));
    });

    actions.appendChild(copyButton);
    message.appendChild(actions);
  }

  messagesElement.appendChild(message);

  if (save) {
    const chat = getCurrentChat();

    if (chat) {
      chat.messages.push({ role, content });

      if (role === "user" && chat.title === "New chat") {
        chat.title = content.slice(0, 35) +
          (content.length > 35 ? "..." : "");
      }

      saveChats();
      renderHistory();
    }
  }

  scrollToBottom();
  return message;
}

// =========================================
// TYPING INDICATOR
// =========================================

function showTyping() {
  const typing = document.createElement("div");
  typing.className = "message assistant";
  typing.id = "aurixTyping";

  typing.innerHTML = `
    <div class="message-content typing-indicator">
      <span></span><span></span><span></span>
    </div>
  `;

  messagesElement.appendChild(typing);
  scrollToBottom();
}

function removeTyping() {
  document.getElementById("aurixTyping")?.remove();
}

// =========================================
// CHAT API
// =========================================

async function requestChat() {
  const chat = getCurrentChat();

  if (!chat) throw new Error("Chat not found.");

  const response = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messages: chat.messages.map(message => ({
        role: message.role,
        content: message.content
      }))
    })
  });

  if (!response.ok) {
    throw new Error(`Server error (${response.status}).`);
  }

  const data = await response.json();

  if (!data.reply) {
    throw new Error(data.error || "No response received from AI.");
  }

  return data.reply;
}

async function sendMessage() {
  const text = messageInput.value.trim();

  if (!text || isGenerating) return;

  if (!currentChatId) createChat();

  lastUserPrompt = text;
  messageInput.value = "";
  messageInput.style.height = "40px";

  if (imageMode) {
    imageMode = false;
    await generateImage(text);
    return;
  }

  addMessage("user", text);

  isGenerating = true;
  sendButton.disabled = true;
  setStatus("● Thinking...", "loading");
  showTyping();

  try {
    const reply = await requestChat();

    removeTyping();
    addMessage("assistant", reply);

    setStatus("● Ready", "ready");
  } catch (error) {
    removeTyping();

    addMessage(
      "assistant",
      `Sorry, something went wrong: ${error.message}\n\nPlease check your connection and try again.`
    );

    setStatus("● Error", "error");
  } finally {
    isGenerating = false;
    sendButton.disabled = false;
    messageInput.focus();
  }
}

// =========================================
// IMAGE GENERATION
// =========================================

async function generateImage(prompt) {
  if (isGenerating) return;

  if (!currentChatId) createChat();

  addMessage("user", "🎨 Generate image: " + prompt);

  isGenerating = true;
  sendButton.disabled = true;

  setStatus("● Creating image...", "loading");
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
      throw new Error(`Image server error (${response.status}).`);
    }

    const data = await response.json();

    removeTyping();

    if (!data.image) {
      throw new Error(data.error || "Image was not returned.");
    }

    const chat = getCurrentChat();

    let imageURL = data.image;

    if (!imageURL.startsWith("data:") &&
        !imageURL.startsWith("http://") &&
        !imageURL.startsWith("https://")) {
      const mimeType = data.mimeType || "image/png";
      imageURL = `data:${mimeType};base64,${imageURL}`;
    }

    const wrapper = document.createElement("div");
    wrapper.className = "message assistant";

    const content = document.createElement("div");
    content.className = "message-content";

    const heading = document.createElement("p");
    heading.textContent = "Your generated image:";

    const image = document.createElement("img");
    image.src = imageURL;
    image.alt = "AI generated image";
    image.className = "generated-image";

    content.append(heading, image);
    wrapper.appendChild(content);
    messagesElement.appendChild(wrapper);

    if (chat) {
      chat.messages.push({
        role: "assistant",
        content: "Generated image: " + prompt
      });

      saveChats();
    }

    scrollToBottom();
    setStatus("● Image ready", "ready");

  } catch (error) {
    removeTyping();

    addMessage(
      "assistant",
      "Image generation failed: " + error.message
    );

    setStatus("● Error", "error");
  } finally {
    isGenerating = false;
    sendButton.disabled = false;
  }
}

// =========================================
// VOICE INPUT
// =========================================

let recognition = null;

function startVoiceInput() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Voice input is not supported in this browser. Try Chrome.");
    return;
  }

  if (recognition) {
    recognition.stop();
    recognition = null;
    voiceButton.textContent = "🎙";
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "en-IN";
  recognition.continuous = false;
  recognition.interimResults = false;

  voiceButton.textContent = "⏹";

  recognition.onresult = event => {
    const transcript = event.results[0][0].transcript;
    messageInput.value +=
      (messageInput.value ? " " : "") + transcript;
    messageInput.focus();
  };

  recognition.onerror = () => {
    setStatus("● Voice unavailable", "error");
  };

  recognition.onend = () => {
    recognition = null;
    voiceButton.textContent = "🎙";
  };

  recognition.start();
}

// =========================================
// DOCUMENT TEXT UPLOAD
// =========================================

function handleDocumentUpload(file) {
  if (!file) return;

  if (file.size > 2 * 1024 * 1024) {
    alert("Please choose a file smaller than 2 MB.");
    return;
  }

  const supported = [
    "text/plain",
    "text/markdown"
  ];

  if (!supported.includes(file.type) &&
      !/\.(txt|md)$/i.test(file.name)) {
    alert("This version can read TXT and Markdown files. PDF and Word extraction are not enabled yet.");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    const content = String(reader.result || "");

    messageInput.value =
      `Please read and help me with this document: ${file.name}\n\n${content}`;

    messageInput.focus();
    messageInput.dispatchEvent(new Event("input"));
  };

  reader.onerror = () => {
    alert("Could not read this file.");
  };

  reader.readAsText(file);
}

// =========================================
// GITHUB STUDIO
// =========================================

let selectedRepository = null;
let selectedCode = "";

async function githubFetch(url) {
  const response = await fetch(url, {
    headers: {
      "Accept": "application/vnd.github+json"
    }
  });

  if (!response.ok) {
    throw new Error(`GitHub request failed (${response.status}).`);
  }

  return response.json();
}

async function searchGitHub(event) {
  event.preventDefault();

  const query = githubSearchInput.value.trim();
  if (!query) return;

  githubResults.innerHTML = "<p>Searching GitHub...</p>";
  githubRepositoryPanel.hidden = true;

  try {
    const data = await githubFetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&per_page=12`
    );

    githubResults.innerHTML = "";

    if (!data.items || data.items.length === 0) {
      githubResults.textContent = "No repositories found.";
      return;
    }

    data.items.forEach(repository => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "github-result-card";

      const title = document.createElement("strong");
      title.textContent = repository.full_name;

      const description = document.createElement("p");
      description.textContent =
        repository.description || "No description available.";

      const stats = document.createElement("span");
      stats.textContent =
        `★ ${repository.stargazers_count}  ·  ${repository.language || "Unknown language"}`;

      card.append(title, description, stats);

      card.addEventListener("click", () => {
        openGitHubRepository(repository);
      });

      githubResults.appendChild(card);
    });

  } catch (error) {
    githubResults.textContent = error.message;
  }
}

async function openGitHubRepository(repository) {
  selectedRepository = repository;

  githubRepositoryPanel.hidden = false;
  githubRepositoryName.textContent = repository.full_name;
  githubRepositoryDescription.textContent =
    repository.description || "No description available.";

  githubFileList.innerHTML = "<p>Loading repository files...</p>";
  githubCodeContent.textContent = "";

  try {
    const files = await githubFetch(
      `https://api.github.com/repos/${repository.owner.login}/${repository.name}/contents`
    );

    githubFileList.innerHTML = "";

    files.forEach(file => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "github-file-item";
      button.textContent =
        (file.type === "dir" ? "📁 " : "📄 ") + file.name;

      if (file.type === "file") {
        button.addEventListener("click", () => {
          openGitHubFile(file);
        });
      } else {
        button.disabled = true;
        button.title = "Folder browsing is not included in this version.";
      }

      githubFileList.appendChild(button);
    });

    githubRepositoryPanel.scrollIntoView({
      behavior: "smooth"
    });

  } catch (error) {
    githubFileList.textContent = error.message;
  }
}

async function openGitHubFile(file) {
  githubCodeContent.textContent = "Loading file...";

  try {
    const data = await githubFetch(file.url);

    if (!data.content) {
      throw new Error("This file has no readable content.");
    }

    const binary = atob(data.content.replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, character =>
      character.charCodeAt(0)
    );

    selectedCode = new TextDecoder().decode(bytes);
    githubCodeContent.textContent = selectedCode;

  } catch (error) {
    githubCodeContent.textContent = error.message;
    selectedCode = "";
  }
}

async function copyGitHubCode() {
  if (!selectedCode) {
    alert("Open a code file first.");
    return;
  }

  try {
    await navigator.clipboard.writeText(selectedCode);
    githubCopyCode.textContent = "Copied!";

    setTimeout(() => {
      githubCopyCode.textContent = "Copy code";
    }, 1500);
  } catch {
    alert("Could not copy code.");
  }
}

function askAIAboutCode() {
  if (!selectedCode) {
    alert("Open a code file first.");
    return;
  }

  const prompt =
    "Explain this GitHub code in simple terms:\n\n" +
    selectedCode.slice(0, 12000);

  closeGitHubStudio();
  messageInput.value = prompt;
  messageInput.focus();
}

// =========================================
// GITHUB STUDIO NAVIGATION
// =========================================

function openGitHubStudio() {
  chatArea.hidden = true;
  githubStudio.hidden = false;
  sidebar.classList.remove("open");
}

function closeGitHubStudio() {
  githubStudio.hidden = true;
  chatArea.hidden = false;
}

// =========================================
// EVENT LISTENERS
// =========================================

newChatButton.addEventListener("click", startNewChat);

sendButton.addEventListener("click", sendMessage);

messageInput.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

messageInput.addEventListener("input", () => {
  messageInput.style.height = "40px";
  messageInput.style.height =
    Math.min(messageInput.scrollHeight, 180) + "px";
});

clearButton.addEventListener("click", clearCurrentChat);

menuButton.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

imageButton.addEventListener("click", () => {
  imageMode = !imageMode;

  imageButton.style.color = imageMode
    ? "var(--primary)"
    : "";

  imageButton.style.background = imageMode
    ? "var(--primary-light)"
    : "";

  messageInput.placeholder = imageMode
    ? "Describe the image you want to create..."
    : "Message AURIX AI...";
});

voiceButton.addEventListener("click", startVoiceInput);

documentButton.addEventListener("click", () => {
  documentInput.click();
});

documentInput.addEventListener("change", event => {
  handleDocumentUpload(event.target.files[0]);
  documentInput.value = "";
});

document.getElementById("welcome").addEventListener("click", event => {
  const button = event.target.closest(".suggestion-card");
  if (!button) return;

  messageInput.value = button.dataset.prompt || "";
  sendMessage();
});

githubStudioButton.addEventListener("click", openGitHubStudio);

githubBackButton.addEventListener("click", closeGitHubStudio);

githubSearchForm.addEventListener("submit", searchGitHub);

githubCopyCode.addEventListener("click", copyGitHubCode);

githubAskAI.addEventListener("click", askAIAboutCode);

// =========================================
// INITIALIZE
// =========================================

function initializeAurix() {
  loadChats();
  setStatus("● Ready", "ready");
}

initializeAurix();
