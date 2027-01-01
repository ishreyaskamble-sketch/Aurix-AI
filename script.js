(() => {
  "use strict";

  // Keep this URL aligned with your deployed Cloudflare Worker.
  const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";
  const STORAGE_KEY = "aurix_workspace_chats_v1";

  const $ = (id) => document.getElementById(id);
  const state = { page: "home", chats: loadChats(), currentChatId: null, attachment: null, busy: false };

  function loadChats() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
    catch { return []; }
  }
  function saveChats() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.chats.slice(0, 40))); }
    catch { toast("Browser storage is full. Some history may not be saved."); }
  }
  function toast(message) {
    const el = $("toast"); el.textContent = message; el.classList.add("show");
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  }
  function setPage(page) {
    state.page = page;
    document.querySelectorAll(".page").forEach(el => el.classList.remove("active-page"));
    const target = $(page + "Page");
    if (target) target.classList.add("active-page");
    document.querySelectorAll(".nav-item").forEach(el => el.classList.toggle("active", el.dataset.page === page));
    const names = {home:"Overview",chat:"AI Chat",image:"Image Studio",writer:"AI Writer",presentations:"Presentations",documents:"Document Assistant",voice:"Voice Studio",translator:"Translator"};
    $("pageCrumb").textContent = names[page] || "Overview";
    $("sidebar").classList.remove("open");
    if (page === "chat") setTimeout(() => $("messageInput").focus(), 80);
  }
  function currentChat() {
    let chat = state.chats.find(c => c.id === state.currentChatId);
    if (!chat) {
      chat = { id: String(Date.now()), title: "New conversation", messages: [], updated: Date.now() };
      state.chats.unshift(chat); state.currentChatId = chat.id; saveChats(); renderHistory();
    }
    return chat;
  }
  function renderHistory() {
    const host = $("history");
    if (!state.chats.length) { host.innerHTML = '<p class="empty-history">Your conversations will appear here.</p>'; return; }
    host.innerHTML = state.chats.slice(0, 12).map(c =>
      `<button class="history-item" data-chat-id="${escapeHTML(c.id)}" title="${escapeHTML(c.title)}">${escapeHTML(c.title)}</button>`
    ).join("");
    host.querySelectorAll("[data-chat-id]").forEach(btn => btn.addEventListener("click", () => openChat(btn.dataset.chatId)));
  }
  function openChat(id) {
    state.currentChatId = id; const chat = currentChat();
    $("messages").innerHTML = "";
    if (!chat.messages.length) showWelcome();
    else chat.messages.forEach(m => addMessage(m.role, m.content, false));
    setPage("chat");
  }
  function showWelcome() {
    $("messages").innerHTML = `<div class="welcome" id="welcome"><div class="welcome-mark">✦</div><h2>What can I help you with?</h2><p>Start with a question or choose a suggestion below.</p><div class="suggestion-grid"><button class="suggestion">Explain a difficult topic simply</button><button class="suggestion">Help me write something</button><button class="suggestion">Give me creative ideas</button><button class="suggestion">Help me debug my code</button></div></div>`;
    $("messages").querySelectorAll(".suggestion").forEach(btn => btn.addEventListener("click", () => { $("messageInput").value = btn.textContent; sendChat(); }));
  }
  function addMessage(role, content, persist = true) {
    $("welcome")?.remove();
    const row = document.createElement("div"); row.className = "message " + (role === "user" ? "user" : "assistant");
    const avatar = role === "user" ? "Y" : "A";
    row.innerHTML = `<div class="message-avatar">${avatar}</div><div class="message-content">${escapeHTML(content)}</div>`;
    if (role !== "user") {
      const actions = document.createElement("div"); actions.className = "message-actions";
      const copy = document.createElement("button"); copy.textContent = "Copy"; copy.addEventListener("click", () => copyText(content));
      actions.appendChild(copy); row.querySelector(".message-content").appendChild(actions);
    }
    $("messages").appendChild(row); $("messages").scrollTop = $("messages").scrollHeight;
    if (persist) {
      const chat = currentChat(); chat.messages.push({ role, content }); chat.updated = Date.now();
      if (role === "user" && chat.messages.filter(m => m.role === "user").length === 1) chat.title = content.slice(0, 34) + (content.length > 34 ? "…" : "");
      saveChats(); renderHistory();
    }
  }
  function showThinking() {
    const row = document.createElement("div"); row.className = "message"; row.id = "thinkingRow";
    row.innerHTML = '<div class="message-avatar">A</div><div class="message-content">AURIX is thinking <span class="loading-dots"><i></i><i></i><i></i></span></div>';
    $("messages").appendChild(row); $("messages").scrollTop = $("messages").scrollHeight;
  }
  async function apiPost(path, body) {
    const response = await fetch(API_URL + path, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || data.message || `Request failed (${response.status})`);
    return data;
  }
  async function sendChat(overrideText) {
    if (state.busy) return;
    const input = $("messageInput");
    let text = (overrideText ?? input.value).trim();
    if (state.attachment) text += `\n\nAttached file: ${state.attachment.name}\n${state.attachment.text}`;
    if (!text) return;
    input.value = ""; autoResize(); state.busy = true; $("sendButton").disabled = true;
    currentChat(); addMessage("user", text); showThinking();
    try {
      const chat = currentChat();
      const messages = chat.messages.filter(m => m.role === "user" || m.role === "assistant").slice(-20);
      const data = await apiPost("/chat", { messages });
      $("thinkingRow")?.remove();
      const reply = data.reply || data.response || data.message || "I couldn't create a response.";
      addMessage("assistant", String(reply));
    } catch (err) {
      $("thinkingRow")?.remove();
      addMessage("assistant", `I couldn't connect to the AURIX AI service. ${err.message}\n\nPlease check your internet connection and confirm that the Cloudflare Worker is online.`);
      toast("Chat request failed.");
    } finally {
      state.busy = false; $("sendButton").disabled = false; input.focus();
      state.attachment = null; $("attachmentPreview").hidden = true; $("attachmentPreview").textContent = "";
    }
  }
  function autoResize() {
    const el = $("messageInput"); el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 130) + "px";
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); toast("Copied to clipboard."); }
    catch { toast("Clipboard access is unavailable in this browser."); }
  }
  async function generateImage() {
    const prompt = $("imagePrompt").value.trim();
    if (!prompt) return toast("Enter an image description first.");
    const button = $("generateImage"); button.disabled = true; button.textContent = "Creating…";
    $("imageResult").innerHTML = '<div class="image-placeholder"><span>✦</span><strong>Creating your image…</strong><small>This may take a little while.</small></div>';
    try {
      const size = Number($("imageSize").value);
      const data = await apiPost("/image", { prompt, width: size, height: size });
      if (!data.image) throw new Error(data.error || "The server did not return an image.");
      const mime = data.mimeType || "image/png";
      const src = data.image.startsWith("data:") ? data.image : `data:${mime};base64,${data.image}`;
      $("imageResult").innerHTML = `<img alt="AI-generated image" src="${src}"><div class="output-actions"><button id="downloadImage">Download image</button></div>`;
      $("downloadImage").addEventListener("click", () => {
        const a = document.createElement("a"); a.href = src; a.download = "aurix-ai-image.png"; a.click();
      });
    } catch (err) {
      $("imageResult").innerHTML = `<div class="image-placeholder"><strong>Image generation failed</strong><small>${escapeHTML(err.message)}</small></div>`;
      toast("Image generation failed.");
    } finally { button.disabled = false; button.textContent = "✦ Generate image"; }
  }
  async function runPromptTool(kind) {
    const configs = {
      writer: { input:"writerPrompt", output:"writerOutput", build:() => `Act as a helpful writing assistant. Write a polished ${$("writerType").value.toLowerCase()} based on this request:\n${$("writerPrompt").value}` },
      presentation: { input:"presentationPrompt", output:"presentationOutput", build:() => `Create a useful slide-by-slide presentation outline for a ${$("presentationAudience").value.toLowerCase()}. Include slide titles, concise bullet points and a conclusion. Topic:\n${$("presentationPrompt").value}` },
      document: { input:"documentText", output:"documentOutput", build:() => `${$("documentTask").value}:\n\n${$("documentText").value}` },
      translator: { input:"translateText", output:"translatorOutput", build:() => `Translate the following text into ${$("targetLanguage").value}. Preserve the meaning and tone. Return only the translation:\n\n${$("translateText").value}` }
    };
    const cfg = configs[kind]; if (!cfg || !$(cfg.input).value.trim()) return toast("Please enter some text first.");
    const output = $(cfg.output); output.textContent = "AURIX is working…";
    const button = document.querySelector(`[data-prompt-tool="${kind}"]`); if (button) button.disabled = true;
    try {
      const data = await apiPost("/chat", { message: cfg.build() });
      output.textContent = data.reply || data.response || data.message || "No response returned.";
      const actions = document.createElement("div"); actions.className = "output-actions";
      const copy = document.createElement("button"); copy.textContent = "Copy result"; copy.addEventListener("click", () => copyText(output.firstChild.textContent));
      actions.appendChild(copy); output.appendChild(actions);
    } catch (err) { output.textContent = `Unable to generate content: ${err.message}`; }
    finally { if (button) button.disabled = false; }
  }
  async function checkConnection() {
    try {
      const r = await fetch(API_URL + "/", { method:"GET" });
      if (!r.ok) throw new Error("offline");
      $("connectionStatus").textContent = "AI service connected"; $("statusDot").className = "status-dot online";
    } catch {
      $("connectionStatus").textContent = "Service status unavailable"; $("statusDot").className = "status-dot offline";
    }
  }

  document.querySelectorAll(".nav-item").forEach(btn => btn.addEventListener("click", () => setPage(btn.dataset.page)));
  document.querySelectorAll("[data-open-page]").forEach(btn => btn.addEventListener("click", () => setPage(btn.dataset.openPage)));
  $("newChat").addEventListener("click", () => { state.currentChatId = null; showWelcome(); setPage("chat"); });
  $("clearButton").addEventListener("click", () => { state.currentChatId = null; showWelcome(); toast("New conversation started."); });
  $("clearHistory").addEventListener("click", () => { if (confirm("Clear all saved chat history from this browser?")) { state.chats = []; state.currentChatId = null; saveChats(); renderHistory(); showWelcome(); toast("Chat history cleared."); } });
  $("sendButton").addEventListener("click", () => sendChat());
  $("messageInput").addEventListener("input", autoResize);
  $("messageInput").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } });
  $("documentButton").addEventListener("click", () => $("documentInput").click());
  $("documentInput").addEventListener("change", async e => {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > 700000) { toast("Please attach a file smaller than 700 KB."); return; }
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      toast("PDF text extraction isn't enabled in this version. Paste the text into Document Assistant.");
      e.target.value = ""; return;
    }
    const text = await file.text(); state.attachment = { name:file.name, text:text.slice(0,12000) };
    $("attachmentPreview").hidden = false; $("attachmentPreview").textContent = `Attached: ${file.name} — it will be included with your next message.`;
  });
  $("generateImage").addEventListener("click", generateImage);
  document.querySelectorAll("[data-prompt-tool]").forEach(btn => btn.addEventListener("click", () => runPromptTool(btn.dataset.promptTool)));
  $("menuButton").addEventListener("click", () => $("sidebar").classList.toggle("open"));
  $("settingsButton").addEventListener("click", () => toast("Account settings can be connected when sign-in is added."));
  $("helpButton").addEventListener("click", () => toast("Choose a tool from the sidebar to get started."));
  $("startVoice").addEventListener("click", () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { $("voiceStatus").textContent = "Speech recognition is not supported in this browser. Try a recent version of Chrome."; return; }
    const recognition = new SpeechRecognition(); recognition.lang = "en-IN"; recognition.interimResults = false;
    $("voiceStatus").textContent = "Listening… speak now.";
    recognition.onresult = e => { $("voiceText").value = e.results[0][0].transcript; $("voiceStatus").textContent = "Speech captured. You can edit it before sending."; };
    recognition.onerror = () => { $("voiceStatus").textContent = "Microphone unavailable or permission denied."; };
    recognition.onend = () => { if ($("voiceStatus").textContent === "Listening… speak now.") $("voiceStatus").textContent = "Listening stopped."; };
    recognition.start();
  });
  $("sendVoice").addEventListener("click", () => { const t = $("voiceText").value.trim(); if (!t) return toast("Speak or type something first."); $("messageInput").value = t; setPage("chat"); sendChat(); });
  renderHistory();
  if (state.chats.length) openChat(state.chats[0].id); else showWelcome();
  setPage("home");
  checkConnection();
})();