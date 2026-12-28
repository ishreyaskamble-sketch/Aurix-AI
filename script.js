// ========================================
// AURIX AI - MAIN APPLICATION
// ========================================

// Your existing Cloudflare Worker
const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";

// Elements
const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const messagesBox = document.getElementById("messages");
const welcome = document.getElementById("welcome");
const chatArea = document.getElementById("chatArea");
const imageButton = document.getElementById("imageButton");
const modeLabel = document.getElementById("modeLabel");
const historyBox = document.getElementById("history");
const connectionStatus = document.getElementById("connectionStatus");

let messages = [];
let imageMode = false;
let isLoading = false;

let conversations = JSON.parse(
  localStorage.getItem("aurix_conversations") || "[]"
);

// ========================================
// SAVE HISTORY
// ========================================

function saveHistory() {
  localStorage.setItem(
    "aurix_conversations",
    JSON.stringify(conversations)
  );
}

function updateHistory() {
  historyBox.innerHTML = "";

  conversations.slice().reverse().forEach((chat) => {
    const button = document.createElement("button");

    button.className = "history-item";
    button.textContent = "◦ " + chat.title;

    button.addEventListener("click", () => {
      loadConversation(chat.id);
    });

    historyBox.appendChild(button);
  });
}

function saveConversation() {
  if (!messages.length) return;

  let chat = conversations.find(c => c.id === currentChatId);

  if (!chat) {
    chat = {
      id: Date.now(),
      title: messages[0].content.slice(0, 35),
      messages: []
    };

    conversations.push(chat);
    currentChatId = chat.id;
  }

  chat.messages = [...messages];

  saveHistory();
  updateHistory();
}

let currentChatId = null;

function loadConversation(id) {
  const chat = conversations.find(c => c.id === id);

  if (!chat) return;

  currentChatId = id;
  messages = [...chat.messages];

  messagesBox.innerHTML = "";
  welcome.style.display = "none";

  messages.forEach(message => {
    addMessage(message.role, message.content);
  });

  chatArea.scrollTop = chatArea.scrollHeight;
}

// ========================================
// DISPLAY MESSAGES
// ========================================

function addMessage(role, content, image = null) {
  welcome.style.display = "none";

  const wrapper = document.createElement("div");
  wrapper.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "Y" : "A";

  const contentBox = document.createElement("div");
  contentBox.className = "message-content";

  const name = document.createElement("div");
  name.className = "message-name";
  name.textContent = role === "user" ? "You" : "AURIX";

  const text = document.createElement("div");
  text.className = "message-text";
  text.textContent = content;

  contentBox.appendChild(name);
  contentBox.appendChild(text);

  if (image) {
    const img = document.createElement("img");
    img.className = "message-image";
    img.src = image;
    img.alt = "Generated image";
    contentBox.appendChild(img);
  }

  wrapper.appendChild(avatar);
  wrapper.appendChild(contentBox);

  messagesBox.appendChild(wrapper);

  chatArea.scrollTop = chatArea.scrollHeight;

  return wrapper;
}

// ========================================
// TYPING ANIMATION
// ========================================

function showTyping() {
  welcome.style.display = "none";

  const wrapper = document.createElement("div");
  wrapper.className = "message";
  wrapper.id = "typingIndicator";

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = "A";

  const content = document.createElement("div");
  content.className = "message-content";

  const name = document.createElement("div");
  name.className = "message-name";
  name.textContent = "AURIX is thinking";

  const dots = document.createElement("div");
  dots.className = "typing";

  for (let i = 0; i < 3; i++) {
    dots.appendChild(document.createElement("span"));
  }

  content.appendChild(name);
  content.appendChild(dots);

  wrapper.appendChild(avatar);
  wrapper.appendChild(content);

  messagesBox.appendChild(wrapper);
  chatArea.scrollTop = chatArea.scrollHeight;
}

function removeTyping() {
  document.getElementById("typingIndicator")?.remove();
}

// ========================================
// API REQUEST
// ========================================

async function apiRequest(endpoint, data) {
  const response = await fetch(API_URL + endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data)
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error("The AI server returned an invalid response.");
  }

  if (!response.ok || result.success === false) {
    throw new Error(
      result.error ||
      result.message ||
      `Server error: ${response.status}`
    );
  }

  return result;
}

// ========================================
// CHAT RESPONSE
// ========================================

function extractReply(result) {
  const reply =
    result.reply ||
    result.response ||
    result.text ||
    result.output ||
    result.content ||
    result.result?.response ||
    result.result?.reply ||
    result.result?.text;

  if (typeof reply === "string" && reply.trim()) {
    return reply.trim();
  }

  throw new Error("AURIX received no readable response.");
}

// ========================================
// SEND CHAT MESSAGE
// ========================================

async function sendMessage() {
  const prompt = messageInput.value.trim();

  if (!prompt || isLoading) return;

  if (imageMode) {
    await generateImage(prompt);
    return;
  }

  isLoading = true;
  sendButton.disabled = true;

  messages.push({
    role: "user",
    content: prompt
  });

  addMessage("user", prompt);

  messageInput.value = "";
  messageInput.style.height = "43px";

  showTyping();

  connectionStatus.textContent = "Thinking...";

  try {
    const result = await apiRequest("/chat", {
      messages: messages
    });

    const reply = extractReply(result);

    messages.push({
      role: "assistant",
      content: reply
    });

    removeTyping();
    addMessage("assistant", reply);

    saveConversation();

    connectionStatus.textContent = "Ready";

  } catch (error) {
    removeTyping();

    addMessage(
      "assistant",
      "I couldn't complete that request.\n\nError: " + error.message
    );

    // Remove the unanswered user message from the saved AI context.
    messages.pop();

    connectionStatus.textContent = "Connection error";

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
  isLoading = true;
  sendButton.disabled = true;

  addMessage("user", "Create an image: " + prompt);

  messageInput.value = "";
  messageInput.style.height = "43px";

  showTyping();

  connectionStatus.textContent = "Creating image...";

  try {
    const result = await apiRequest("/image", {
      prompt: prompt,
      width: 1024,
      height: 768
    });

    const imageData = result.image || result.url || result.image_url;

    if (!imageData) {
      throw new Error("The image server returned no image.");
    }

    let imageURL = imageData;

    if (!imageData.startsWith("data:") &&
        !imageData.startsWith("http")) {

      const mimeType = result.mimeType || "image/png";

      imageURL = `data:${mimeType};base64,${imageData}`;
    }

    removeTyping();

    addMessage(
      "assistant",
      "Your image has been generated.",
      imageURL
    );

    connectionStatus.textContent = "Ready";

  } catch (error) {
    removeTyping();

    addMessage(
      "assistant",
      "Image generation failed.\n\nError: " + error.message
    );

    connectionStatus.textContent = "Image error";

  } finally {
    isLoading = false;
    sendButton.disabled = false;
    messageInput.focus();
  }
}

// ========================================
// IMAGE MODE
// ========================================

imageButton.addEventListener("click", () => {
  imageMode = !imageMode;

  imageButton.classList.toggle("active", imageMode);

  modeLabel.textContent = imageMode
    ? "IMAGE GENERATION"
    : "AI CHAT";

  messageInput.placeholder = imageMode
    ? "Describe the image you want to create..."
    : "Message AURIX...";
});

// ========================================
// SEND BUTTON
// ========================================

sendButton.addEventListener("click", sendMessage);

// ========================================
// ENTER TO SEND
// ========================================

messageInput.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

// ========================================
// AUTO RESIZE INPUT
// ========================================

messageInput.addEventListener("input", () => {
  messageInput.style.height = "43px";

  messageInput.style.height =
    Math.min(messageInput.scrollHeight, 150) + "px";
});

// ========================================
// NEW CHAT
// ========================================

function newChat() {
  messages = [];
  currentChatId = null;

  messagesBox.innerHTML = "";

  welcome.style.display = "block";

  messageInput.value = "";
  messageInput.placeholder = "Message AURIX...";

  imageMode = false;
  imageButton.classList.remove("active");
  modeLabel.textContent = "AI CHAT";

  connectionStatus.textContent = "Ready";
}

document.getElementById("newChat").addEventListener("click", newChat);

document.getElementById("clearButton").addEventListener("click", newChat);

// ========================================
// SUGGESTIONS
// ========================================

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    messageInput.value = button.dataset.prompt;
    sendMessage();
  });
});

// ========================================
// MOBILE SIDEBAR
// ========================================

document.getElementById("menuButton").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});

// ========================================
// SERVER CONNECTION CHECK
// ========================================

async function checkServer() {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) throw new Error("Offline");

    const result = await response.json();

    if (result.status === "online" || result.success === true) {
      connectionStatus.textContent = "Ready";
    } else {
      connectionStatus.textContent = "Check server";
    }

  } catch {
    connectionStatus.textContent = "Server unavailable";
  }
}

// ========================================
// START AURIX
// ========================================

updateHistory();
checkServer();
