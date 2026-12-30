import fs from "node:fs";
import path from "node:path";

const kotlinPath = path.join(
  "node_modules",
  "@capacitor-community",
  "bluetooth-le",
  "android",
  "src",
  "main",
  "java",
  "com",
  "capacitorjs",
  "community",
  "plugins",
  "bluetoothle",
  "BluetoothLe.kt"
);

if (!fs.existsSync(kotlinPath)) {
  process.exit(0);
}

const original = fs.readFileSync(kotlinPath, "utf8");
const newline = original.includes("\r\n") ? "\r\n" : "\n";
const needle = [
  "        if (result.device.name != null) {",
  "            scanResult.put(\"localName\", result.device.name)",
  "        }"
].join(newline);
const replacement = [
  "        val advertisedName = result.scanRecord?.deviceName",
  "        if (result.device.name != null) {",
  "            scanResult.put(\"localName\", result.device.name)",
  "        } else if (!advertisedName.isNullOrBlank()) {",
  "            scanResult.put(\"localName\", advertisedName)",
  "        }"
].join(newline);

if (original.includes("result.scanRecord?.deviceName")) {
  process.exit(0);
}

if (!original.includes(needle)) {
  console.error("BluetoothLe.kt is missing the expected localName assignment.");
  process.exit(1);
}

fs.writeFileSync(kotlinPath, original.replace(needle, replacement));
console.log("Patched BluetoothLe.kt to read advertised scanRecord.deviceName.");
