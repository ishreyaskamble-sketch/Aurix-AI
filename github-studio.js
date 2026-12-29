const API_URL = "https://nova-ai-backend.ishreyaskamble.workers.dev";

const searchInput = document.getElementById("repoSearch");
const searchButton = document.getElementById("searchButton");
const searchStatus = document.getElementById("searchStatus");
const results = document.getElementById("repoResults");
const resultCount = document.getElementById("resultCount");

const repoInfo = document.getElementById("repoInfo");
const fileList = document.getElementById("fileList");
const filePath = document.getElementById("filePath");

const codePanel = document.getElementById("codePanel");
const codeContent = document.getElementById("codeContent");
const codeFilename = document.getElementById("codeFilename");
const aiExplanation = document.getElementById("aiExplanation");

let selectedRepo = null;
let currentCode = "";
let currentFilename = "";

async function githubFetch(url) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json"
    }
  });

  if (!response.ok) {
    if (response.status === 403 || response.status === 429) {
      throw new Error("GitHub API rate limit reached. Please wait and try again.");
    }

    if (response.status === 404) {
      throw new Error("Repository or file not found.");
    }

    throw new Error("GitHub request failed: HTTP " + response.status);
  }

  return response.json();
}

function showStatus(message) {
  searchStatus.textContent = message;
}

function makeElement(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

// SEARCH PUBLIC REPOSITORIES

async function searchRepositories() {
  const query = searchInput.value.trim();

  if (!query) {
    showStatus("Enter a repository name or topic first.");
    return;
  }

  searchButton.disabled = true;
  searchButton.textContent = "Searching...";
  results.innerHTML = "";
  resultCount.textContent = "Searching...";
  showStatus("Searching public GitHub repositories...");

  try {
    const data = await githubFetch(
      "https://api.github.com/search/repositories?q=" +
      encodeURIComponent(query) +
      "&sort=stars&order=desc&per_page=12"
    );

    resultCount.textContent = data.total_count + " found";

    if (!data.items.length) {
      showStatus("No repositories found. Try another search.");
      return;
    }

    showStatus("Showing the most relevant results.");

    data.items.forEach(repo => {
      const card = makeElement("article", "gh-repo-card");

      const title = makeElement("h3", "", repo.full_name);
      const description = makeElement(
        "p",
        "",
        repo.description || "No description provided."
      );

      const meta = makeElement("div", "gh-meta");

      meta.append(
        makeElement("span", "", "★ " + repo.stargazers_count),
        makeElement("span", "", "⑂ " + repo.forks_count),
        makeElement("span", "", repo.language || "Unknown language")
      );

      const openButton = makeElement(
        "button",
        "",
        "Explore repository →"
      );

      openButton.addEventListener("click", () => {
        openRepository(repo);
      });

      card.append(title, description, meta, openButton);
      results.appendChild(card);
    });

  } catch (error) {
    showStatus(error.message);
    resultCount.textContent = "Search unavailable";
  } finally {
    searchButton.disabled = false;
    searchButton.textContent = "Search";
  }
}

// OPEN REPOSITORY

async function openRepository(repo) {
  selectedRepo = repo;
  fileList.innerHTML = "";
  codePanel.hidden = true;

  repoInfo.innerHTML = "";

  const heading = makeElement("strong", "", repo.full_name);
  const description = makeElement(
    "p",
    "",
    repo.description || "No description available."
  );

  const link = makeElement("a", "", "Open on GitHub ↗");
  link.href = repo.html_url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  repoInfo.append(heading, description, link);

  await loadFolder("");
  document.getElementById("browser").scrollIntoView({
    behavior: "smooth"
  });
}

// LOAD FOLDER

async function loadFolder(path) {
  if (!selectedRepo) return;

  fileList.innerHTML = "Loading files...";
  codePanel.hidden = true;
  filePath.textContent = "/" + path;

  const url =
    "https://api.github.com/repos/" +
    encodeURIComponent(selectedRepo.owner.login) + "/" +
    encodeURIComponent(selectedRepo.name) +
    "/contents/" +
    path.split("/").map(encodeURIComponent).join("/");

  try {
    const items = await githubFetch(url);

    if (!Array.isArray(items)) {
      showFile(items);
      return;
    }

    fileList.innerHTML = "";

    if (path) {
      const back = makeElement("button", "gh-file", "⬅ Parent folder");
      back.addEventListener("click", () => {
        const parent = path.split("/").slice(0, -1).join("/");
        loadFolder(parent);
      });
      fileList.appendChild(back);
    }

    items.sort((a, b) => {
      if (a.type === b.type) return a.name.localeCompare(b.name);
      return a.type === "dir" ? -1 : 1;
    });

    items.forEach(item => {
      const button = makeElement(
        "button",
        "gh-file",
        (item.type === "dir" ? "📁 " : "📄 ") + item.name
      );

      const label = makeElement(
        "small",
        "",
        item.type === "dir" ? "Folder" : "File"
      );

      button.appendChild(label);

      button.addEventListener("click", () => {
        if (item.type === "dir") {
          loadFolder(item.path);
        } else {
          showFile(item);
        }
      });

      fileList.appendChild(button);
    });

  } catch (error) {
    fileList.textContent = error.message;
  }
}

// READ SOURCE FILE

async function showFile(file) {
  fileList.innerHTML = "Loading file...";
  codePanel.hidden = true;

  try {
    let data = await githubFetch(file.url);

    if (data.type !== "file" || !data.content) {
      throw new Error("This file cannot be previewed here.");
    }

    const bytes = Uint8Array.from(
      atob(data.content.replace(/\s/g, "")),
      character => character.charCodeAt(0)
    );

    currentCode = new TextDecoder().decode(bytes);
    currentFilename = file.name;

    if (currentCode.length > 300000) {
      throw new Error("This file is too large to preview.");
    }

    codeFilename.textContent = file.name;
    codeContent.textContent = currentCode;
    codePanel.hidden = false;
    fileList.innerHTML = "";

    filePath.textContent = file.path;

  } catch (error) {
    fileList.textContent = error.message;
  }
}

// COPY CODE

document.getElementById("copyCode").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(currentCode);
    document.getElementById("copyCode").textContent = "Copied!";
    setTimeout(() => {
      document.getElementById("copyCode").textContent = "Copy code";
    }, 1500);
  } catch {
    alert("Could not copy code. Please select and copy it manually.");
  }
});

// ASK AURIX TO EXPLAIN CODE

document.getElementById("explainCode").addEventListener("click", async () => {
  if (!currentCode) return;

  const button = document.getElementById("explainCode");
  button.disabled = true;
  button.textContent = "AURIX is thinking...";
  aiExplanation.textContent = "Preparing an explanation...";

  try {
    const prompt =
      "Explain this public GitHub source file in beginner-friendly language. " +
      "Describe what it does, its important parts, and how they work. " +
      "Do not execute the code. File: " + currentFilename +
      "\n\nSOURCE CODE:\n" + currentCode.slice(0, 18000);

    const response = await fetch(API_URL + "/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: prompt }]
      })
    });

    const data = await response.json();

    if (!response.ok || !data.reply) {
      throw new Error(data.error || "AURIX could not explain this file.");
    }

    aiExplanation.textContent = data.reply;

  } catch (error) {
    aiExplanation.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = "Explain this code";
  }
});

// CLOSE REPOSITORY

document.getElementById("closeRepo").addEventListener("click", () => {
  selectedRepo = null;
  fileList.innerHTML = "";
  repoInfo.textContent = "Select a repository to explore its files.";
  filePath.textContent = "";
  codePanel.hidden = true;
});

// SEARCH EVENTS

searchButton.addEventListener("click", searchRepositories);

searchInput.addEventListener("keydown", event => {
  if (event.key === "Enter") searchRepositories();
});

console.log("AURIX GitHub Studio loaded.");
