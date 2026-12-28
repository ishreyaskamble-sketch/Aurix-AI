/* =========================================
   AURIX AI — COMPLETE JAVASCRIPT
   ========================================= */

// 1. YOUR CLOUDFLARE WORKER URL
// Replace this with your actual Worker URL.
const WORKER_URL = "PASTE_YOUR_CLOUDFLARE_WORKER_URL_HERE";

// 2. APP SETTINGS
const STORAGE_KEY = "aurix_ai_data_v1";

let conversations = [];
let currentChatId = null;
let imageMode = false;
let isGenerating = false;

// 3. ELEMENTS
const promptInput = document.getElementById("prompt");
const sendBtn = document.getElementById("sendBtn");
const messagesEl = document.getElementById("messages");
const welcomeEl = document.getElementById("welcome");
const historyEl = document.getElementById("history");

const imageModeBtn = document.getElementById("imageModeBtn");
const modeLabel = document.getElementById("modeLabel");

const settingsModal = document.getElementById("settingsModal");
const displayNameInput = document.getElementById("displayName");
const themeSelect = document.getElementById("themeSelect");

// 4. STORAGE
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    conversations,
    currentChatId,
    displayName: displayNameInput.value,
    theme: themeSelect.value
  }));
}

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (!saved) return;

    conversations = Array.isArray(saved.conversations)
      ? saved.conversations
      : [];

    currentChatId = saved.currentChatId || null;

    displayNameInput.value = saved.displayName || "";
    themeSelect.value = saved.theme || "dark";

    applyTheme(saved.theme || "dark");
  } catch (error) {
    console.error("Could not load saved data:", error);
  }
}

// 5. CHAT MANAGEMENT
function createChat() {
  const chat = {
    id: Date.now().toString(),
    title: "New conversation",
    messages: []
  };

  conversations.unshift(chat);
  currentChatId = chat.id;

  saveData();
  renderHistory();
  renderMessages();
}

function getCurrentChat() {
  return conversations.find(chat => chat.id === currentChatId);
}

function newChat() {
  createChat();
}

function renderHistory() {
  historyEl.innerHTML = "";

  if (!conversations.length) {
    historyEl.innerHTML =
      '<p class="empty-history">Your conversations will appear here.</p>';
    return;
  }

  conversations.forEach(chat => {
    const button = document.createElement("button");
    button.className = "history-item";

    if (chat.id === currentChatId) {
      button.classList.add("active");
    }

    button.textContent = chat.title;

    button.addEventListener("click", () => {
      currentChatId = chat.id;
      saveData();
      renderHistory();
      renderMessages();
    });

    historyEl.appendChild(button);
  });
}

// 6. SAFE MESSAGE DISPLAY
function addMessage(role, content) {
  const wrapper = document.createElement("div");
  wrapper.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "YOU" : "A";

  const body = document.createElement("div");
  body.className = "message-content";

  const text = document.createElement("div");
  text.className = "message-text";
  text.textContent = content;

  body.appendChild(text);
  wrapper.appendChild(avatar);
  wrapper.appendChild(body);

  messagesEl.appendChild(wrapper);
  messagesEl.scrollTop = messagesEl.scrollHeight;

  return wrapper;
}

function renderMessages() {
  messagesEl.innerHTML = "";

  const chat = getCurrentChat();

  if (!chat || !chat.messages.length) {
    welcomeEl.style.display = "flex";
    return;
  }

  welcomeEl.style.display = "none";

  chat.messages.forEach(message => {
    addMessage(message.role, message.content);
  });
}

// 7. TYPING INDICATOR
function showTyping() {
  const typing = document.createElement("div");
  typing.className = "message assistant typing";
  typing.id = "typingIndicator";
  typing.textContent = "AURIX AI is thinking...";
  messagesEl.appendChild(typing);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function hideTyping() {
  document.getElementById("typingIndicator")?.remove();
}

// 8. WORKER REQUEST
async function workerRequest(endpoint, data) {
  if (
    !WORKER_URL ||
    WORKER_URL.includes("PASTE_YOUR")
  ) {
    throw new Error("Please add your Cloudflare Worker URL in script.js.");
  }

  const response = await fetch(
    `${WORKER_URL.replace(/\/+$/, "")}${endpoint}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      result.error ||
      result.message ||
      `Worker error: ${response.status}`
    );
  }

  return result;
}

// 9. EXTRACT AI RESPONSE
function extractAIText(data) {
  const possible = [
    data.response,
    data.reply,
    data.text,
    data.output,
    data.content,
    data.result?.response,
    data.result?.text
  ];

  const answer = possible.find(
    value => typeof value === "string" && value.trim()
  );

  if (!answer) {
    throw new Error("The AI returned no readable text.");
  }

  return answer.trim();
}

// 10. CHAT FUNCTION
async function sendChatMessage(message) {
  const chat = getCurrentChat();

  if (!chat) throw new Error("Could not create conversation.");

  const response = await workerRequest("/chat", {
    message,
    messages: chat.messages
      .slice(-30)
      .map(item => ({
        role: item.role,
        content: item.content
      }))
  });

  return extractAIText(response);
}

// 11. IMAGE GENERATION
async function generateImage(prompt) {
  const result = await workerRequest("/image", {
    prompt
  });

  const imageUrl =
    result.image ||
    result.url ||
    result.image_url ||
    result.result?.image ||
    result.result?.url;

  if (typeof imageUrl !== "string" || !imageUrl.trim()) {
    throw new Error(
      "The image endpoint did not return an image URL or supported image field."
    );
  }

  return imageUrl;
}

// 12. DISPLAY GENERATED IMAGE
function addGeneratedImage(url) {
  const wrapper = document.createElement("div");
  wrapper.className = "message assistant";

  const body = document.createElement("div");
  body.className = "message-content";

  const image = document.createElement("img");
  image.src = url;
  image.alt = "Generated by AURIX AI";
  image.style.maxWidth = "100%";
  image.style.borderRadius = "16px";
  image.style.marginTop = "10px";

  image.onerror = () => {
    image.alt = "Image could not be displayed.";
  };

  body.appendChild(image);
  wrapper.appendChild(body);
  messagesEl.appendChild(wrapper);

  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// 13. MAIN SEND FUNCTION
async function sendMessage() {
  const message = promptInput.value.trim();

  if (!message || isGenerating) return;

  if (!currentChatId || !getCurrentChat()) {
    createChat();
  }

  const chat = getCurrentChat();

  isGenerating = true;
  sendBtn.disabled = true;

  welcomeEl.style.display = "none";

  chat.messages.push({
    role: "user",
    content: message
  });

  if (chat.title === "New conversation") {
    chat.title = message.slice(0, 35);
  }

  promptInput.value = "";
  renderHistory();
  addMessage("user", message);
  saveData();

  showTyping();

  try {
    if (imageMode) {
      const imageUrl = await generateImage(message);

      hideTyping();

      addMessage("assistant", "Your image is ready!");
      addGeneratedImage(imageUrl);

      chat.messages.push({
        role: "assistant",
        content: "Generated an image for: " + message
      });
    } else {
      const answer = await sendChatMessage(message);

      hideTyping();

      addMessage("assistant", answer);

      chat.messages.push({
        role: "assistant",
        content: answer
      });
    }

    saveData();

  } catch (error) {
    hideTyping();

    addMessage(
      "assistant",
      "I couldn't complete that request.\n\nError: " + error.message
    );

    console.error("AURIX AI error:", error);

  } finally {
    isGenerating = false;
    sendBtn.disabled = false;
    promptInput.focus();
  }
}

// 14. IMAGE MODE BUTTON
imageModeBtn.addEventListener("click", () => {
  imageMode = !imageMode;

  imageModeBtn.classList.toggle("active", imageMode);

  modeLabel.textContent = imageMode
    ? "✧ Image generation mode"
    : "✦ AURIX AI Assistant";

  promptInput.placeholder = imageMode
    ? "Describe the image you want to create..."
    : "Message AURIX AI...";
});

// 15. SEND BUTTON
sendBtn.addEventListener("click", sendMessage);

// 16. ENTER TO SEND
promptInput.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

// 17. AUTO RESIZE TEXTAREA
promptInput.addEventListener("input", () => {
  promptInput.style.height = "auto";
  promptInput.style.height =
    Math.min(promptInput.scrollHeight, 150) + "px";
});

// 18. SUGGESTION BUTTONS
document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    promptInput.value = button.dataset.prompt || "";
    sendMessage();
  });
});

// 19. NEW CHAT BUTTON
document.getElementById("newChatBtn").addEventListener(
  "click",
  newChat
);

// 20. SIDEBAR
document.getElementById("menuBtn").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});

// 21. SETTINGS
function openSettings() {
  settingsModal.classList.add("open");
}

function closeSettings() {
  settingsModal.classList.remove("open");
}

document.getElementById("settingsBtn").addEventListener(
  "click",
  openSettings
);

document.getElementById("topSettingsBtn").addEventListener(
  "click",
  openSettings
);

document.getElementById("closeSettingsBtn").addEventListener(
  "click",
  closeSettings
);

document.getElementById("saveSettingsBtn").addEventListener(
  "click",
  () => {
    applyTheme(themeSelect.value);
    saveData();
    closeSettings();
  }
);

// 22. THEME
function applyTheme(theme) {
  document.body.classList.toggle("light-theme", theme === "light");
}

themeSelect.addEventListener("change", () => {
  applyTheme(themeSelect.value);
});

// 23. CLOSE MODAL ON BACKGROUND CLICK
settingsModal.addEventListener("click", event => {
  if (event.target === settingsModal) {
    closeSettings();
  }
});

// 24. START APPLICATION
function init() {
  loadData();

  if (!currentChatId || !getCurrentChat()) {
    if (conversations.length) {
      currentChatId = conversations[0].id;
    } else {
      createChat();
    }
  }

  renderHistory();
  renderMessages();
}

init();

console.log("AURIX AI initialized successfully.");
