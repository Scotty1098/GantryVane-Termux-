const TYPES = {
  writer: { label: "GANTRY Writer", title: "Untitled document", hint: "Write, format, and save your document." },
  sheets: { label: "GANTRY Sheets", title: "Untitled spreadsheet", hint: "Edit cells and use basic formulas such as =SUM(A1:A5)." },
  slides: { label: "GANTRY Slides", title: "Untitled presentation", hint: "Build a presentation one slide at a time." }
};

export function mountOfficeStudio(root, { api }) {
  if (!root || root.dataset.mounted === "true") return;
  root.dataset.mounted = "true";
  root.innerHTML = `
    <section class="gantry-office">
      <header class="gantry-chat-heading">
        <h2>GANTRY Office Studio</h2>
        <p>Create and save your own documents, spreadsheets, and presentations inside GANTRY.</p>
      </header>
      <nav class="gantry-office-tabs" aria-label="Office tools">
        <button type="button" data-office-type="writer" class="active">Writer</button>
        <button type="button" data-office-type="sheets">Sheets</button>
        <button type="button" data-office-type="slides">Slides</button>
      </nav>
      <div class="gantry-office-toolbar">
        <label>File name <input id="gantryOfficeTitle" maxlength="120" value="Untitled document"></label>
        <button id="gantryOfficeSave" type="button">Save to Workspace</button>
        <button id="gantryOfficeExport" type="button">Export</button>
      </div>
      <p id="gantryOfficeHint" class="gantry-small"></p>
      <div id="gantryOfficeEditor" class="gantry-office-editor"></div>
      <p id="gantryOfficeStatus" class="gantry-small" role="status" aria-live="polite"></p>
    </section>
  `;

  let type = "writer";
  let slideCount = 1;
  const title = root.querySelector("#gantryOfficeTitle");
  const editor = root.querySelector("#gantryOfficeEditor");
  const hint = root.querySelector("#gantryOfficeHint");
  const status = root.querySelector("#gantryOfficeStatus");

  function render() {
    root.querySelectorAll("[data-office-type]").forEach(button => {
      button.classList.toggle("active", button.dataset.officeType === type);
    });
    title.value = TYPES[type].title;
    hint.textContent = TYPES[type].hint;
    if (type === "writer") {
      editor.innerHTML = `
        <div class="gantry-office-formatbar" role="toolbar" aria-label="Text formatting">
          <button type="button" data-command="bold"><strong>B</strong></button>
          <button type="button" data-command="italic"><em>I</em></button>
          <button type="button" data-command="underline"><u>U</u></button>
          <button type="button" data-command="insertUnorderedList">Bullets</button>
          <button type="button" data-command="formatBlock" data-value="h2">Heading</button>
          <button type="button" data-command="formatBlock" data-value="p">Paragraph</button>
        </div>
        <article id="gantryWriterPage" class="gantry-writer-page" contenteditable="true" role="textbox" aria-label="Document editor" data-placeholder="Start writing your document..."><h1>Untitled document</h1><p>Start writing here...</p></article>`;
      editor.querySelectorAll("[data-command]").forEach(button => button.addEventListener("click", () => {
        document.execCommand(button.dataset.command, false, button.dataset.value || null);
        editor.querySelector("#gantryWriterPage").focus();
      }));
    } else if (type === "sheets") {
      editor.innerHTML = `<div class="gantry-sheet-wrap"><table class="gantry-sheet"><thead><tr><th></th>${Array.from({length:8},(_,i)=>`<th>${String.fromCharCode(65+i)}</th>`).join("")}</tr></thead><tbody>${Array.from({length:16},(_,r)=>`<tr><th>${r+1}</th>${Array.from({length:8},(_,c)=>`<td><input aria-label="Cell ${String.fromCharCode(65+c)}${r+1}" data-row="${r}" data-col="${c}"></td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="gantry-small">Enter values or formulas. Supported formulas: SUM, AVERAGE, MIN, MAX.</p>`;
      editor.querySelectorAll("input").forEach(input => input.addEventListener("change", () => evaluateSheet(editor)));
    } else {
      editor.innerHTML = `<div class="gantry-slide-controls"><button type="button" id="gantryAddSlide">＋ Add slide</button><span id="gantrySlideCount">Slide 1 of 1</span></div><div id="gantrySlideCanvas" class="gantry-slide-canvas"><input class="gantry-slide-title" aria-label="Slide title" value="Presentation title"><textarea class="gantry-slide-body" aria-label="Slide content" placeholder="Add your talking points..."></textarea></div>`;
      editor.querySelector("#gantryAddSlide").addEventListener("click", () => {
        slideCount += 1;
        const canvas = editor.querySelector("#gantrySlideCanvas");
        const slide = document.createElement("section");
        slide.className = "gantry-slide-canvas";
        slide.innerHTML = '<input class="gantry-slide-title" aria-label="Slide title" placeholder="Slide title"><textarea class="gantry-slide-body" aria-label="Slide content" placeholder="Add your talking points..."></textarea>';
        canvas.after(slide);
        editor.querySelector("#gantrySlideCount").textContent = "Slide " + slideCount + " of " + slideCount;
      });
    }
  }

  function evaluateSheet(host) {
    const cells = [...host.querySelectorAll("input[data-row]")];
    const values = new Map(cells.map(cell => [cell.dataset.col + ":" + cell.dataset.row, cell.value]));
    for (const cell of cells) {
      const raw = cell.value.trim();
      if (!raw.startsWith("=")) continue;
      const match = raw.match(/^=(SUM|AVERAGE|MIN|MAX)\(([A-H])(\d+):([A-H])(\d+)\)$/i);
      if (!match) { cell.title = "Formula not supported"; continue; }
      const [, fn, c1, r1, c2, r2] = match;
      const numbers = [];
      for (let row = Number(r1)-1; row < Number(r2); row++) {
        for (let col = c1.toUpperCase().charCodeAt(0)-65; col <= c2.toUpperCase().charCodeAt(0)-65; col++) {
          const value = Number(values.get(col + ":" + row));
          if (Number.isFinite(value) && values.get(col + ":" + row)?.trim() !== "") numbers.push(value);
        }
      }
      const result = numbers.length ? ({
        SUM: () => numbers.reduce((a,b)=>a+b,0),
        AVERAGE: () => numbers.reduce((a,b)=>a+b,0)/numbers.length,
        MIN: () => Math.min(...numbers),
        MAX: () => Math.max(...numbers)
      })[fn.toUpperCase()]() : 0;
      cell.title = "Calculated result: " + result;
    }
  }

  function collect() {
    if (type === "writer") return editor.querySelector("#gantryWriterPage")?.innerHTML || "";
    if (type === "sheets") return [...editor.querySelectorAll("tr")].map(row =>
      [...row.querySelectorAll("input")].map(input => input.value).join("\t")
    ).join("\n");
    return [...editor.querySelectorAll(".gantry-slide-canvas")].map((slide, i) =>
      "Slide " + (i+1) + "\n" + slide.querySelector(".gantry-slide-title").value + "\n" + slide.querySelector(".gantry-slide-body").value
    ).join("\n\n");
  }

  root.querySelectorAll("[data-office-type]").forEach(button => button.addEventListener("click", () => {
    type = button.dataset.officeType;
    render();
  }));

  root.querySelector("#gantryOfficeSave").addEventListener("click", async () => {
    const name = title.value.trim();
    const body = collect();
    if (!name || !body.trim()) { status.textContent = "Add a title and some content before saving."; return; }
    status.textContent = "Saving to your private workspace...";
    try {
      await api("/api/personal-ai/notes", { method: "POST", body: JSON.stringify({
        title: "[GANTRY " + TYPES[type].label + "] " + name,
        body: body.slice(0, 8000)
      }) });
      status.textContent = "Saved to your private GANTRY Workspace.";
    } catch (error) {
      status.textContent = error.message;
    }
  });

  root.querySelector("#gantryOfficeExport").addEventListener("click", () => {
    const name = (title.value.trim() || TYPES[type].title).replace(/[\\/:*?"<>|]/g, "_");
    const body = collect();
    let blob, filename;
    if (type === "writer") {
      blob = new Blob(["<!doctype html><meta charset=\"utf-8\"><title>" + name + "</title><article>" + body + "</article>"], { type: "text/html;charset=utf-8" });
      filename = name + ".html";
    } else if (type === "sheets") {
      const rows = [...editor.querySelectorAll("tr")].slice(1).map(row => [...row.querySelectorAll("input")].map(input => '"' + input.value.replace(/"/g,'""') + '"').join(","));
      blob = new Blob([rows.join("\r\n")], { type: "text/csv;charset=utf-8" });
      filename = name + ".csv";
    } else {
      blob = new Blob(["<!doctype html><meta charset=\"utf-8\"><title>" + name + "</title>" + [...editor.querySelectorAll(".gantry-slide-canvas")].map(slide => "<section><h1>" + escapeHtml(slide.querySelector(".gantry-slide-title").value) + "</h1><p>" + escapeHtml(slide.querySelector(".gantry-slide-body").value).replace(/\n/g,"<br>") + "</p></section>").join("")], { type: "text/html;charset=utf-8" });
      filename = name + ".html";
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = filename; link.click();
    URL.revokeObjectURL(url);
    status.textContent = "Exported " + filename + ". Microsoft Office format export is being developed separately.";
  });

  render();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
