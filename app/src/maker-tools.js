import "@xterm/xterm/css/xterm.css";

function token() {
  return localStorage.getItem("gv_session_token") || "";
}

async function api(path, body) {
  const response = await fetch(path, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token(),
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

export function makerPanelsHtml() {
  return `
    <main class="gantry-chat" id="gantryMathPanel" hidden>
      <div class="gantry-chat-heading">
        <h2>Math</h2>
        <p>Calculations use the math engine. Results show worked steps.</p>
      </div>
      <input id="gantryMathInput" placeholder="Example: 2 inch to cm">
      <div class="gantry-input-area">
        <button id="gantryMathEval" type="button">Calculate</button>
        <button id="gantryMathSolve" type="button">Solve for x</button>
        <button id="gantryMathOhm" type="button">Ohm's law 12 V / 2 A</button>
      </div>
      <pre id="gantryMathOut" class="gantry-code-out">No calculation yet.</pre>
    </main>
    <main class="gantry-chat" id="gantryCodePanel" hidden>
      <div class="gantry-chat-heading">
        <h2>Code Campus</h2>
        <p>The browser sandbox runs console.log examples with a time limit. Other languages can be written and exported. Nothing runs on the server. Full JavaScript execution is coming soon.</p>
      </div>
      <div id="gantryCodeEditor" class="gantry-code-editor"></div>
      <div class="gantry-input-area">
        <button id="gantryCodeRun" type="button">Run JavaScript</button>
        <button id="gantryCodeExport" type="button">Export</button>
      </div>
      <pre id="gantryCodeOut" class="gantry-code-out">Sandbox idle.</pre>
      <p class="gantry-small">Coming soon: Python, Lua, and a full language-design lab. You can save a language sketch below.</p>
      <input id="gantryLangName" maxlength="40" placeholder="New language name">
      <textarea id="gantryLangGrammar" rows="3" placeholder="Grammar notes"></textarea>
      <button id="gantryLangSave" type="button">Save language sketch</button>
    </main>
    <main class="gantry-chat" id="gantryTermPanel" hidden>
      <div class="gantry-chat-heading">
        <h2>Terminal</h2>
        <p>A virtual shell with a local filesystem. It does not touch the phone, the server, or a real device.</p>
      </div>
      <div id="gantryTermHost" class="gantry-term"></div>
      <button id="gantryOpenTermux" type="button">Open Termux</button>
      <p class="gantry-small">Open Termux copies a safe starter command and launches the Termux app if it is installed. It does not run commands remotely.</p>
    </main>
    <main class="gantry-chat" id="gantryPrintPanel" hidden>
      <div class="gantry-chat-heading">
        <h2>Print</h2>
        <p>Review the model, then download a blueprint and STL for any slicer. Live printer connections are coming soon. Nothing starts a print by itself.</p>
      </div>
      <input id="gantryPrintTitle" maxlength="80" placeholder="Part name" value="Maker bracket">
      <div class="gantry-timer-fields">
        <label>Width mm <input id="gantryPrintW" type="number" value="40"></label>
        <label>Depth mm <input id="gantryPrintD" type="number" value="30"></label>
        <label>Height mm <input id="gantryPrintH" type="number" value="20"></label>
      </div>
      <button id="gantryPrintMake" type="button">Make blueprint</button>
      <div id="gantryPrintPreview"></div>
      <p class="gantry-small">Safety: check temperatures, never leave a hot printer unattended, and do not print weapons or dangerous parts.</p>
    </main>
  `;
}

function runSandboxedJs(source) {
  return new Promise((resolve, reject) => {
    const workerSource = `
      function readValue(raw) {
        const text = String(raw || "").trim();
        const quoted = text.match(/^['"]([\\s\\S]*)['"]$/);
        if (quoted) return quoted[1];
        if (/^-?\\d+(?:\\.\\d+)?$/.test(text)) return text;
        const math = text.match(/^(-?\\d+(?:\\.\\d+)?)\\s*([+\\-*/])\\s*(-?\\d+(?:\\.\\d+)?)$/);
        if (math) {
          const left = Number(math[1]);
          const right = Number(math[3]);
          if (math[2] === "+") return String(left + right);
          if (math[2] === "-") return String(left - right);
          if (math[2] === "*") return String(left * right);
          if (right === 0) throw new Error("Division by zero");
          return String(left / right);
        }
        throw new Error("This sandbox runs console.log with text, numbers, or simple arithmetic.");
      }
      self.onmessage = (event) => {
        const logs = [];
        try {
          const lines = String(event.data || "").split(/\\n/);
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith("//")) continue;
            const call = trimmed.match(/^console\\.log\\((.*)\\)\\s*;?$/);
            if (!call) throw new Error("Only console.log lines run in this sandbox.");
            logs.push(readValue(call[1]));
          }
          self.postMessage({ ok: true, logs });
        } catch (error) {
          self.postMessage({ ok: false, error: String(error && error.message || error) });
        }
      };
    `;
    const blob = new Blob([workerSource], { type: "text/javascript" });
    const worker = new Worker(URL.createObjectURL(blob));
    const timer = setTimeout(() => {
      worker.terminate();
      reject(new Error("Sandbox timed out."));
    }, 1500);
    worker.onmessage = (event) => {
      clearTimeout(timer);
      worker.terminate();
      if (event.data.ok) resolve(event.data.logs.join("\n") || "Finished with no output.");
      else reject(new Error(event.data.error));
    };
    worker.postMessage(source);
  });
}

export async function bindMakerPanels() {
  const mathOut = document.querySelector("#gantryMathOut");
  document.querySelector("#gantryMathEval")?.addEventListener("click", async () => {
    try {
      const result = await api("/api/math", { mode: "evaluate", expression: document.querySelector("#gantryMathInput").value });
      mathOut.textContent = result.result + "\n" + result.steps.join("\n");
    } catch (error) {
      mathOut.textContent = error.message;
    }
  });
  document.querySelector("#gantryMathSolve")?.addEventListener("click", async () => {
    try {
      const result = await api("/api/math", { mode: "cas", action: "solve", expression: document.querySelector("#gantryMathInput").value });
      mathOut.textContent = result.result + "\n" + result.steps.join("\n");
    } catch (error) {
      mathOut.textContent = error.message;
    }
  });
  document.querySelector("#gantryMathOhm")?.addEventListener("click", async () => {
    try {
      const result = await api("/api/math", { mode: "engineering", calculator: "ohm", input: { voltage: 12, current: 2 } });
      mathOut.textContent = result.result + "\n" + result.steps.join("\n");
    } catch (error) {
      mathOut.textContent = error.message;
    }
  });

  const editorHost = document.querySelector("#gantryCodeEditor");
  let code = "console.log('Hello from the sandbox')\n";
  if (editorHost) {
    try {
      const { EditorView, basicSetup } = await import("codemirror");
      const { javascript } = await import("@codemirror/lang-javascript");
      const view = new EditorView({
        doc: code,
        extensions: [basicSetup, javascript()],
        parent: editorHost
      });
      view.dom.addEventListener("keyup", () => { code = view.state.doc.toString(); });
      editorHost.view = view;
    } catch {
      const area = document.createElement("textarea");
      area.value = code;
      area.rows = 8;
      area.addEventListener("input", () => { code = area.value; });
      editorHost.appendChild(area);
    }
  }
  document.querySelector("#gantryCodeRun")?.addEventListener("click", async () => {
    const out = document.querySelector("#gantryCodeOut");
    try {
      out.textContent = await runSandboxedJs(code);
    } catch (error) {
      out.textContent = error.message;
    }
  });
  document.querySelector("#gantryCodeExport")?.addEventListener("click", () => {
    const blob = new Blob([code], { type: "text/javascript" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "sandbox.js";
    link.click();
  });
  document.querySelector("#gantryLangSave")?.addEventListener("click", async () => {
    const out = document.querySelector("#gantryCodeOut");
    try {
      await api("/api/world/languages", {
        name: document.querySelector("#gantryLangName").value,
        grammar: document.querySelector("#gantryLangGrammar").value,
        docs: "Saved from Code Campus. Interpreter playground is coming soon."
      });
      out.textContent = "Language sketch saved. The playground interpreter is coming soon.";
    } catch (error) {
      out.textContent = error.message;
    }
  });

  const termHost = document.querySelector("#gantryTermHost");
  const fs = { "/": ["readme.txt"], "/readme.txt": "Virtual files only.\n" };
  let cwd = "/";
  if (termHost) {
    const { Terminal } = await import("@xterm/xterm");
    const term = new Terminal({ convertEol: true, fontSize: 13, theme: { background: "#05080d" } });
    term.open(termHost);
    term.writeln("GANTRY virtual terminal. Type help.");
    let line = "";
    const prompt = () => term.write("\r\n" + cwd + " $ ");
    prompt();
    term.onData(async data => {
      if (data === "\r") {
        const command = line.trim();
        term.write("\r\n");
        const [name, ...args] = command.split(/\s+/);
        if (name === "help") term.writeln("ls cd cat mkdir echo pwd help clear");
        else if (name === "pwd") term.writeln(cwd);
        else if (name === "clear") term.clear();
        else if (name === "ls") term.writeln((fs[cwd] || []).join("  "));
        else if (name === "echo") term.writeln(args.join(" "));
        else if (name === "mkdir" && args[0]) {
          const path = (cwd === "/" ? "" : cwd) + "/" + args[0];
          fs[path] = [];
          fs[cwd] = [...(fs[cwd] || []), args[0]];
        } else if (name === "cd") {
          cwd = args[0] === ".." ? "/" : ((cwd === "/" ? "" : cwd) + "/" + (args[0] || ""));
          if (!fs[cwd]) cwd = "/";
        } else if (name === "cat") {
          const path = args[0] && args[0].startsWith("/") ? args[0] : cwd.replace(/\/$/, "") + "/" + (args[0] || "");
          term.writeln(typeof fs[path] === "string" ? fs[path] : "No such file");
        } else if (name === "js") {
          try { term.writeln(await runSandboxedJs(args.join(" "))); }
          catch (error) { term.writeln(error.message); }
        } else if (command) term.writeln("Unknown command. Type help.");
        line = "";
        prompt();
      } else if (data === "\u007f") {
        if (line) {
          line = line.slice(0, -1);
          term.write("\b \b");
        }
      } else {
        line += data;
        term.write(data);
      }
    });
  }

  document.querySelector("#gantryOpenTermux")?.addEventListener("click", async () => {
    const command = "pkg update";
    try { await navigator.clipboard.writeText(command); } catch {}
    const native = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
    if (native) window.location.href = "intent://#Intent;package=com.termux;end";
    else window.open("https://termux.dev/", "_blank", "noopener,noreferrer");
  });

  document.querySelector("#gantryPrintMake")?.addEventListener("click", async () => {
    const preview = document.querySelector("#gantryPrintPreview");
    try {
      const result = await api("/api/world/blueprint", {
        title: document.querySelector("#gantryPrintTitle").value,
        author: "builder",
        width: Number(document.querySelector("#gantryPrintW").value),
        depth: Number(document.querySelector("#gantryPrintD").value),
        height: Number(document.querySelector("#gantryPrintH").value)
      });
      preview.innerHTML = result.svg;
      const stl = document.createElement("a");
      stl.href = URL.createObjectURL(new Blob([result.stl], { type: "model/stl" }));
      stl.download = "part.stl";
      stl.textContent = "Download STL";
      const svg = document.createElement("a");
      svg.href = URL.createObjectURL(new Blob([result.svg], { type: "image/svg+xml" }));
      svg.download = "blueprint.svg";
      svg.textContent = "Download SVG";
      preview.append(stl, document.createTextNode(" "), svg);
    } catch (error) {
      preview.textContent = error.message;
    }
  });
}
