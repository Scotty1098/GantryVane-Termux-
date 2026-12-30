import fs from "fs";
import path from "path";

const from = path.join("node_modules", "pyodide");
const to = path.join("app", "src", "dist", "pyodide");
fs.mkdirSync(to, { recursive: true });
for (const name of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  fs.copyFileSync(path.join(from, name), path.join(to, name));
}
