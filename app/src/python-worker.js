import { loadPyodide } from "pyodide";

let runtime = null;

self.onmessage = async (event) => {
  const source = String(event.data || "");
  if (source.length > 8000) {
    self.postMessage({ ok: false, error: "Python source is too long." });
    return;
  }
  try {
    if (!runtime) {
      runtime = await loadPyodide({ indexURL: "/pyodide/" });
    }
    runtime.setStdout({ batched: () => {} });
    let output = "";
    runtime.setStdout({ batched: (text) => { output += text + "\n"; } });
    await runtime.runPythonAsync(source);
    self.postMessage({ ok: true, output: output.trim() || "Python finished with no output." });
  } catch (error) {
    self.postMessage({ ok: false, error: String(error && error.message || error) });
  }
};
