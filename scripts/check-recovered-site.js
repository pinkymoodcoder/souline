const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const assetMatches = [...html.matchAll(/assets\/[A-Za-z0-9._/-]+/g)].map((match) => match[0]);
const assets = [...new Set(assetMatches)];
const missing = assets.filter((asset) => !fs.existsSync(path.join(root, asset)));

if (!html.includes("Brand Soul Kit Dashboard")) {
  throw new Error("Dashboard markup was not found in index.html");
}

if (!html.includes("/.netlify/functions/availability")) {
  throw new Error("Netlify function calls were not found in index.html");
}

if (missing.length > 0) {
  throw new Error(`Missing assets:\n${missing.join("\n")}`);
}

console.log(`Recovered site check passed: ${assets.length} assets present.`);
