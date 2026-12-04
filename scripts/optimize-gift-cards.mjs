// Resize the checked-in fallback JPEGs during production builds.
// Keep original source files intact in the repository root.
import { access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
async function optimize() {
  let sharp;
  try {
    sharp = (await import("sharp")).default;
  } catch {
    console.warn("Gift card image optimization unavailable; using checked-in JPEGs.");
    return;
  }
  for (const n of [5045, 5046, 5047, 5048]) {
    const name = `IMG_${n}.JPG`;
    const input = path.join(root, name);
    const output = path.join(root, "public", "assets", "gift-cards", name);
    await access(output);
    await sharp(input).rotate().resize({ width: 1200, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toFile(output);
    console.log(`Optimized ${name}`);
  }
}
await optimize();
