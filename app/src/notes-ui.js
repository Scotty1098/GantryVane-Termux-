import { listenOnce } from "./voice.js";

function token() {
  return localStorage.getItem("gv_session_token") || "";
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      Authorization: "Bearer " + token(),
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Notes request failed.");
  return data;
}

function renderMarkdown(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/^### (.*)$/gm, "<strong>$1</strong>")
    .replace(/^## (.*)$/gm, "<strong>$1</strong>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/^- \[ \]/gm, "☐")
    .replace(/^- \[x\]/gim, "☑")
    .replace(/\n/g, "<br>");
}

export function notesPanelHtml() {
  return `
    <main class="gantry-chat" id="gantryNotesPanel" hidden>
      <div class="gantry-chat-heading">
        <h2>Notes</h2>
        <p>Private notes with markdown, checklists, pins, and autosave. Only you can read them.</p>
      </div>
      <div class="gantry-notes-toolbar">
        <input id="gantryNotesSearch" type="search" placeholder="Search notes">
        <button id="gantryNotesNew" type="button">New note</button>
        <button id="gantryNotesWorld" type="button">World Notes</button>
      </div>
      <div id="gantryNotesList" class="gantry-small">Loading notes…</div>
      <div id="gantryWorldNotes" class="gantry-small" hidden></div>
      <form id="gantryNotesEditor" hidden>
        <input id="gantryNotesTitle" maxlength="120" placeholder="Note title" required>
        <label class="gantry-small"><input id="gantryNotesChecklist" type="checkbox"> Checklist</label>
        <textarea id="gantryNotesBody" rows="8" maxlength="8000" placeholder="Write markdown or checklist items"></textarea>
        <div id="gantryNotesPreview" class="gantry-small"></div>
        <p id="gantryNotesStatus" class="gantry-small">Autosave is on.</p>
        <div class="gantry-timer-actions">
          <button id="gantryNotesPin" type="button">Pin</button>
          <button id="gantryNotesDictate" type="button">Dictate</button>
          <button id="gantryNotesSummarize" type="button">Ask AI: Summarize</button>
          <button id="gantryNotesExpand" type="button">Ask AI: Expand</button>
          <button id="gantryNotesTasks" type="button">Ask AI: Tasks</button>
          <button id="gantryNotesDelete" type="button">Delete</button>
        </div>
        <pre id="gantryNotesAiOut" class="gantry-code-out" hidden></pre>
      </form>
    </main>
  `;
}

export function bindNotesPanel() {
  const list = document.querySelector("#gantryNotesList");
  const editor = document.querySelector("#gantryNotesEditor");
  const title = document.querySelector("#gantryNotesTitle");
  const body = document.querySelector("#gantryNotesBody");
  const preview = document.querySelector("#gantryNotesPreview");
  const status = document.querySelector("#gantryNotesStatus");
  const search = document.querySelector("#gantryNotesSearch");
  const world = document.querySelector("#gantryWorldNotes");
  const checklist = document.querySelector("#gantryNotesChecklist");
  const aiOut = document.querySelector("#gantryNotesAiOut");
  if (!list || !editor) return;

  let current = null;
  let saveTimer = null;

  function showPreview() {
    preview.innerHTML = renderMarkdown(body.value);
  }

  async function loadNotes() {
    const q = search.value.trim();
    const result = await api("/api/personal-ai/notes" + (q ? "?q=" + encodeURIComponent(q) : ""));
    list.replaceChildren();
    if (!result.notes.length) {
      list.textContent = "No notes yet.";
      return;
    }
    for (const note of result.notes) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = (note.pinned ? "📌 " : "") + note.title;
      button.addEventListener("click", () => openNote(note));
      list.appendChild(button);
    }
  }

  function openNote(note) {
    current = note;
    editor.hidden = false;
    title.value = note.title;
    body.value = note.body;
    checklist.checked = note.kind === "checklist";
    showPreview();
    status.textContent = "Editing. Changes autosave.";
  }

  async function saveNow() {
    if (!title.value.trim() || !body.value.trim()) return;
    const payload = {
      title: title.value.trim(),
      body: body.value.trim(),
      kind: checklist.checked ? "checklist" : "markdown",
      pinned: current && current.pinned ? 1 : 0
    };
    if (current && current.id) {
      const result = await api("/api/personal-ai/notes/" + current.id, {
        method: "PATCH",
        body: JSON.stringify(payload)
      });
      current = result.note;
    } else {
      const result = await api("/api/personal-ai/notes", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      current = result.note;
    }
    status.textContent = "Saved.";
    await loadNotes();
  }

  function scheduleSave() {
    showPreview();
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveNow().catch(error => { status.textContent = error.message; });
    }, 600);
  }

  document.querySelector("#gantryNotesNew").addEventListener("click", () => {
    current = { pinned: 0 };
    editor.hidden = false;
    title.value = "";
    body.value = checklist.checked ? "- [ ] " : "";
    showPreview();
    status.textContent = "New note. Type a title and body to autosave.";
  });

  search.addEventListener("input", () => {
    loadNotes().catch(error => { list.textContent = error.message; });
  });
  title.addEventListener("input", scheduleSave);
  body.addEventListener("input", scheduleSave);
  checklist.addEventListener("change", scheduleSave);

  document.querySelector("#gantryNotesPin").addEventListener("click", async () => {
    if (!current || !current.id) {
      status.textContent = "Save the note before pinning it.";
      return;
    }
    current.pinned = current.pinned ? 0 : 1;
    await saveNow();
  });

  document.querySelector("#gantryNotesDelete").addEventListener("click", async () => {
    if (!current || !current.id) {
      editor.hidden = true;
      return;
    }
    await api("/api/personal-ai/notes/" + current.id, { method: "DELETE" });
    current = null;
    editor.hidden = true;
    await loadNotes();
  });

  document.querySelector("#gantryNotesDictate").addEventListener("click", async () => {
    try {
      status.textContent = "Listening…";
      const spoken = await listenOnce();
      if (spoken) {
        body.value = (body.value ? body.value + "\n" : "") + spoken;
        scheduleSave();
      }
      status.textContent = "Dictation added.";
    } catch (error) {
      status.textContent = error.message;
    }
  });

  async function ask(action) {
    if (!current || !current.id) {
      status.textContent = "Save the note before asking AI.";
      return;
    }
    aiOut.hidden = false;
    aiOut.textContent = "Asking AI…";
    try {
      const result = await api("/api/personal-ai/notes/" + current.id + "/ask", {
        method: "POST",
        body: JSON.stringify({
          action,
          replyLanguage: localStorage.getItem("gv_reply_language") || "English"
        })
      });
      aiOut.textContent = result.result;
    } catch (error) {
      aiOut.textContent = error.message;
    }
  }

  document.querySelector("#gantryNotesSummarize").addEventListener("click", () => { void ask("summarize"); });
  document.querySelector("#gantryNotesExpand").addEventListener("click", () => { void ask("expand"); });
  document.querySelector("#gantryNotesTasks").addEventListener("click", () => { void ask("tasks"); });

  document.querySelector("#gantryNotesWorld").addEventListener("click", async () => {
    try {
      const response = await fetch("/api/world/live-notes", {
        headers: { Authorization: "Bearer " + token() }
      });
      if (response.status === 404) {
        world.hidden = true;
        status.textContent = "World Notes are not available yet.";
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        world.hidden = true;
        status.textContent = data.error || "World Notes could not be loaded.";
        return;
      }
      world.hidden = false;
      const notes = data.notes || data.items || [];
      world.textContent = notes.length
        ? notes.map(item => (item.title || "World note") + ": " + (item.body || item.text || "")).join("\n")
        : "No public World Notes yet.";
    } catch (error) {
      world.hidden = true;
      status.textContent = error.message;
    }
  });

  loadNotes().catch(error => { list.textContent = error.message; });
}
