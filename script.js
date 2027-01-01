(() => {
  "use strict";

  // Keep this URL aligned with your deployed Cloudflare Worker.
  const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";
  const STORAGE_KEY = "aurix_workspace_chats_v1";

  const $ = (id) => document.getElementById(id);
  const state = { page: "home", chats: loadChats(), currentChatId: null, attachment: null, busy: false, cameraStream: null, cameraImage: null, cameraFacing: "environment", presentationSlides: [] };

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
    if (!text && !state.cameraImage) return;
    if (!text && state.cameraImage) text = "Please analyze the attached photo.";
    input.value = ""; autoResize(); state.busy = true; $("sendButton").disabled = true;
    currentChat(); addMessage("user", text); showThinking();
    try {
      const chat = currentChat();
      const messages = chat.messages.filter(m => m.role === "user" || m.role === "assistant").slice(-20);
      const data = await apiPost("/chat", { messages, image: state.cameraImage || null });
      state.cameraImage = null;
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
      state.cameraImage = null;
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

  // PRESENTATION STUDIO
  function parsePresentation(raw, requestedCount) {
    let text = String(raw || "").trim();
    text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    let parsed;
    try { parsed = JSON.parse(text); } catch (_) {
      const match = text.match(/\{[\s\S]*\}/);
      if (match) { try { parsed = JSON.parse(match[0]); } catch (_) {} }
    }
    let slides = parsed && (parsed.slides || parsed.presentation?.slides);
    if (Array.isArray(slides)) {
      return slides.slice(0, requestedCount).map((s, i) => ({
        title: String(s.title || `Slide ${i + 1}`),
        bullets: Array.isArray(s.bullets) ? s.bullets.map(String) :
          String(s.content || s.body || "").split(/\n|•/).map(x => x.trim()).filter(Boolean)
      }));
    }
    // Fallback parser for numbered/markdown slide outlines.
    const chunks = text.split(/(?=^\s*(?:slide\s*)?\d+\s*[:.)-]\s*)/im).filter(Boolean);
    const converted = chunks.map((chunk, i) => {
      const lines = chunk.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
      const title = (lines.shift() || `Slide ${i + 1}`).replace(/^(?:slide\s*)?\d+\s*[:.)-]\s*/i, "").replace(/^#+\s*/, "");
      return { title, bullets: lines.map(x => x.replace(/^[-*•]\s*/, "")).filter(Boolean) };
    });
    if (converted.length >= 2) return converted.slice(0, requestedCount);
    throw new Error("The AI response wasn't in slide format. Please try generating again.");
  }

  function renderPresentation(slides) {
    const output = $("presentationOutput");
    output.innerHTML = "";
    const preview = document.createElement("div");
    preview.className = "presentation-preview";
    slides.forEach((slide, index) => {
      const card = document.createElement("article");
      card.className = "presentation-slide";
      const number = document.createElement("span");
      number.className = "slide-number";
      number.textContent = `AURIX AI  •  SLIDE ${String(index + 1).padStart(2, "0")}`;
      const title = document.createElement("h3");
      title.textContent = slide.title;
      const body = document.createElement("p");
      body.textContent = slide.bullets.map(b => "• " + b).join("\n") || " ";
      card.append(number, title, body);
      preview.appendChild(card);
    });
    const actions = document.createElement("div");
    actions.className = "presentation-actions";
    const download = document.createElement("button");
    download.type = "button";
    download.textContent = "↓ Download PowerPoint (.pptx)";
    download.addEventListener("click", exportPresentation);
    actions.appendChild(download);
    output.append(preview, actions);
  }

  async function createPresentation() {
    const topic = $("presentationPrompt").value.trim();
    if (!topic) return toast("Enter a presentation topic first.");
    const button = $("createPresentation");
    const output = $("presentationOutput");
    const count = Number($("presentationSlideCount").value);
    const audience = $("presentationAudience").value;
    button.disabled = true;
    button.textContent = "Creating slides…";
    output.textContent = "AURIX is researching your topic and building the slides…";
    try {
      const prompt = `Create a complete ${count}-slide presentation for ${audience} about: ${topic}.
Return ONLY valid JSON, no markdown fences, in this exact structure:
{"slides":[{"title":"Slide title","bullets":["short useful point","short useful point","short useful point"]}]}
Return exactly ${count} slides. Make the content specific, accurate, useful and progressive. Include an introduction and a conclusion. Keep each slide concise and do not use placeholder text.`;
      const data = await apiPost("/chat", { message: prompt });
      const answer = data.reply || data.response || data.message || data.result || "";
      if (!answer) throw new Error("The AI service returned an empty answer.");
      state.presentationSlides = parsePresentation(answer, count);
      renderPresentation(state.presentationSlides);
      toast("Presentation created. You can preview and download it.");
    } catch (err) {
      output.textContent = `Couldn't create the presentation: ${err.message}. Check that your AI Worker is online and try again.`;
      toast("Presentation generation failed.");
    } finally {
      button.disabled = false;
      button.textContent = "✦ Create presentation";
    }
  }

  async function exportPresentation() {
    if (!state.presentationSlides.length) return toast("Create a presentation first.");
    if (typeof pptxgen === "undefined") return toast("PowerPoint export library didn't load. Check your internet connection.");
    const pptx = new pptxgen();
    pptx.layout = "LAYOUT_WIDE";
    pptx.author = "AURIX AI";
    pptx.subject = "AI generated presentation";
    pptx.title = $("presentationPrompt").value.trim() || "AURIX AI Presentation";
    state.presentationSlides.forEach((item, index) => {
      const slide = pptx.addSlide();
      slide.background = { color: "FFFFFF" };
      slide.addShape(pptx.ShapeType.rect, { x:0, y:0, w:13.333, h:0.16, line:{color:"6955F5",transparency:100}, fill:{color:"6955F5"} });
      slide.addText(`AURIX AI  •  ${String(index + 1).padStart(2,"0")}`, {
        x:0.65,y:0.45,w:11.9,h:0.28,fontFace:"Aptos",fontSize:10,bold:true,color:"6955F5",charSpacing:1.4
      });
      slide.addText(item.title, {
        x:0.7,y:1.05,w:11.9,h:1.05,fontFace:"Aptos Display",fontSize:index===0?32:28,
        bold:true,color:"24223A",breakLine:false,fit:"shrink",margin:0
      });
      const bulletText = item.bullets.length ? item.bullets.map(x => ({text:x,options:{bullet:{indent:18},hanging:4,breakLine:true}})) : [{text:"",options:{}}];
      slide.addText(bulletText, {
        x:0.85,y:2.45,w:11.5,h:3.9,fontFace:"Aptos",fontSize:19,color:"55536A",
        paraSpaceAfterPt:15,breakLine:false,fit:"shrink",valign:"mid",margin:0.08
      });
      slide.addText("Made with AURIX AI", {x:9.7,y:7.05,w:2.9,h:0.2,fontSize:9,color:"9692AA",align:"right"});
    });
    try {
      await pptx.writeFile({ fileName: "AURIX-AI-Presentation.pptx" });
      toast("PowerPoint downloaded.");
    } catch (err) { toast("PowerPoint export failed: " + err.message); }
  }

  // CAMERA: live preview, capture, attach to the next chat message.
  async function stopCamera() {
    if (state.cameraStream) {
      state.cameraStream.getTracks().forEach(track => track.stop());
      state.cameraStream = null;
    }
    $("cameraVideo").srcObject = null;
  }
  async function openCamera() {
    const modal = $("cameraModal");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    $("cameraStatus").textContent = "Requesting camera permission…";
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Live camera needs HTTPS and a browser with camera support. Use the photo picker instead.");
      await stopCamera();
      state.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: state.cameraFacing, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      $("cameraVideo").srcObject = state.cameraStream;
      $("cameraStatus").textContent = "Camera ready. Capture a photo when you're ready.";
    } catch (err) {
      $("cameraStatus").textContent = err.message || "Camera permission was not granted.";
      toast("Camera unavailable. You can still choose a photo.");
    }
  }
  async function closeCamera() {
    await stopCamera();
    $("cameraModal").classList.remove("open");
    $("cameraModal").setAttribute("aria-hidden", "true");
  }
  async function captureCameraPhoto() {
    const video = $("cameraVideo");
    if (!video.videoWidth) return toast("Wait for the camera preview to load.");
    const canvas = $("cameraCanvas");
    const scale = Math.min(1, 1280 / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    state.cameraImage = canvas.toDataURL("image/jpeg", 0.82);
    $("attachmentPreview").hidden = false;
    $("attachmentPreview").innerHTML = `<div class="image-attachment"><img src="${state.cameraImage}" alt="Captured photo preview"><span>Photo attached</span><button type="button" id="removeCameraPhoto">Remove</button></div>`;
    $("removeCameraPhoto").addEventListener("click", () => {
      state.cameraImage = null; $("attachmentPreview").hidden = true; $("attachmentPreview").textContent = "";
    });
    await closeCamera();
    setPage("chat");
    toast("Photo attached. Add a message and send it to AURIX.");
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
  $("newChat").addEventListener("click", () => { state.currentChatId = null; state.cameraImage = null; $("attachmentPreview").hidden = true; $("attachmentPreview").textContent = ""; showWelcome(); setPage("chat"); });
  $("clearButton").addEventListener("click", () => { state.currentChatId = null; state.cameraImage = null; $("attachmentPreview").hidden = true; $("attachmentPreview").textContent = ""; showWelcome(); toast("New conversation started."); });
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
  $("createPresentation").addEventListener("click", createPresentation);
  $("cameraButton").addEventListener("click", openCamera);
  $("closeCamera").addEventListener("click", closeCamera);
  $("capturePhoto").addEventListener("click", captureCameraPhoto);
  $("switchCamera").addEventListener("click", async () => {
    state.cameraFacing = state.cameraFacing === "environment" ? "user" : "environment";
    await openCamera();
  });
  $("cameraModal").addEventListener("click", e => { if (e.target === $("cameraModal")) closeCamera(); });
  $("cameraFileInput").addEventListener("change", e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("Choose an image file.");
    if (file.size > 8 * 1024 * 1024) return toast("Choose an image smaller than 8 MB.");
    const reader = new FileReader();
    reader.onload = () => {
      state.cameraImage = reader.result;
      $("attachmentPreview").hidden = false;
      $("attachmentPreview").innerHTML = `<div class="image-attachment"><img src="${state.cameraImage}" alt="Photo preview"><span>Photo attached</span><button type="button" id="removeCameraPhoto">Remove</button></div>`;
      $("removeCameraPhoto").addEventListener("click", () => {
        state.cameraImage = null; $("attachmentPreview").hidden = true; $("attachmentPreview").textContent = "";
      });
      toast("Photo attached. Send a message to AURIX.");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  });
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