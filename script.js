(() => {
  "use strict";

  const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";
  const STORAGE_KEY = "aurix_workspace_chats_v1";

  const $ = id => document.getElementById(id);

  const state = {
    page: "home",
    chats: loadChats(),
    currentChat: null,
    busy: false,
    attachment: null,
    cameraStream: null,
    facingMode: "environment",
    recognition: null,
    lastSlides: []
  };

  // -----------------------------
  // STORAGE
  // -----------------------------

  function loadChats() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function saveChats() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.chats));
    } catch {
      toast("Could not save chat history.");
    }
  }

  function createChat() {
    const chat = {
      id: Date.now().toString(),
      title: "New conversation",
      messages: [],
      updated: Date.now()
    };

    state.chats.unshift(chat);
    state.currentChat = chat.id;
    saveChats();
    renderHistory();
    renderMessages();
  }

  function getCurrentChat() {
    return state.chats.find(chat => chat.id === state.currentChat);
  }

  // -----------------------------
  // UTILITIES
  // -----------------------------

  function toast(message) {
    const element = $("toast");
    if (!element) return;

    element.textContent = message;
    element.classList.add("show");

    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => {
      element.classList.remove("show");
    }, 3000);
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function setBusy(busy, button) {
    state.busy = busy;

    if (button) {
      button.disabled = busy;
      button.dataset.originalText ??= button.textContent;
      button.textContent = busy ? "Please wait…" : button.dataset.originalText;
    }
  }

  async function apiPost(endpoint, body) {
    const response = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error("The Worker returned an invalid response.");
    }

    if (!response.ok || data.success === false) {
      throw new Error(
        data.details || data.error || `Request failed (${response.status})`
      );
    }

    return data;
  }

  function setConnection(online, message) {
    const status = $("connectionStatus");
    const dot = $("statusDot");

    if (status) status.textContent = message;
    if (dot) dot.classList.toggle("offline", !online);
  }

  async function checkConnection() {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error("Worker unavailable");
      }

      setConnection(true, "AI connected");
    } catch {
      setConnection(false, "Connection unavailable");
    }
  }

  // -----------------------------
  // NAVIGATION
  // -----------------------------

  const pageNames = {
    home: "Overview",
    chat: "AI Chat",
    image: "Image Studio",
    writer: "AI Writer",
    presentations: "Presentations",
    documents: "Document Assistant",
    voice: "Voice Studio",
    translator: "Translator"
  };

  function openPage(name) {
    if (!pageNames[name]) return;

    state.page = name;

    document.querySelectorAll(".page").forEach(page => {
      page.classList.remove("active-page");
    });

    const page = $(`${name}Page`);
    if (page) page.classList.add("active-page");

    document.querySelectorAll(".nav-item").forEach(button => {
      button.classList.toggle("active", button.dataset.page === name);
    });

    if ($("pageCrumb")) {
      $("pageCrumb").textContent = pageNames[name];
    }

    if ($("modeLabel")) {
      $("modeLabel").textContent = pageNames[name];
    }

    $("sidebar")?.classList.remove("sidebar-open");
  }

  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
      openPage(button.dataset.page);
    });
  });

  document.querySelectorAll("[data-open-page]").forEach(button => {
    button.addEventListener("click", () => {
      openPage(button.dataset.openPage);
    });
  });

  $("menuButton")?.addEventListener("click", () => {
    $("sidebar")?.classList.toggle("sidebar-open");
  });

  // -----------------------------
  // CHAT HISTORY
  // -----------------------------

  function renderHistory() {
    const container = $("history");
    if (!container) return;

    container.replaceChildren();

    if (!state.chats.length) {
      const empty = document.createElement("p");
      empty.className = "empty-history";
      empty.textContent = "Your conversations will appear here.";
      container.appendChild(empty);
      return;
    }

    state.chats.forEach(chat => {
      const button = document.createElement("button");
      button.className = "history-item";
      button.textContent = chat.title;
      button.classList.toggle("active", chat.id === state.currentChat);

      button.addEventListener("click", () => {
        state.currentChat = chat.id;
        openPage("chat");
        renderHistory();
        renderMessages();
      });

      container.appendChild(button);
    });
  }

  function renderMessages() {
    const container = $("messages");
    if (!container) return;

    container.replaceChildren();

    const chat = getCurrentChat();

    if (!chat || !chat.messages.length) {
      const welcome = document.createElement("div");
      welcome.className = "welcome";
      welcome.innerHTML = `
        <div class="welcome-mark">✦</div>
        <h2>What can I help you with?</h2>
        <p>Start with a question or choose a suggestion below.</p>
        <div class="suggestion-grid">
          <button class="suggestion">Explain a difficult topic simply</button>
          <button class="suggestion">Help me write something</button>
          <button class="suggestion">Give me creative ideas</button>
          <button class="suggestion">Help me debug my code</button>
        </div>
      `;

      welcome.querySelectorAll(".suggestion").forEach(button => {
        button.addEventListener("click", () => {
          $("messageInput").value = button.textContent;
          sendChat();
        });
      });

      container.appendChild(welcome);
      return;
    }

    chat.messages.forEach(message => {
      const bubble = document.createElement("div");
      bubble.className = `message ${message.role}`;

      const label = document.createElement("strong");
      label.textContent = message.role === "user" ? "You" : "AURIX AI";

      const content = document.createElement("div");
      content.className = "message-content";
      content.textContent = message.content;

      bubble.append(label, content);

      if (message.role === "assistant") {
        const copy = document.createElement("button");
        copy.className = "outline-button";
        copy.textContent = "Copy";
        copy.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(message.content);
            toast("Copied!");
          } catch {
            toast("Copy was not available.");
          }
        });
        bubble.appendChild(copy);
      }

      container.appendChild(bubble);
    });

    container.scrollTop = container.scrollHeight;
  }

  function addMessage(role, content) {
    let chat = getCurrentChat();

    if (!chat) {
      createChat();
      chat = getCurrentChat();
    }

    chat.messages.push({ role, content });
    chat.updated = Date.now();

    if (role === "user" && chat.title === "New conversation") {
      chat.title = content.slice(0, 32) || "New conversation";
    }

    saveChats();
    renderHistory();
    renderMessages();
  }

  // -----------------------------
  // CHAT REQUEST
  // -----------------------------

  async function sendChat() {
    if (state.busy) return;

    const input = $("messageInput");
    const message = input?.value.trim() || "";

    if (!message && !state.attachment) {
      toast("Enter a message first.");
      return;
    }

    const button = $("sendButton");
    const attachment = state.attachment;

    input.value = "";
    state.attachment = null;

    $("attachmentPreview")?.replaceChildren();

    addMessage(
      "user",
      message || "Please analyse my attached image."
    );

    setBusy(true, button);

    try {
      const body = { message };

      if (attachment?.type === "image") {
        body.image = attachment.data;
      }

      const data = await apiPost("/chat", body);
      const reply = data.reply || data.response || data.message;

      if (!reply) {
        throw new Error("The AI returned an empty reply.");
      }

      addMessage("assistant", reply);

    } catch (error) {
      addMessage("assistant", `Sorry, I couldn't complete that request: ${error.message}`);
      toast(error.message);
    } finally {
      setBusy(false, button);
    }
  }

  $("sendButton")?.addEventListener("click", sendChat);

  $("messageInput")?.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendChat();
    }
  });

  $("newChat")?.addEventListener("click", () => {
    createChat();
    openPage("chat");
  });

  $("clearButton")?.addEventListener("click", () => {
    createChat();
    toast("New conversation started.");
  });

  $("clearHistory")?.addEventListener("click", () => {
    state.chats = [];
    state.currentChat = null;
    saveChats();
    renderHistory();
    renderMessages();
    toast("Chat history cleared.");
  });

  // -----------------------------
  // IMAGE STUDIO
  // -----------------------------

  $("generateImage")?.addEventListener("click", async () => {
    if (state.busy) return;

    const prompt = $("imagePrompt")?.value.trim();
    const result = $("imageResult");
    const button = $("generateImage");

    if (!prompt) {
      toast("Describe the image first.");
      return;
    }

    setBusy(true, button);

    if (result) {
      result.textContent = "Creating your image…";
    }

    try {
      const data = await apiPost("/image", {
        prompt,
        size: Number($("imageSize")?.value || 768)
      });

      if (!data.image) {
        throw new Error("The image response did not contain an image.");
      }

      const image = document.createElement("img");
      image.src = data.image;
      image.alt = prompt;
      image.className = "generated-image";

      if (result) {
        result.replaceChildren(image);

        const download = document.createElement("a");
        download.href = data.image;
        download.download = "aurix-ai-image.png";
        download.className = "outline-button";
        download.textContent = "Download image";
        result.appendChild(download);
      }

      toast("Image created!");

    } catch (error) {
      if (result) result.textContent = `Image generation failed: ${error.message}`;
      toast(error.message);
    } finally {
      setBusy(false, button);
    }
  });

  // -----------------------------
  // AI WRITER
  // -----------------------------

  async function runPromptTool(tool) {
    if (state.busy) return;

    const configs = {
      writer: {
        input: "writerPrompt",
        output: "writerOutput",
        prompt: () =>
          `Write a ${$("writerType").value} about: ${$("writerPrompt").value}`
      },
      document: {
        input: "documentText",
        output: "documentOutput",
        prompt: () =>
          `${$("documentTask").value}:\n\n${$("documentText").value}`
      },
      translator: {
        input: "translateText",
        output: "translatorOutput",
        prompt: () =>
          `Translate the following text into ${$("targetLanguage").value}. Preserve its meaning:\n\n${$("translateText").value}`
      }
    };

    const config = configs[tool];
    if (!config) return;

    if (!$(`${config.input}`).value.trim()) {
      toast("Enter some text first.");
      return;
    }

    const button = document.querySelector(`[data-prompt-tool="${tool}"]`);
    const output = $(config.output);

    setBusy(true, button);
    output.textContent = "AURIX is working…";

    try {
      const data = await apiPost("/chat", {
        message: config.prompt()
      });

      output.textContent = data.reply || data.response || "No response received.";

    } catch (error) {
      output.textContent = `Error: ${error.message}`;
      toast(error.message);
    } finally {
      setBusy(false, button);
    }
  }

  document.querySelectorAll("[data-prompt-tool]").forEach(button => {
    button.addEventListener("click", () => {
      runPromptTool(button.dataset.promptTool);
    });
  });

  // -----------------------------
  // PRESENTATION STUDIO
  // -----------------------------

  function renderPresentation(slides) {
    const output = $("presentationOutput");
    if (!output) return;

    output.replaceChildren();

    slides.forEach((slide, index) => {
      const card = document.createElement("div");
      card.className = "presentation-slide";

      const number = document.createElement("small");
      number.textContent = `SLIDE ${index + 1}`;

      const title = document.createElement("h2");
      title.textContent = slide.title;

      const list = document.createElement("ul");

      slide.content.forEach(point => {
        const item = document.createElement("li");
        item.textContent = point;
        list.appendChild(item);
      });

      card.append(number, title, list);
      output.appendChild(card);
    });

    const download = document.createElement("button");
    download.className = "primary-button";
    download.textContent = "↓ Download PowerPoint";
    download.addEventListener("click", downloadPresentation);

    output.appendChild(download);
  }

  async function createPresentation() {
    if (state.busy) return;

    const prompt = $("presentationPrompt")?.value.trim();
    const slideCount = Number($("presentationSlideCount")?.value || 7);
    const audience = $("presentationAudience")?.value || "General audience";
    const output = $("presentationOutput");
    const button = $("createPresentation");

    if (!prompt) {
      toast("Enter a presentation topic.");
      return;
    }

    setBusy(true, button);
    output.textContent = "Creating your presentation…";

    try {
      const data = await apiPost("/presentation", {
        prompt: `${prompt}\nAudience: ${audience}`,
        slideCount
      });

      if (!Array.isArray(data.slides)) {
        throw new Error("The AI response wasn't in slide format.");
      }

      const slides = data.slides.map(slide => {
        let content = slide.content || slide.bullets || [];

        if (typeof content === "string") {
          content = content.split("\n").filter(Boolean);
        }

        return {
          title: String(slide.title || "Untitled slide"),
          content: Array.isArray(content)
            ? content.map(item => String(item))
            : [String(content)]
        };
      });

      if (slides.length !== slideCount) {
        throw new Error(
          `Expected ${slideCount} slides, received ${slides.length}.`
        );
      }

      state.lastSlides = slides;
      renderPresentation(slides);
      toast("Presentation created successfully!");

    } catch (error) {
      output.textContent = `Couldn't create the presentation: ${error.message}`;
      toast(error.message);
    } finally {
      setBusy(false, button);
    }
  }

  $("createPresentation")?.addEventListener("click", createPresentation);

  function downloadPresentation() {
    if (!state.lastSlides.length) {
      toast("Create a presentation first.");
      return;
    }

    if (!window.pptxgen) {
      toast("PowerPoint library did not load. Check your internet connection.");
      return;
    }

    try {
      const pptx = new window.pptxgen();
      pptx.layout = "LAYOUT_WIDE";
      pptx.author = "AURIX AI";
      pptx.subject = $("presentationPrompt")?.value || "AURIX Presentation";
      pptx.title = "AURIX AI Presentation";
      pptx.company = "AURIX AI";
      pptx.theme = {
        headFontFace: "Aptos Display",
        bodyFontFace: "Aptos",
        lang: "en-US"
      };

      state.lastSlides.forEach((item, index) => {
        const slide = pptx.addSlide();

        slide.background = { color: "FFFFFF" };

        slide.addText(`AURIX AI  •  ${index + 1}`, {
          x: 0.6, y: 0.35, w: 5, h: 0.3,
          fontSize: 10,
          color: "6955F5",
          bold: true
        });

        slide.addText(item.title, {
          x: 0.7, y: 1.0, w: 11.5, h: 1.0,
          fontSize: 28,
          bold: true,
          color: "29234A",
          breakLine: false,
          fit: "shrink"
        });

        slide.addText(
          item.content.map(text => ({
            text,
            options: {
              bullet: { indent: 20 },
              hanging: 5,
              breakLine: true
            }
          })),
          {
            x: 1.0, y: 2.3, w: 10.8, h: 4.2,
            fontSize: 19,
            color: "414052",
            paraSpaceAfterPt: 16,
            valign: "mid",
            breakLine: false,
            fit: "shrink"
          }
        );

        slide.addShape(pptx.ShapeType.rect, {
          x: 0, y: 7.35, w: 13.33, h: 0.15,
          line: { color: "6955F5", transparency: 100 },
          fill: { color: "6955F5" }
        });
      });

      pptx.writeFile({ fileName: "AURIX-AI-Presentation.pptx" });
      toast("PowerPoint download started!");

    } catch (error) {
      toast("PowerPoint export failed: " + error.message);
    }
  }

  // -----------------------------
  // DOCUMENT FILE ATTACHMENT
  // -----------------------------

  $("documentButton")?.addEventListener("click", () => {
    $("documentInput")?.click();
  });

  $("documentInput")?.addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      toast("PDF text extraction isn't included in this version. Paste the document text instead.");
      event.target.value = "";
      return;
    }

    try {
      const text = await file.text();
      $("documentText").value = text;
      openPage("documents");
      toast("Document loaded into Document Assistant.");
    } catch {
      toast("Could not read this file.");
    }

    event.target.value = "";
  });

  // -----------------------------
  // CAMERA
  // -----------------------------

  async function openCamera() {
    const modal = $("cameraModal");
    const video = $("cameraVideo");

    try {
      closeCamera();

      state.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: state.facingMode
        },
        audio: false
      });

      video.srcObject = state.cameraStream;
      modal?.classList.add("open");
      modal?.setAttribute("aria-hidden", "false");

      $("cameraStatus").textContent = "Camera ready. Capture a photo.";

    } catch (error) {
      toast("Camera unavailable: " + error.message);
    }
  }

  function closeCamera() {
    state.cameraStream?.getTracks().forEach(track => track.stop());
    state.cameraStream = null;

    $("cameraModal")?.classList.remove("open");
    $("cameraModal")?.setAttribute("aria-hidden", "true");
  }

  $("cameraButton")?.addEventListener("click", () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      $("cameraFileInput")?.click();
      return;
    }

    openCamera();
  });

  $("closeCamera")?.addEventListener("click", closeCamera);

  $("switchCamera")?.addEventListener("click", async () => {
    state.facingMode =
      state.facingMode === "environment" ? "user" : "environment";

    await openCamera();
  });

  $("capturePhoto")?.addEventListener("click", () => {
    const video = $("cameraVideo");
    const canvas = $("cameraCanvas");

    if (!video.videoWidth) {
      toast("Camera is not ready.");
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0);

    const data = canvas.toDataURL("image/jpeg", 0.85);

    state.attachment = {
      type: "image",
      data
    };

    const preview = $("attachmentPreview");
    preview.replaceChildren();

    const image = document.createElement("img");
    image.src = data;
    image.alt = "Captured photo";
    image.style.maxWidth = "90px";

    preview.appendChild(image);
    preview.hidden = false;

    closeCamera();
    openPage("chat");
    toast("Photo attached. Send a message to analyse it.");
  });

  $("cameraFileInput")?.addEventListener("change", event => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      state.attachment = {
        type: "image",
        data: reader.result
      };

      const preview = $("attachmentPreview");
      preview.replaceChildren();

      const image = document.createElement("img");
      image.src = reader.result;
      image.alt = "Selected image";
      image.style.maxWidth = "90px";

      preview.appendChild(image);
      preview.hidden = false;

      toast("Image attached.");
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  });

  // -----------------------------
  // VOICE INPUT
  // -----------------------------

  function startVoiceRecognition() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast("Speech recognition is not supported in this browser.");
      return;
    }

    if (state.recognition) {
      state.recognition.stop();
      state.recognition = null;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    state.recognition = recognition;

    recognition.onstart = () => {
      $("voiceStatus").textContent = "Listening…";
    };

    recognition.onresult = event => {
      let text = "";

      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
      }

      $("voiceText").value = text;
    };

    recognition.onerror = event => {
      $("voiceStatus").textContent = "Voice error: " + event.error;
    };

    recognition.onend = () => {
      $("voiceStatus").textContent = "Voice recognition stopped.";
      state.recognition = null;
    };

    recognition.start();
  }

  $("startVoice")?.addEventListener("click", startVoiceRecognition);

  $("voiceButton")?.addEventListener("click", () => {
    startVoiceRecognition();
    openPage("voice");
  });

  $("sendVoice")?.addEventListener("click", () => {
    const text = $("voiceText")?.value.trim();

    if (!text) {
      toast("Speak something first.");
      return;
    }

    $("messageInput").value = text;
    openPage("chat");
    sendChat();
  });

  // -----------------------------
  // SETTINGS AND HELP
  // -----------------------------

  $("settingsButton")?.addEventListener("click", () => {
    toast("AURIX AI personal workspace.");
  });

  $("helpButton")?.addEventListener("click", () => {
    toast("Choose a workspace from the sidebar to get started.");
  });

  // -----------------------------
  // STARTUP
  // -----------------------------

  function initialize() {
    if (state.chats.length) {
      state.currentChat = state.chats[0].id;
    }

    renderHistory();
    renderMessages();
    checkConnection();

    console.log("AURIX AI frontend initialized:", VERSION);
  }

  initialize();

})();
