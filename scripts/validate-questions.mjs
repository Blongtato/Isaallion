import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../dist/game.js", import.meta.url), "utf8");
const dataEnd = source.indexOf("const $=");
if (dataEnd < 0) throw new Error("Could not locate QUESTIONS data");

const context = {};
vm.createContext(context);
vm.runInContext(`${source.slice(0, dataEnd)};globalThis.questions=QUESTIONS`, context);
const questions = context.questions;
const normalize = value => {
  const raw = value.trim().toLowerCase();
  if (raw === "???") return "???";
  if (raw === "infested!") return "infested bang";
  if (raw === "infested?") return "infested question";
  return raw.replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
};
const allowedPoints = new Set([10, 30, 50, 75, 100]);

if (questions.length !== 28) throw new Error(`Expected 28 question pools, found ${questions.length}`);

for (const question of questions) {
  if (!question.q || !Array.isArray(question.a) || question.a.length === 0) {
    throw new Error(`Invalid or empty question pool: ${question.q || "(unnamed)"}`);
  }
  if (!question.a.some(([, points]) => points === 100)) {
    throw new Error(`Missing Quality 4 answer: ${question.q}`);
  }
  const seen = new Set();
  for (const [answer, points] of question.a) {
    const key = normalize(answer);
    if (!key || seen.has(key)) throw new Error(`Duplicate or blank answer in ${question.q}: ${answer}`);
    if (!allowedPoints.has(points)) throw new Error(`Invalid point value in ${question.q}: ${points}`);
    seen.add(key);
  }
}

const expectedCompleteCounts = new Map([
  ["Name a playable character", 34],
  ["Name a transformation", 15],
  ["Name a syringe item", 8],
  ["Name a zodiac item", 13],
  ["Name a pill effect", 50],
  ["Name a floor curse", 8],
  ["Name an alternate-path floor", 8],
  ["Name one of the Harbingers", 6],
  ["Name an upright tarot card or rune", 32],
  ["Name an official challenge", 45],
  ["Name an unlock awarded for completing a challenge", 47],
  ["Name an angel-room item", 64],
  ["Name a Devil-room item", 94],
  ["Name an item from the Shop item pool", 97],
  ["Name an active item from the Devil Room pool", 23],
  ["Name a familiar found in the Devil Room pool", 16]
]);

for (const [prompt, expected] of expectedCompleteCounts) {
  const question = questions.find(entry => entry.q === prompt);
  if (!question) throw new Error(`Missing audited question: ${prompt}`);
  if (question.a.length !== expected) {
    throw new Error(`${prompt} should contain ${expected} answers, found ${question.a.length}`);
  }
}

const pillEffects = questions.find(entry => entry.q === "Name a pill effect").a.map(([name]) => normalize(name));
if (!pillEffects.includes("bad trip")) throw new Error("Bad Trip is missing from pill effects");

console.log(`Validated ${questions.length} question pools and ${questions.reduce((total, q) => total + q.a.length, 0)} accepted answers.`);
