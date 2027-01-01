(() => {
  "use strict";

  // ==========================================
  // AURIX AI — FRONTEND SCRIPT
  // ==========================================

  const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";
  const STORAGE_KEY = "aurix_workspace_chats_v1";

  const $ = (id) => document.getElementById(id);

  const state = {
    page: "home",
    chats: loadChats(),
    currentChat: null,
    isLoading: false,
    selectedFile: null,
    cameraStream: null,
    recognition: null,
    presentation: [],
    presentationTitle: "AURIX AI Presentation",
    lastMessage: null
  };

  // ==========================================
  // STORAGE
  // ==========================================

  function loadChats() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  function saveChats() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.chats));
  }

  function createId() {
    return Date.now().toString(36) +
      Math.random().toString(36).slice(2, 8);
  }

  function getCurrentChat() {
    return state.chats.find(
      chat => chat.id === state.currentChat
    );
  }

  function createChat() {
    const chat = {
      id: createId(),
      title: "New chat",
      messages: [],
      createdAt: Date.now()
    };

    state.chats.unshift(chat);
    state.currentChat = chat.id;

    saveChats();
    renderHistory();
    renderMessages();

    return chat;
  }

  function ensureChat() {
    return getCurrentChat() || createChat();
  }

  // ==========================================
  // BACKEND REQUESTS
  // ==========================================

  async function apiPost(endpoint, body) {
    const response = await fetch(
      `${API_URL}${endpoint}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      }
    );

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || data.success === false) {
      throw new Error(
        data.error ||
        data.message ||
        `Server error: ${response.status}`
      );
    }

    return data;
  }

  async function checkBackend() {
    const status = $("connectionStatus");

    try {
      const response = await fetch(API_URL);
      const data = await response.json();

      if (status) {
        status.textContent = data.status === "online"
          ? "Connected"
          : "Connection issue";

        status.dataset.status = data.status;
      }

      return data;
    } catch (error) {
      if (status) {
        status.textContent = "Offline";
        status.dataset.status = "offline";
      }

      return null;
    }
  }

  // ==========================================
  // CHAT
  // ==========================================

  function addMessage(role, content) {
    const chat = ensureChat();

    const message = {
      id: createId(),
      role,
      content: String(content),
      createdAt: Date.now()
    };

    chat.messages.push(message);

    if (chat.messages.length === 1 && role === "user") {
      chat.title = String(content).slice(0, 35);
    }

    saveChats();
    renderMessages();
    renderHistory();

    return message;
  }

  function renderMessages() {
    const area = $("messages");
    const welcome = $("welcome");
    const chat = getCurrentChat();

    if (!area) return;

    area.innerHTML = "";

    const messages = chat ? chat.messages : [];

    if (welcome) {
      welcome.style.display = messages.length ? "none" : "";
    }

    messages.forEach(message => {
      const wrapper = document.createElement("div");
      wrapper.className = `message ${message.role}`;

      const content = document.createElement("div");
      content.className = "message-content";
      content.textContent = message.content;

      wrapper.appendChild(content);

      if (message.role === "assistant") {
        const actions = document.createElement("div");
        actions.className = "message-actions";

        const copy = document.createElement("button");
        copy.type = "button";
        copy.textContent = "Copy";
        copy.addEventListener("click", () => {
          copyText(message.content);
        });

        actions.appendChild(copy);
        wrapper.appendChild(actions);
      }

      area.appendChild(wrapper);
    });

    area.scrollTop = area.scrollHeight;
  }

  function renderHistory() {
    const history = $("history");
    if (!history) return;

    history.innerHTML = "";

    state.chats.forEach(chat => {
      const item = document.createElement("div");
      item.className = "history-item";

      if (chat.id === state.currentChat) {
        item.classList.add("active");
      }

      const title = document.createElement("span");
      title.textContent = chat.title || "New chat";

      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.title = "Delete chat";

      remove.addEventListener("click", event => {
        event.stopPropagation();
        deleteChat(chat.id);
      });

      item.append(title, remove);

      item.addEventListener("click", () => {
        state.currentChat = chat.id;
        renderHistory();
        renderMessages();
      });

      history.appendChild(item);
    });
  }

  function deleteChat(id) {
    state.chats = state.chats.filter(chat => chat.id !== id);

    if (state.currentChat === id) {
      state.currentChat = null;
    }

    saveChats();
    renderHistory();
    renderMessages();
  }

  function clearCurrentChat() {
    const chat = getCurrentChat();

    if (!chat) return;

    chat.messages = [];
    chat.title = "New chat";

    saveChats();
    renderHistory();
    renderMessages();
  }

  function setLoading(loading) {
    state.isLoading = loading;

    const button = $("sendButton");
    if (button) {
      button.disabled = loading;
      button.textContent = loading ? "Thinking..." : "Send";
    }
  }

  async function sendMessage() {
    const input = $("messageInput");
    if (!input || state.isLoading) return;

    const message = input.value.trim();
    if (!message) return;

    input.value = "";
    state.lastMessage = message;

    addMessage("user", message);
    setLoading(true);

    try {
      const data = await apiPost("/chat", {
        message,
        history: getCurrentChat()?.messages || []
      });

      const reply =
        data.reply ||
        data.response ||
        data.message ||
        data.result ||
        "I couldn't generate a response.";

      addMessage("assistant", reply);

    } catch (error) {
      addMessage(
        "assistant",
        `Error: ${error.message}`
      );
    } finally {
      setLoading(false);
    }
  }

  async function regenerateMessage() {
    if (!state.lastMessage || state.isLoading) return;

    const chat = getCurrentChat();
    if (!chat) return;

    const lastUserMessage = [...chat.messages]
      .reverse()
      .find(message => message.role === "user");

    if (!lastUserMessage) return;

    chat.messages = chat.messages.filter(
      message => message.createdAt <= lastUserMessage.createdAt
    );

    saveChats();
    renderMessages();

    const input = $("messageInput");
    if (input) {
      input.value = lastUserMessage.content;
      await sendMessage();
    }
  }

  // ==========================================
  // IMAGE GENERATOR
  // ==========================================

  async function generateImage() {
    const input = $("messageInput");
    if (!input) return;

    const prompt = input.value.trim();
    if (!prompt) {
      alert("Enter an image description first.");
      return;
    }

    addMessage("user", `Generate image: ${prompt}`);
    input.value = "";

    setLoading(true);

    try {
      const data = await apiPost("/image", {
        prompt
      });

      const imageUrl =
        data.image ||
        data.url ||
        data.imageUrl ||
        data.result;

      if (typeof imageUrl === "string" &&
          imageUrl.startsWith("http")) {
        addImageMessage(imageUrl, prompt);
      } else if (data.image) {
        addMessage("assistant", "Image generated successfully.");
      } else {
        throw new Error("No image was returned by the server.");
      }

    } catch (error) {
      addMessage("assistant", `Image error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  function addImageMessage(url, prompt) {
    const area = $("messages");
    if (!area) return;

    const wrapper = document.createElement("div");
    wrapper.className = "message assistant";

    const text = document.createElement("p");
    text.textContent = `Generated image: ${prompt}`;

    const image = document.createElement("img");
    image.src = url;
    image.alt = prompt;
    image.style.maxWidth = "100%";
    image.style.borderRadius = "14px";

    wrapper.append(text, image);
    area.appendChild(wrapper);

    area.scrollTop = area.scrollHeight;
  }

  // ==========================================
  // PRESENTATION GENERATOR — FIXED
  // ==========================================

  function normalizeSlides(slides) {
    if (!Array.isArray(slides)) {
      throw new Error("The server did not return a slides array.");
    }

    return slides.map((slide, index) => {
      let content = slide.content ?? slide.bullets ?? "";

      if (Array.isArray(content)) {
        content = content.map(item => {
          if (typeof item === "string") return item;
          return JSON.stringify(item);
        });
      } else if (typeof content === "string") {
        content = content
          .split(/\n/)
          .map(line => line.replace(/^[-*•]\s*/, "").trim())
          .filter(Boolean);
      } else {
        content = [String(content)];
      }

      return {
        title: slide.title || `Slide ${index + 1}`,
        bullets: content
      };
    });
  }

  async function createPresentation() {
    const promptInput =
      $("presentationTopic") ||
      $("presentationPrompt") ||
      $("messageInput");

    const countInput = $("slideCount");

    if (!promptInput) {
      alert("Presentation topic input was not found.");
      return;
    }

    const topic = promptInput.value.trim();

    if (!topic) {
      alert("Enter a presentation topic.");
      return;
    }

    const count = Math.max(
      3,
      Math.min(
        20,
        Number(countInput?.value) || 8
      )
    );

    const button = $("createPresentation");

    if (button) {
      button.disabled = true;
      button.textContent = "Creating...";
    }

    try {
      // IMPORTANT:
      // Presentation generation uses /presentation,
      // not the normal /chat endpoint.

      const data = await apiPost("/presentation", {
        prompt: topic,
        slideCount: count,
        audience: "General audience"
      });

      state.presentation = normalizeSlides(data.slides);

      state.presentationTitle =
        data.title || topic;

      renderPresentation();

    } catch (error) {
      alert(`Presentation failed: ${error.message}`);
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = "Create Presentation";
      }
    }
  }

  function renderPresentation() {
    const container =
      $("presentationSlides") ||
      $("slidesContainer") ||
      $("presentationOutput");

    if (!container) {
      console.error("Presentation output container not found.");
      return;
    }

    container.innerHTML = "";

    state.presentation.forEach((slide, index) => {
      const card = document.createElement("section");
      card.className = "presentation-slide";

      const heading = document.createElement("h2");
      heading.textContent = slide.title;

      const number = document.createElement("small");
      number.textContent = `SLIDE ${index + 1}`;

      const list = document.createElement("ul");

      slide.bullets.forEach(bullet => {
        const item = document.createElement("li");
        item.textContent = bullet;
        list.appendChild(item);
      });

      card.append(number, heading, list);
      container.appendChild(card);
    });
  }

  function downloadPresentation() {
    if (!state.presentation.length) {
      alert("Create a presentation first.");
      return;
    }

    const lines = [
      state.presentationTitle,
      "",
      ...state.presentation.flatMap((slide, index) => [
        `SLIDE ${index + 1}: ${slide.title}`,
        ...slide.bullets.map(bullet => `• ${bullet}`),
        ""
      ])
    ];

    const blob = new Blob(
      [lines.join("\n")],
      { type: "text/plain;charset=utf-8" }
    );

    downloadBlob(
      blob,
      "aurix-presentation.txt"
    );
  }

  // ==========================================
  // FILE UPLOAD / DOCUMENT READING
  // ==========================================

  function handleFileUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    state.selectedFile = file;

    const status = $("fileStatus");
    if (status) {
      status.textContent = `Selected: ${file.name}`;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const text = String(reader.result || "");

      const input = $("messageInput");
      if (input) {
        input.value =
          `Please analyze this document:\n\n${text.slice(0, 12000)}`;
      }
    };

    if (
      file.type.startsWith("text/") ||
      /\.(txt|md|csv|json)$/i.test(file.name)
    ) {
      reader.readAsText(file);
    } else {
      alert(
        "This basic document reader supports TXT, MD, CSV and JSON files. PDF and Word files need additional document parsing."
      );
    }
  }

  // ==========================================
  // VOICE INPUT
  // ==========================================

  function startVoiceInput() {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice input is not supported in this browser.");
      return;
    }

    if (state.recognition) {
      state.recognition.stop();
      state.recognition = null;
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = event => {
      let transcript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        transcript += event.results[i][0].transcript;
      }

      const input = $("messageInput");
      if (input) input.value = transcript;
    };

    recognition.onerror = event => {
      console.error("Voice recognition:", event.error);
    };

    recognition.onend = () => {
      state.recognition = null;
    };

    state.recognition = recognition;
    recognition.start();
  }

  function speakText(text) {
    if (!("speechSynthesis" in window)) {
      alert("Text-to-speech is not supported.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";

    window.speechSynthesis.speak(utterance);
  }

  // ==========================================
  // CAMERA
  // ==========================================

  async function startCamera() {
    const video = $("cameraVideo");

    if (!video) {
      alert("Camera preview element was not found.");
      return;
    }

    try {
      state.cameraStream =
        await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });

      video.srcObject = state.cameraStream;
      await video.play();

    } catch (error) {
      alert(`Camera error: ${error.message}`);
    }
  }

  function stopCamera() {
    if (state.cameraStream) {
      state.cameraStream.getTracks().forEach(
        track => track.stop()
      );

      state.cameraStream = null;
    }

    const video = $("cameraVideo");
    if (video) video.srcObject = null;
  }

  async function captureCameraImage() {
    const video = $("cameraVideo");

    if (!video || !state.cameraStream) {
      alert("Start the camera first.");
      return;
    }

    const canvas = document.createElement("canvas");

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0);

    const image = canvas.toDataURL("image/jpeg", 0.85);

    try {
      const data = await apiPost("/chat", {
        action: "vision",
        image,
        message: "Describe what you can see in this image."
      });

      addMessage(
        "assistant",
        data.reply || data.response || "Image analyzed."
      );

    } catch (error) {
      addMessage("assistant", `Camera analysis error: ${error.message}`);
    }
  }

  // ==========================================
  // UTILITIES
  // ==========================================

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(String(text));
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = String(text);
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openPage(page) {
    state.page = page;

    document.querySelectorAll("[data-page]").forEach(element => {
      element.classList.toggle(
        "active",
        element.dataset.page === page
      );
    });

    document.querySelectorAll(".app-page").forEach(element => {
      element.classList.toggle(
        "active",
        element.id === `${page}Page`
      );
    });
  }

  // ==========================================
  // EVENT LISTENERS
  // ==========================================

  function bind(id, event, callback) {
    const element = $(id);
    if (element) {
      element.addEventListener(event, callback);
    }
  }

  function initializeEvents() {
    bind("sendButton", "click", sendMessage);

    bind("messageInput", "keydown", event => {
      if (
        event.key === "Enter" &&
        !event.shiftKey
      ) {
        event.preventDefault();
        sendMessage();
      }
    });

    bind("newChat", "click", createChat);
    bind("clearButton", "click", clearCurrentChat);

    bind("imageButton", "click", generateImage);
    bind("voiceButton", "click", startVoiceInput);

    bind("documentButton", "click", () => {
      $("fileInput")?.click();
    });

    bind("fileInput", "change", handleFileUpload);

    bind("createPresentation", "click", createPresentation);

    bind("downloadPresentation", "click", downloadPresentation);

    bind("regenerateButton", "click", regenerateMessage);

    bind("cameraStart", "click", startCamera);
    bind("cameraStop", "click", stopCamera);
    bind("cameraCapture", "click", captureCameraImage);

    bind("menuButton", "click", () => {
      document.body.classList.toggle("sidebar-open");
    });

    document.querySelectorAll("[data-page]").forEach(element => {
      element.addEventListener("click", () => {
        openPage(element.dataset.page);
      });
    });

    document.querySelectorAll("[data-prompt-tool]").forEach(element => {
      element.addEventListener("click", () => {
        const tool = element.dataset.promptTool;
        openPage(tool);
      });
    });

    bind("readAloudButton", "click", () => {
      const chat = getCurrentChat();
      const last = chat?.messages
        .filter(message => message.role === "assistant")
        .at(-1);

      if (last) speakText(last.content);
    });
  }

  // ==========================================
  // STARTUP
  // ==========================================

  function initialize() {
    initializeEvents();
    renderHistory();
    renderMessages();
    checkBackend();

    console.log("AURIX AI frontend initialized.");
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initialize
    );
  } else {
    initialize();
  }

})();
