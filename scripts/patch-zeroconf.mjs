import fs from "node:fs";
import path from "node:path";

const gradlePath = path.join("node_modules", "capacitor-zeroconf", "android", "build.gradle");

if (!fs.existsSync(gradlePath)) {
  process.exit(0);
}

const original = fs.readFileSync(gradlePath, "utf8");
const patched = original.replaceAll(
  "getDefaultProguardFile('proguard-android.txt')",
  "getDefaultProguardFile('proguard-android-optimize.txt')"
);

if (!patched.includes("getDefaultProguardFile('proguard-android-optimize.txt')")) {
  console.error("capacitor-zeroconf android/build.gradle is missing the expected ProGuard file reference.");
  process.exit(1);
}

if (patched !== original) {
  fs.writeFileSync(gradlePath, patched);
  console.log("Patched capacitor-zeroconf to use proguard-android-optimize.txt for AGP 9.");
}
