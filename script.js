/* ==========================================
   AURIX AI — FRONTEND JAVASCRIPT
   V3 + DELETE CHAT + GITHUB STUDIO
========================================== */

const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";
const GITHUB_API = "https://api.github.com";

// ==========================================
// HTML ELEMENTS
// ==========================================

const sidebar = document.getElementById("sidebar");
const newChatButton = document.getElementById("newChat");
const historyElement = document.getElementById("history");
const menuButton = document.getElementById("menuButton");
const mobileMenu = document.getElementById("mobileMenu");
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

const composerWrap = document.querySelector(".composer-wrap");

// ==========================================
// GITHUB STUDIO ELEMENTS
// ==========================================

const githubStudioButton = document.getElementById("githubStudioButton");
const githubStudio = document.getElementById("githubStudio");
const githubBackButton = document.getElementById("githubBackButton");

const githubSearchForm = document.getElementById("githubSearchForm");
const githubSearchInput = document.getElementById("githubSearchInput");
const githubSearchButton = document.getElementById("githubSearchButton");
const githubSearchStatus = document.getElementById("githubSearchStatus");
const githubResultsCount = document.getElementById("githubResultsCount");
const githubResults = document.getElementById("githubResults");

const githubRepositoryPanel = document.getElementById("githubRepositoryPanel");
const githubRepositoryName = document.getElementById("githubRepositoryName");
const githubRepositoryDescription = document.getElementById("githubRepositoryDescription");
const githubOpenRepository = document.getElementById("githubOpenRepository");

const githubStars = document.getElementById("githubStars");
const githubForks = document.getElementById("githubForks");
const githubLanguage = document.getElementById("githubLanguage");

const githubCurrentPath = document.getElementById("githubCurrentPath");
const githubFileList = document.getElementById("githubFileList");

const githubSelectedFile = document.getElementById("githubSelectedFile");
const githubCopyCode = document.getElementById("githubCopyCode");
const githubCodeContent = document.getElementById("githubCodeContent");
const githubAskAI = document.getElementById("githubAskAI");

// ==========================================
// APP STATE
// ==========================================

let messages = [];
let currentChatId = createId();

let imageMode = false;
let isLoading = false;
let recognition = null;

const STORAGE_KEY = "aurix_ai_chats_v2";

// GitHub state
let selectedRepository = null;
let selectedFileContent = "";
let selectedFileName = "";
let currentGitHubPath = "";
let githubRequestLoading = false;

// ==========================================
// UTILITIES
// ==========================================

function createId() {
  return Date.now().toString() +
    Math.random().toString(36).slice(2, 8);
}

function scrollToBottom() {
  if (!chatArea) return;
  chatArea.scrollTop = chatArea.scrollHeight;
}

function setConnectionStatus(text, online = false) {
  if (!connectionStatus) return;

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

  if (sendButton) {
    sendButton.disabled = loading;
    sendButton.textContent = loading ? "…" : "↑";
  }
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
// RENDER CHAT HISTORY
// ==========================================

function renderHistory() {
  if (!historyElement) return;

  historyElement.innerHTML = "";

  const chats = getSavedChats();

  chats.forEach(chat => {
    const item = document.createElement("div");
    item.className = "history-item";

    if (chat.id === currentChatId) {
      item.classList.add("active");
    }

    const title = document.createElement("span");
    title.className = "history-title";
    title.textContent = chat.title || "New conversation";

    const deleteButton = document.createElement("button");

    deleteButton.className = "history-delete";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.title = "Delete conversation";
    deleteButton.setAttribute(
      "aria-label",
      "Delete conversation"
    );

    deleteButton.addEventListener("click", event => {
      event.stopPropagation();
      deleteChat(chat.id);
    });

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

  closeGitHubStudio();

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
  closeGitHubStudio();

  messages = [];
  currentChatId = createId();

  messagesElement.innerHTML = "";
  welcome.style.display = "flex";

  messageInput.value = "";
  messageInput.placeholder = "Ask AURIX anything...";

  setImageMode(false);
  renderHistory();

  closeMobileSidebar();
  messageInput.focus();
}

// ==========================================
// DISPLAY MESSAGES
// ==========================================

function addMessage(role, content, save = true) {
  welcome.style.display = "none";

  const message = document.createElement("div");
  message.className = "message " + role;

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
    copy.type = "button";

    copy.addEventListener("click", () => {
      copyText(content, copy);
    });

    const speak = document.createElement("button");
    speak.textContent = "Read aloud";
    speak.type = "button";

    speak.addEventListener("click", () => {
      speakText(content);
    });

    const regenerate = document.createElement("button");
    regenerate.textContent = "Regenerate";
    regenerate.type = "button";

    regenerate.addEventListener("click", regenerateResponse);

    actions.append(copy, speak, regenerate);
    contentBox.appendChild(actions);
  }

  message.appendChild(contentBox);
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

  typing.className = "message assistant";
  typing.id = "aurixTyping";

  const content = document.createElement("div");
  content.className = "message-content";

  const dots = document.createElement("div");
  dots.className = "typing-indicator";

  for (let i = 0; i < 3; i++) {
    dots.appendChild(document.createElement("span"));
  }

  content.appendChild(dots);
  typing.appendChild(content);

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
// REGENERATE RESPONSE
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

  addMessage("user", "Create an image: " + prompt, false);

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

    const content = document.createElement("div");
    content.className = "message-content";

    const caption = document.createElement("p");
    caption.textContent = "Your generated image:";

    const image = document.createElement("img");
    image.className = "message-image";
    image.alt = prompt;

    image.src = data.image.startsWith("data:")
      ? data.image
      : "data:" + (data.mimeType || "image/png") +
        ";base64," + data.image;

    content.append(caption, image);
    message.appendChild(content);

    messagesElement.appendChild(message);
    scrollToBottom();

    messages.push({
      role: "assistant",
      content: "[Image generated: " + prompt + "]"
    });

    saveChat();

  } catch (error) {
    removeTyping();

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

  imageButton.innerHTML = enabled
    ? "◈ <span>Image ON</span>"
    : "◈ <span>Image</span>";

  messageInput.placeholder = enabled
    ? "Describe the image you want AURIX to create..."
    : "Ask AURIX anything...";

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

  voiceButton.classList.add("active");
  voiceButton.innerHTML = "🎙 <span>Listening...</span>";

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
    voiceButton.classList.remove("active");
    voiceButton.innerHTML = "🎙 <span>Voice</span>";
  };

  try {
    recognition.start();
  } catch (error) {
    recognition = null;
    voiceButton.classList.remove("active");
    voiceButton.innerHTML = "🎙 <span>Voice</span>";
  }
});

// ==========================================
// DOCUMENT UPLOAD
// ==========================================

documentButton.addEventListener("click", () => {
  documentInput.click();
});

documentInput.addEventListener("change", async () => {
  const file = documentInput.files?.[0];

  if (!file) return;

  if (!/\.(txt|md|csv)$/i.test(file.name)) {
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
      file.name + "\n\n" + content;

    messageInput.focus();

  } catch {
    alert("Could not read the selected document.");
  }

  documentInput.value = "";
});
/* ==========================================
   AURIX AI — PART 3
   GITHUB STUDIO + EVENTS + STARTUP
========================================== */

// GITHUB STUDIO ELEMENTS
const githubStudio = document.getElementById("githubStudio");
const githubBackButton = document.getElementById("githubBackButton");
const githubSearchForm = document.getElementById("githubSearchForm");
const githubSearchInput = document.getElementById("githubSearchInput");
const githubSearchStatus = document.getElementById("githubSearchStatus");
const githubResultsCount = document.getElementById("githubResultsCount");
const githubResults = document.getElementById("githubResults");

const githubRepositoryPanel = document.getElementById("githubRepositoryPanel");
const githubRepositoryName = document.getElementById("githubRepositoryName");
const githubRepositoryDescription = document.getElementById("githubRepositoryDescription");
const githubOpenRepository = document.getElementById("githubOpenRepository");
const githubStars = document.getElementById("githubStars");
const githubForks = document.getElementById("githubForks");
const githubLanguage = document.getElementById("githubLanguage");
const githubCurrentPath = document.getElementById("githubCurrentPath");
const githubFileList = document.getElementById("githubFileList");
const githubSelectedFile = document.getElementById("githubSelectedFile");
const githubCopyCode = document.getElementById("githubCopyCode");
const githubCodeContent = document.getElementById("githubCodeContent");
const githubAskAI = document.getElementById("githubAskAI");

let selectedGitHubRepository = null;
let selectedGitHubFile = null;
let githubRepositoryFiles = [];

// MOBILE MENU
const mobileMenuButton = document.getElementById("mobileMenu");

// Show GitHub status
function setGitHubStatus(message) {
  if (githubSearchStatus) {
    githubSearchStatus.textContent = message;
  }
}

// Open GitHub Studio
function openGitHubStudio() {
  if (!githubStudio) return;

  githubStudio.hidden = false;
  if (chatArea) chatArea.hidden = true;

  document.body.classList.add("github-studio-open");
  closeMobileSidebar();
}

// Close GitHub Studio
function closeGitHubStudio() {
  if (!githubStudio) return;

  githubStudio.hidden = true;
  if (chatArea) chatArea.hidden = false;

  document.body.classList.remove("github-studio-open");
}

// Fetch public GitHub API data
async function githubFetch(endpoint) {
  const response = await fetch(
    `https://api.github.com${endpoint}`,
    {
      headers: {
        Accept: "application/vnd.github+json"
      }
    }
  );

  if (!response.ok) {
    if (response.status === 403 || response.status === 429) {
      throw new Error("GitHub rate limit reached. Please try again later.");
    }

    if (response.status === 404) {
      throw new Error("GitHub repository or file not found.");
    }

    throw new Error("GitHub request failed.");
  }

  return response.json();
}

// Search GitHub repositories
async function searchGitHubRepositories(query) {
  if (!githubResults || !query.trim()) return;

  githubResults.innerHTML = "";
  if (githubRepositoryPanel) githubRepositoryPanel.hidden = true;

  setGitHubStatus("Searching GitHub...");
  if (githubResultsCount) githubResultsCount.textContent = "";

  try {
    const data = await githubFetch(
      `/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=12`
    );

    const repositories = data.items || [];

    setGitHubStatus(
      repositories.length
        ? "Search completed."
        : "No repositories found."
    );

    if (githubResultsCount) {
      githubResultsCount.textContent =
        `${repositories.length} repositories found`;
    }

    repositories.forEach(repository => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "github-result-card";

      const name = document.createElement("strong");
      name.textContent = repository.full_name;

      const description = document.createElement("p");
      description.textContent =
        repository.description || "No description available.";

      const details = document.createElement("span");
      details.textContent =
        `★ ${repository.stargazers_count} · ${repository.language || "Unknown language"}`;

      card.append(name, description, details);

      card.addEventListener("click", () => {
        openGitHubRepository(repository);
      });

      githubResults.appendChild(card);
    });
  } catch (error) {
    setGitHubStatus(error.message);
  }
}

// Open repository details
async function openGitHubRepository(repository) {
  selectedGitHubRepository = repository;
  selectedGitHubFile = null;
  githubRepositoryFiles = [];

  if (githubRepositoryPanel) {
    githubRepositoryPanel.hidden = false;
  }

  if (githubRepositoryName) {
    githubRepositoryName.textContent = repository.full_name;
  }

  if (githubRepositoryDescription) {
    githubRepositoryDescription.textContent =
      repository.description || "No description available.";
  }

  if (githubOpenRepository) {
    githubOpenRepository.href = repository.html_url;
  }

  if (githubStars) {
    githubStars.textContent = `★ ${repository.stargazers_count}`;
  }

  if (githubForks) {
    githubForks.textContent = `⑂ ${repository.forks_count}`;
  }

  if (githubLanguage) {
    githubLanguage.textContent = repository.language || "Unknown";
  }

  if (githubCurrentPath) githubCurrentPath.textContent = "/";
  if (githubFileList) githubFileList.innerHTML = "";
  if (githubCodeContent) {
    githubCodeContent.textContent = "Select a file to view its contents.";
  }

  await loadGitHubFiles("");
}

// Load repository files
async function loadGitHubFiles(path) {
  if (!selectedGitHubRepository || !githubFileList) return;

  githubFileList.innerHTML = "";
  setGitHubStatus("Loading repository files...");

  try {
    const { owner, name } = selectedGitHubRepository;

    const endpoint =
      `/repos/${owner.login}/${name}/contents/${path}`;

    const files = await githubFetch(endpoint);

    if (!Array.isArray(files)) {
      throw new Error("This path is not a folder.");
    }

    githubRepositoryFiles = files;

    if (githubCurrentPath) {
      githubCurrentPath.textContent = `/${path}`;
    }

    files.forEach(file => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "github-file-item";

      const icon = file.type === "dir" ? "📁" : "📄";
      item.textContent = `${icon} ${file.name}`;

      item.addEventListener("click", () => {
        if (file.type === "dir") {
          loadGitHubFiles(file.path);
        } else {
          openGitHubFile(file);
        }
      });

      githubFileList.appendChild(item);
    });

    setGitHubStatus("Repository files loaded.");
  } catch (error) {
    setGitHubStatus(error.message);
  }
}

// Open a file from the repository
async function openGitHubFile(file) {
  if (!selectedGitHubRepository) return;

  selectedGitHubFile = file;

  if (githubSelectedFile) {
    githubSelectedFile.textContent = file.name;
  }

  if (githubCodeContent) {
    githubCodeContent.textContent = "Loading file...";
  }

  try {
    const { owner, name } = selectedGitHubRepository;

    const data = await githubFetch(
      `/repos/${owner.login}/${name}/contents/${encodeURIComponent(file.path)
        .split("%2F").join("/")}`
    );

    if (data.encoding !== "base64" || !data.content) {
      throw new Error("This file format cannot be displayed.");
    }

    const decoded = decodeURIComponent(
      Array.from(
        Uint8Array.from(
          atob(data.content.replace(/\s/g, "")),
          character => character.charCodeAt(0)
        )
      )
        .map(byte => "%" + byte.charCodeAt(0).toString(16).padStart(2, "0"))
        .join("")
    );

    if (githubCodeContent) {
      githubCodeContent.textContent = decoded;
    }

    setGitHubStatus("File opened.");
  } catch (error) {
    if (githubCodeContent) {
      githubCodeContent.textContent = error.message;
    }
  }
}

// Copy displayed source code
if (githubCopyCode) {
  githubCopyCode.addEventListener("click", async () => {
    const code = githubCodeContent?.textContent || "";

    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);
      githubCopyCode.textContent = "Copied!";

      setTimeout(() => {
        githubCopyCode.textContent = "Copy code";
      }, 1500);
    } catch {
      setGitHubStatus("Could not copy code. Select and copy it manually.");
    }
  });
}

// Ask AURIX about the selected GitHub file
if (githubAskAI) {
  githubAskAI.addEventListener("click", () => {
    const code = githubCodeContent?.textContent || "";

    if (!selectedGitHubFile || !code ||
        code === "Select a file to view its contents.") {
      setGitHubStatus("Open a code file first.");
      return;
    }

    closeGitHubStudio();

    if (messageInput) {
      messageInput.value =
        `Explain this GitHub file in simple terms:\n\nFile: ${selectedGitHubFile.name}\n\n${code.slice(0, 12000)}`;
      messageInput.focus();
    }
  });
}

// MOBILE SIDEBAR HELPERS
function closeMobileSidebar() {
  if (sidebar) sidebar.classList.remove("open");
  document.body.classList.remove("sidebar-open");
}

function toggleMobileSidebar() {
  if (!sidebar) return;

  sidebar.classList.toggle("open");
  document.body.classList.toggle(
    "sidebar-open",
    sidebar.classList.contains("open")
  );
}

// MAIN EVENT LISTENERS

if (newChatButton) {
  newChatButton.addEventListener("click", startNewChat);
}

if (sendButton) {
  sendButton.addEventListener("click", sendMessage);
}

if (messageInput) {
  messageInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });

  messageInput.addEventListener("input", () => {
    messageInput.style.height = "auto";
    messageInput.style.height =
      Math.min(messageInput.scrollHeight, 180) + "px";
  });
}

if (clearButton) {
  clearButton.addEventListener("click", startNewChat);
}

if (menuButton) {
  menuButton.addEventListener("click", toggleMobileSidebar);
}

if (mobileMenuButton) {
  mobileMenuButton.addEventListener("click", toggleMobileSidebar);
}

if (githubStudioButton) {
  githubStudioButton.addEventListener("click", openGitHubStudio);
}

if (githubBackButton) {
  githubBackButton.addEventListener("click", closeGitHubStudio);
}

if (githubSearchForm) {
  githubSearchForm.addEventListener("submit", event => {
    event.preventDefault();

    searchGitHubRepositories(
      githubSearchInput?.value.trim() || ""
    );
  });
}

// Prompt suggestion cards
document.querySelectorAll("[data-prompt]").forEach(button => {
  button.addEventListener("click", () => {
    const prompt = button.dataset.prompt || "";

    if (messageInput) {
      messageInput.value = prompt;
      messageInput.focus();
    }
  });
});

// Close mobile sidebar when selecting a chat
if (historyElement) {
  historyElement.addEventListener("click", event => {
    if (event.target.closest("button")) {
      closeMobileSidebar();
    }
  });
}

// STARTUP
async function initializeAurix() {
  renderHistory();
  await checkBackendStatus();

  if (chats.length > 0) {
    const latestChat = chats[0];
    loadChat(latestChat.id);
  } else {
    startNewChat();
  }

  console.log("AURIX AI initialized.");
}

initializeAurix();
