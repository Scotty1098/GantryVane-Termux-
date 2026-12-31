import "@xterm/xterm/css/xterm.css";
import "katex/dist/katex.min.css";
import { printSafetyProblem } from "../../shared/printer-safety.mjs";
import { loadPrinterSecret, pauseOrCancel, printerStatus, savePrinterSecret, startPrint, uploadPrint } from "./printers.js";
import PythonWorker from "./python-worker.js?worker";
import LuaWorker from "./lua-worker.js?worker";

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
      <div id="gantryMathOut" class="gantry-code-out">No calculation yet.</div>
    </main>
    <main class="gantry-chat" id="gantryCodePanel" hidden>
      <div class="gantry-chat-heading">
        <h2>Code Campus</h2>
        <p>JavaScript, Python, and Lua run in browser sandboxes with time limits. Nothing runs on the server.</p>
      </div>
      <div id="gantryCodeEditor" class="gantry-code-editor"></div>
      <div class="gantry-input-area">
        <button id="gantryCodeRun" type="button">Run JavaScript</button>
        <button id="gantryPythonRun" type="button">Run Python</button>
        <button id="gantryLuaRun" type="button">Run Lua</button>
        <button id="gantryCodeExport" type="button">Export</button>
      </div>
      <pre id="gantryCodeOut" class="gantry-code-out">Sandbox idle.</pre>
      <h3>Language Lab</h3>
      <p class="gantry-small">Write a Peggy grammar, try a program, and save the language. Residents can critique the design in AI World.</p>
      <input id="gantryLangName" maxlength="40" placeholder="New language name" value="Glimmer">
      <textarea id="gantryLangGrammar" rows="5">start = line+
line = "print" _ value "\\n"?
value = string / number
string = "\\"" chars:[^"]* "\\"" { return chars.join("") }
number = digits:[0-9]+ { return Number(digits.join("")) }
_ = [ \\t]*</textarea>
      <textarea id="gantryLangProgram" rows="3" placeholder="print &quot;hello&quot;"></textarea>
      <button id="gantryLangRun" type="button">Run language</button>
      <button id="gantryLangSave" type="button">Save language</button>
      <button id="gantryLangCritique" type="button">Ask a resident to critique</button>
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
        <p>Review the model, download a blueprint, STL, or PDF, or connect a local printer. Nothing starts until you tap Start print.</p>
      </div>
      <input id="gantryPrintTitle" maxlength="80" placeholder="Part name" value="Maker bracket">
      <div class="gantry-timer-fields">
        <label>Width mm <input id="gantryPrintW" type="number" value="40"></label>
        <label>Depth mm <input id="gantryPrintD" type="number" value="30"></label>
        <label>Height mm <input id="gantryPrintH" type="number" value="20"></label>
      </div>
      <button id="gantryPrintMake" type="button">Make blueprint</button>
      <div id="gantryPrintPreview"></div>
      <label>Printer type
        <select id="gantryPrinterKind">
          <option value="export">File export</option>
          <option value="octoprint">OctoPrint</option>
          <option value="moonraker">Moonraker</option>
          <option value="prusalink">PrusaLink</option>
          <option value="bambu">Bambu LAN</option>
        </select>
      </label>
      <input id="gantryPrinterHost" placeholder="192.168.1.40">
      <input id="gantryPrinterSecret" type="password" placeholder="API key or access code">
      <div class="gantry-input-area">
        <button id="gantryPrinterSave" type="button">Save printer key</button>
        <button id="gantryPrinterStatus" type="button">Check printer</button>
        <button id="gantryPrinterUpload" type="button">Upload reviewed file</button>
        <button id="gantryPrinterStart" type="button">Start print</button>
        <button id="gantryPrinterPause" type="button">Pause</button>
        <button id="gantryPrinterCancel" type="button">Cancel</button>
      </div>
      <p id="gantryPrinterNote" class="gantry-small">Printer keys stay encrypted on this device and are never sent to the GANTRY server.</p>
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
      await renderMath(mathOut, result);
    } catch (error) {
      mathOut.textContent = error.message;
    }
  });
  document.querySelector("#gantryMathSolve")?.addEventListener("click", async () => {
    try {
      const result = await api("/api/math", { mode: "cas", action: "solve", expression: document.querySelector("#gantryMathInput").value });
      await renderMath(mathOut, result);
    } catch (error) {
      mathOut.textContent = error.message;
    }
  });
  document.querySelector("#gantryMathOhm")?.addEventListener("click", async () => {
    try {
      const result = await api("/api/math", { mode: "engineering", calculator: "ohm", input: { voltage: 12, current: 2 } });
      await renderMath(mathOut, result);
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
  document.querySelector("#gantryPythonRun")?.addEventListener("click", async () => {
    const out = document.querySelector("#gantryCodeOut");
    out.textContent = "Loading Python sandbox…";
    const source = code.includes("console.log") ? "print('Hello from the Python sandbox')" : code;
    try {
      out.textContent = await runWorker(PythonWorker, source, 15000);
    } catch (error) {
      out.textContent = error.message;
    }
  });
  document.querySelector("#gantryLuaRun")?.addEventListener("click", async () => {
    const out = document.querySelector("#gantryCodeOut");
    try {
      const source = code.includes("console.log") ? "return 'Hello from the Lua sandbox'" : code;
      out.textContent = await runWorker(LuaWorker, source, 4000);
    } catch (error) {
      out.textContent = error.message;
    }
  });
  document.querySelector("#gantryLangRun")?.addEventListener("click", async () => {
    const out = document.querySelector("#gantryCodeOut");
    try {
      const program = document.querySelector("#gantryLangProgram").value;
      try {
        const peggy = await import("peggy");
        const parser = peggy.generate(document.querySelector("#gantryLangGrammar").value);
        const parsed = parser.parse(program);
        out.textContent = Array.isArray(parsed) ? parsed.map(item => String(item)).join("\n") : String(parsed);
      } catch (error) {
        const lines = program.split(/\n/).map(line => line.trim()).filter(Boolean);
        const output = [];
        for (const line of lines) {
          const printed = line.match(/^print\s+"([^"]*)"$/);
          if (!printed) throw error;
          output.push(printed[1]);
        }
        out.textContent = output.join("\n") || "No output.";
      }
    } catch (error) {
      out.textContent = error.message;
    }
  });
  document.querySelector("#gantryLangCritique")?.addEventListener("click", async () => {
    const out = document.querySelector("#gantryCodeOut");
    try {
      const result = await api("/api/world/residents/coding-mentor/talk", {
        message: "Critique this language design: " + document.querySelector("#gantryLangName").value + "\n" + document.querySelector("#gantryLangGrammar").value,
        era: "present"
      });
      out.textContent = result.reply;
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
      out.textContent = "Language saved. Use Run language to try a program.";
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
      const pdfButton = document.createElement("button");
      pdfButton.type = "button";
      pdfButton.textContent = "Download PDF";
      pdfButton.addEventListener("click", async () => {
        const { jsPDF } = await import("jspdf");
        const doc = new jsPDF();
        doc.text("Blueprint: " + document.querySelector("#gantryPrintTitle").value, 14, 18);
        doc.text("Width " + document.querySelector("#gantryPrintW").value + " mm", 14, 30);
        doc.text("Depth " + document.querySelector("#gantryPrintD").value + " mm", 14, 38);
        doc.text("Height " + document.querySelector("#gantryPrintH").value + " mm", 14, 46);
        doc.text("Tolerance +/- 0.4 mm. Review before printing.", 14, 58);
        doc.save("blueprint.pdf");
      });
      preview.append(document.createTextNode(" "), pdfButton);
    } catch (error) {
      preview.textContent = error.message;
    }
  });

  const printerNote = document.querySelector("#gantryPrinterNote");
  const printerFields = () => ({
    kind: document.querySelector("#gantryPrinterKind").value,
    host: document.querySelector("#gantryPrinterHost").value.trim(),
    secret: document.querySelector("#gantryPrinterSecret").value,
    title: document.querySelector("#gantryPrintTitle").value
  });
  document.querySelector("#gantryPrinterSave")?.addEventListener("click", async () => {
    await savePrinterSecret(document.querySelector("#gantryPrinterSecret").value);
    if (printerNote) printerNote.textContent = "Printer key saved encrypted on this device.";
  });
  document.querySelector("#gantryPrinterStatus")?.addEventListener("click", async () => {
    try {
      const fields = printerFields();
      const secret = fields.secret || await loadPrinterSecret();
      const secret = fields.secret || await loadPrinterSecret();
    const status = await printerStatus(fields.kind, fields.host, secret);
      printerNote.textContent = `State: ${status.state}. Nozzle: ${status.nozzle ?? "n/a"}. Bed: ${status.bed ?? "n/a"}.`;
    } catch (error) {
      printerNote.textContent = error.message;
    }
  });
  document.querySelector("#gantryPrinterUpload")?.addEventListener("click", async () => {
    try {
      const fields = printerFields();
      const blocked = printSafetyProblem(fields.title);
      if (blocked) throw new Error(blocked);
      const secret = fields.secret || await loadPrinterSecret();
      const blueprint = await api("/api/world/blueprint", {
        title: fields.title,
        width: Number(document.querySelector("#gantryPrintW").value),
        depth: Number(document.querySelector("#gantryPrintD").value),
        height: Number(document.querySelector("#gantryPrintH").value)
      });
      printerNote.textContent = await uploadPrint(fields.kind, fields.host, secret, "part.stl", blueprint.stl);
    } catch (error) {
      printerNote.textContent = error.message;
    }
  });
  document.querySelector("#gantryPrinterStart")?.addEventListener("click", async () => {
    try {
      const fields = printerFields();
      const secret = fields.secret || await loadPrinterSecret();
      
      printerNote.textContent = await startPrint(fields.kind, fields.host, secret, "part.stl");
    } catch (error) {
      printerNote.textContent = error.message;
    }
  });
  document.querySelector("#gantryPrinterPause")?.addEventListener("click", async () => {
    try {
      const fields = printerFields();
      printerNote.textContent = await pauseOrCancel(fields.kind, fields.host, fields.secret || await loadPrinterSecret(), "pause");
    } catch (error) {
      printerNote.textContent = error.message;
    }
  });
  document.querySelector("#gantryPrinterCancel")?.addEventListener("click", async () => {
    try {
      const fields = printerFields();
      printerNote.textContent = await pauseOrCancel(fields.kind, fields.host, fields.secret || await loadPrinterSecret(), "cancel");
    } catch (error) {
      printerNote.textContent = error.message;
    }
  });
}

async function renderMath(target, result) {
  const katex = await import("katex");
  target.replaceChildren();
  const formula = document.createElement("div");
  try {
    formula.innerHTML = katex.renderToString(result.latex || result.result, { throwOnError: false });
  } catch {
    formula.textContent = result.result;
  }
  const steps = document.createElement("pre");
  steps.textContent = (result.steps || []).join("\n");
  target.append(formula, steps);
}

function runWorker(WorkerClass, source, timeoutMs) {
  return new Promise((resolve, reject) => {
    const worker = new WorkerClass();
    const timer = setTimeout(() => {
      worker.terminate();
      reject(new Error("Sandbox timed out."));
    }, timeoutMs);
    worker.onmessage = (event) => {
      clearTimeout(timer);
      worker.terminate();
      if (event.data.ok) resolve(event.data.output);
      else reject(new Error(event.data.error || "Sandbox failed."));
    };
    worker.onerror = (event) => {
      clearTimeout(timer);
      worker.terminate();
      reject(new Error(event.message || "Sandbox failed to start."));
    };
    worker.postMessage(source);
  });
}


export async function handlePrinterVoiceCommand(message) {
  const text = String(message || "").trim().toLowerCase();
  const fields = {
    kind: document.querySelector("#gantryPrinterKind")?.value || "export",
    host: document.querySelector("#gantryPrinterHost")?.value.trim() || "",
    secret: document.querySelector("#gantryPrinterSecret")?.value || "",
    title: document.querySelector("#gantryPrintTitle")?.value || "Maker bracket"
  };
  const note = document.querySelector("#gantryPrinterNote");
  if (/^(?:check|status|check the status of) (?:my )?printer[.! ]*$/.test(text)) {
    const status = await printerStatus(fields.kind, fields.host, secret);
    const message = `Printer state: ${status.state}. Nozzle: ${status.nozzle ?? "n/a"}. Bed: ${status.bed ?? "n/a"}.`;
    if (note) note.textContent = message;
    return message;
  }
  if (/^(?:pause|pause my) (?:the )?print[.! ]*$/.test(text)) {
    const secret = fields.secret || await loadPrinterSecret();
    const message = await pauseOrCancel(fields.kind, fields.host, secret, "pause");
    if (note) note.textContent = message;
    return message;
  }
  if (/^(?:cancel|stop|cancel my) (?:the )?print[.! ]*$/.test(text)) {
    const secret = fields.secret || await loadPrinterSecret();
    const message = await pauseOrCancel(fields.kind, fields.host, secret, "cancel");
    if (note) note.textContent = message;
    return message;
  }
  if (/^(?:start|resume|start my) (?:the )?print[.! ]*$/.test(text)) {
    const secret = fields.secret || await loadPrinterSecret();
    const message = await startPrint(fields.kind, fields.host, secret, "part.stl");
    if (note) note.textContent = message;
    return message;
  }
  return null;
}
