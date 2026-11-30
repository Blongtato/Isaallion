import fs from "node:fs";

const dataPath = process.argv[2];
if (!dataPath) throw new Error("Usage: node scripts/sync-item-pools.mjs <items.json>");

const data = JSON.parse(fs.readFileSync(dataPath, "utf8")).items;
const gamePath = new URL("../dist/game.js", import.meta.url);
let source = fs.readFileSync(gamePath, "utf8");
const pointsForQuality = quality => [10, 30, 50, 75, 100][quality] ?? 50;
const inPool = (item, pool) => (item.metadata?.["Item Pool"] || "").split(",").map(value => value.trim()).includes(pool);
const makeAnswers = items => items
  .map(item => [item.name, pointsForQuality(item.quality)])
  .sort((left, right) => left[0].localeCompare(right[0]));

const replacements = new Map([
  ["Name an angel-room item", makeAnswers(data.filter(item => inPool(item, "Angel Room")))],
  ["Name a Devil-room item", makeAnswers(data.filter(item => inPool(item, "Devil Room")))],
  ["Name an item from the Shop item pool", makeAnswers(data.filter(item => inPool(item, "Shop")))],
  ["Name an active item from the Devil Room pool", makeAnswers(data.filter(item => inPool(item, "Devil Room") && item.metadata?.Type === "Active"))],
  ["Name a familiar found in the Devil Room pool", makeAnswers(data.filter(item => inPool(item, "Devil Room") && item.metadata?.Type?.includes("Familiar")))]
]);

for (const [prompt, answers] of replacements) {
  if (!answers.length) throw new Error(`No source answers found for ${prompt}`);
  const replacement = ` {q:${JSON.stringify(prompt)},a:${JSON.stringify(answers)}},`;
  const escapedPrompt = prompt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^ \\{q:${JSON.stringify(prompt).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")},a:.*\\},?$`, "m");
  if (!pattern.test(source)) throw new Error(`Could not locate question line: ${prompt}`);
  source = source.replace(pattern, replacement);
}

fs.writeFileSync(gamePath, source);
console.log([...replacements].map(([prompt, answers]) => `${prompt}: ${answers.length}`).join("\n"));
