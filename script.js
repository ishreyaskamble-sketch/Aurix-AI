/* =========================================
   AURIX AI - FRONTEND ENGINE
========================================= */

// Your existing Cloudflare Worker
const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";

// Backend integration:
// This frontend sends POST requests to the Worker root.
// Expected request: { action, message, ... }
// Adapt the request/response mapping below if your Worker
// currently uses different action names or field names.

const $ = id => document.getElementById(id);

let chats = JSON.parse(localStorage.getItem("aurix_chats") || "[]");
let currentChat = [];
let attachment = null;
let attachmentUrl = null;
let generatedSlides = [];

const messages = $("messages");
const input = $("messageInput");

// API CONNECTION

async function callAI(action, data = {}) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...data })
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || result.message || "AI request failed");
  }

  return result;
}

function getAIText(data) {
  return data.response ||
    data.reply ||
    data.message ||
    data.text ||
    data.result ||
    data.content ||
    "";
}

// CHAT INTERFACE

function addMessage(role, content, image = null) {
  $("welcome").style.display = "none";

  const div = document.createElement("div");
  div.className = "message " + role;

  const text = document.createElement("div");
  text.textContent = content;
  div.appendChild(text);

  if (image) {
    const img = document.createElement("img");
    img.src = image;
    img.alt = "Attached image";
    div.appendChild(img);
  }

  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div;
}

function showHistory() {
  $("history").innerHTML = "";

  chats.forEach((chat, index) => {
    const item = document.createElement("div");
    item.className = "history-item";
    item.textContent = chat.title || "New conversation";
    item.onclick = () => loadChat(index);
    $("history").appendChild(item);
  });
}

function saveChat() {
  if (!currentChat.length) return;

  const first = currentChat.find(m => m.role === "user");
  const title = first ? first.content.slice(0, 32) : "New conversation";

  if (chats.length && chats[0].id === currentChat.id) {
    chats[0] = {
      id: currentChat.id,
      title,
      messages: currentChat
    };
  } else {
    chats.unshift({
      id: currentChat.id,
      title,
      messages: currentChat
    });
  }

  chats = chats.slice(0, 30);
  localStorage.setItem("aurix_chats", JSON.stringify(chats));
  showHistory();
}

function loadChat(index) {
  currentChat = chats[index].messages || [];
  messages.innerHTML = "";

  $("welcome").style.display = currentChat.length ? "none" : "flex";

  currentChat.forEach(m => addMessage(m.role, m.content));
  closeSidebar();
}

function startNewChat() {
  currentChat = [];
  currentChat.id = Date.now();
  messages.innerHTML = "";
  $("welcome").style.display = "flex";
  clearAttachment();
}

async function sendMessage() {
  const text = input.value.trim();

  if (!text && !attachment) return;

  const image = attachment;
  const file = attachmentFile;

  const userText = text || "Please analyze this image.";

  addMessage("user", userText, image);

  currentChat.push({
    role: "user",
    content: userText
  });

  input.value = "";
  input.style.height = "auto";

  clearAttachment();

  const thinking = addMessage("ai", "AURIX is thinking...");

  try {
    const data = await callAI("chat", {
      message: userText,
      history: currentChat.slice(-12),
      image: image || null,
      fileName: file ? file.name : null
    });

    const answer = getAIText(data);

    if (!answer) throw new Error("Your Worker returned no AI response.");

    thinking.querySelector("div").textContent = answer;

    currentChat.push({
      role: "assistant",
      content: answer
    });

    saveChat();

  } catch (error) {
    thinking.querySelector("div").textContent =
      "Connection error: " + error.message +
      "\n\nCheck your Cloudflare Worker API configuration.";
  }
}

$("sendButton").addEventListener("click", sendMessage);

input.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 140) + "px";
});

$("newChat").onclick = startNewChat;

document.querySelectorAll("[data-prompt]").forEach(button => {
  button.onclick = () => {
    input.value = button.dataset.prompt;
    sendMessage();
  };
});

// FILE UPLOAD AND CAMERA

let attachmentFile = null;

function previewFile(file) {
  if (!file) return;

  if (file.size > 10 * 1024 * 1024) {
    alert("Please select a file smaller than 10 MB.");
    return;
  }

  if (!file.type.startsWith("image/")) {
    alert("This version supports image attachments only.");
    return;
  }

  attachmentFile = file;

  if (attachmentUrl) URL.revokeObjectURL(attachmentUrl);
  attachmentUrl = URL.createObjectURL(file);

  const reader = new FileReader();

  reader.onload = () => {
    attachment = reader.result;

    $("attachmentPreview").innerHTML = "";

    const img = document.createElement("img");
    img.src = attachment;
    img.alt = "Image preview";

    $("attachmentPreview").appendChild(img);
  };

  reader.readAsDataURL(file);
}

function clearAttachment() {
  attachment = null;
  attachmentFile = null;

  if (attachmentUrl) {
    URL.revokeObjectURL(attachmentUrl);
    attachmentUrl = null;
  }

  $("attachmentPreview").innerHTML = "";
  $("fileInput").value = "";
  $("cameraInput").value = "";
}

$("attachButton").onclick = () => $("fileInput").click();

$("cameraButton").onclick = () => {
  // On mobile this opens the camera when supported.
  // On desktop it opens the image picker.
  $("cameraInput").click();
};

$("fileInput").onchange = e => previewFile(e.target.files[0]);
$("cameraInput").onchange = e => previewFile(e.target.files[0]);

// NAVIGATION

function openPage(name) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.remove("active-page");
  });

  document.querySelectorAll(".nav-item").forEach(b => {
    b.classList.toggle("active", b.dataset.page === name);
  });

  $(name + "Page").classList.add("active-page");

  const titles = {
    chat: "AI Chat",
    image: "Image Generator",
    presentation: "Presentation Maker"
  };

  $("pageTitle").textContent = titles[name];
  closeSidebar();
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.onclick = () => openPage(button.dataset.page);
});

$("menuButton").onclick = () => {
  $("sidebar").classList.add("open");
  $("overlay").classList.add("show");
};

function closeSidebar() {
  $("sidebar").classList.remove("open");
  $("overlay").classList.remove("show");
}

$("closeSidebar").onclick = closeSidebar;
$("overlay").onclick = closeSidebar;

// IMAGE GENERATOR

$("generateImage").onclick = async () => {
  const prompt = $("imagePrompt").value.trim();

  if (!prompt) {
    alert("Enter an image description first.");
    return;
  }

  const result = $("imageResult");
  result.textContent = "Creating your image...";

  try {
    const data = await callAI("image", { prompt });

    const imageUrl =
      data.imageUrl ||
      data.image ||
      data.url ||
      data.result;

    if (!imageUrl) throw new Error("No image returned by Worker.");

    result.innerHTML = "";

    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = prompt;

    result.appendChild(img);

  } catch (error) {
    result.textContent = "Image generation failed: " + error.message;
  }
};

// PRESENTATION GENERATOR

function makeLocalSlides(topic, count) {
  const cleanTopic = topic.trim();

  const headings = [
    "Introduction",
    "Background and overview",
    "Key concepts",
    "How it works",
    "Important applications",
    "Advantages",
    "Challenges and limitations",
    "Real-world examples",
    "Future possibilities",
    "Conclusion",
    "Key takeaways",
    "Thank you"
  ];

  return Array.from({ length: count }, (_, i) => {
    if (i === 0) {
      return {
        title: cleanTopic,
        content: "An overview and exploration of " + cleanTopic
      };
    }

    if (i === count - 1) {
      return {
        title: "Thank You",
        content: "Thank you for your attention!\nQuestions and discussion"
      };
    }

    return {
      title: headings[(i - 1) % headings.length],
      content:
        "Explore " + cleanTopic + " through this important topic.\n\n" +
        "• Understand the main ideas\n" +
        "• Explore examples and applications\n" +
        "• Consider its importance and impact"
    };
  });
}

function normalizeSlides(data, topic, count) {
  let slides = data.slides || data.presentation?.slides;

  if (typeof slides === "string") {
    try {
      slides = JSON.parse(slides);
    } catch {
      slides = null;
    }
  }

  if (!Array.isArray(slides) || !slides.length) {
    throw new Error("The AI did not return a valid slides array.");
  }

  return slides.slice(0, count).map((slide, index) => ({
    title: String(slide.title || `Slide ${index + 1}`),
    content: String(
      slide.content ||
      slide.body ||
      (Array.isArray(slide.bullets) ? slide.bullets.join("\n") : "")
    )
  }));
}

function renderSlides(slides, theme) {
  const preview = $("slidesPreview");
  preview.innerHTML = "";

  slides.forEach((slide, index) => {
    const card = document.createElement("article");
    card.className = "slide " + theme;

    const number = document.createElement("small");
    number.textContent = "SLIDE " + (index + 1);

    const heading = document.createElement("h3");
    heading.textContent = slide.title;

    const content = document.createElement("p");
    content.textContent = slide.content;

    card.append(number, heading, content);
    preview.appendChild(card);
  });
}

$("createPresentation").onclick = async () => {
  const topic = $("presentationPrompt").value.trim();
  const count = Number($("slideCount").value);
  const theme = $("slideTheme").value;
  const status = $("presentationStatus");

  if (!topic) {
    alert("Enter a presentation topic.");
    return;
  }

  const button = $("createPresentation");
  button.disabled = true;
  button.textContent = "Creating...";
  status.textContent = "Asking AURIX AI to create your slides...";

  try {
    const data = await callAI("presentation", {
      prompt: topic,
      slideCount: count,
      theme,
      format: "json"
    });

    generatedSlides = normalizeSlides(data, topic, count);
    status.textContent = "AI presentation created successfully.";

  } catch (error) {
    // A local template still allows PPTX export if the
    // presentation API is not implemented yet.
    generatedSlides = makeLocalSlides(topic, count);
    status.textContent =
      "Using a local presentation template because AI generation failed: " +
      error.message;
  }

  renderSlides(generatedSlides, theme);

  $("presentationOutput").classList.remove("hidden");

  button.disabled = false;
  button.textContent = "✦ Create presentation";

  $("presentationOutput").scrollIntoView({ behavior: "smooth" });
};

// POWERPOINT EXPORT

$("downloadPresentation").onclick = async () => {
  if (!generatedSlides.length) return;

  if (typeof pptxgen === "undefined") {
    alert("PowerPoint library did not load. Check your internet connection.");
    return;
  }

  const pptx = new pptxgen();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "AURIX AI";
  pptx.subject = "AI Generated Presentation";
  pptx.title = $("presentationPrompt").value || "AURIX Presentation";

  const theme = $("slideTheme").value;

  const themes = {
    purple: { background: "6545C8", text: "FFFFFF" },
    blue: { background: "2858A5", text: "FFFFFF" },
    minimal: { background: "FFFFFF", text: "28243D" }
  };

  const colors = themes[theme];

  generatedSlides.forEach((item, index) => {
    const slide = pptx.addSlide();

    slide.background = { color: colors.background };

    slide.addText("AURIX AI  •  " + String(index + 1).padStart(2, "0"), {
      x: 0.6, y: 0.35, w: 11.8, h: 0.3,
      fontSize: 10,
      color: theme === "minimal" ? "7055E8" : "E6DFFF",
      bold: true
    });

    slide.addText(item.title, {
      x: 0.7, y: 1.25, w: 11.7, h: 1.1,
      fontFace: "Aptos Display",
      fontSize: index === 0 ? 34 : 29,
      bold: true,
      color: colors.text,
      breakLine: false,
      fit: "shrink"
    });

    slide.addText(item.content, {
      x: 0.8, y: 2.8, w: 11.4, h: 3.4,
      fontFace: "Aptos",
      fontSize: 19,
      color: colors.text,
      breakLine: false,
      valign: "mid",
      margin: 0.1,
      fit: "shrink"
    });

    slide.addText("AURIX AI", {
      x: 10.4, y: 6.9, w: 2.1, h: 0.25,
      fontSize: 9,
      color: theme === "minimal" ? "7055E8" : "E6DFFF",
      align: "right"
    });
  });

  try {
    await pptx.writeFile({
      fileName: "AURIX-AI-Presentation.pptx"
    });
  } catch (error) {
    alert("Download failed: " + error.message);
  }
};

// STARTUP

showHistory();
currentChat.id = Date.now();
