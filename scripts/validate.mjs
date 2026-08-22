import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildFeishuPayload, dateToShanghaiMidnightMs } from "./build-feishu-payload.mjs";

const root = new URL("../", import.meta.url);
const AI_OUTPUT_KEYS = ["amount", "category", "note", "occurred_at", "raw_text", "missing_fields"];

async function readJson(path) {
  const content = await readFile(new URL(path, root), "utf8");
  return JSON.parse(content);
}

function assertKeys(actual, expected, label) {
  assert.deepEqual(Object.keys(actual).sort(), [...expected].sort(), `${label} keys changed`);
}

function validateAiOutput(output, categories) {
  assertKeys(output, AI_OUTPUT_KEYS, "AI output");

  assert(output.amount === null || typeof output.amount === "number", "amount must be number or null");
  assert(categories.includes(output.category), "category must be valid");
  assert.match(output.occurred_at, /^\d{4}-\d{2}-\d{2}$/, "occurred_at must be YYYY-MM-DD");
  assert(typeof output.raw_text === "string" && output.raw_text.length > 0, "raw_text must not be empty");
  assert(Array.isArray(output.missing_fields), "missing_fields must be array");
}

function validateFeishuPayload(payload, fields) {
  assertKeys(payload, ["fields"], "Feishu payload");
  assertKeys(payload.fields, fields, "Feishu fields");
  assert.equal(typeof payload.fields.金额, "number");
  assert.equal(typeof payload.fields.日期, "number");
  assert.equal(Number.isInteger(payload.fields.日期), true);
  assert.equal(payload.fields.状态, "已确认");
}

const contract = await readJson("config/categories.json");
const aiInputSchema = await readJson("schemas/ai-parse-input.schema.json");
const aiOutputSchema = await readJson("schemas/ai-parse-output.schema.json");
const feishuSchema = await readJson("schemas/feishu-record.schema.json");
const aiInput = await readJson("samples/ai-input.json");
assert.equal(aiInput.timezone, "Asia/Shanghai");
assert.deepEqual(aiInput.categories, contract.categories);
assert.deepEqual(aiOutputSchema.required, AI_OUTPUT_KEYS);
assert.deepEqual(aiOutputSchema.properties.category.enum, contract.categories);
assert.deepEqual(feishuSchema.properties.fields.required, contract.fields);
assert.deepEqual(feishuSchema.properties.fields.properties.分类.enum, contract.categories);
assert.equal(aiInputSchema.properties.timezone.const, "Asia/Shanghai");
assert.equal(contract.category_aliases.其它, "其他");

const aiOutput = await readJson("samples/ai-output.json");
validateAiOutput(aiOutput, contract.categories);

const expectedPayload = await readJson("samples/feishu-record.payload.json");
const actualPayload = buildFeishuPayload(aiOutput);
assert.deepEqual(actualPayload, expectedPayload);
validateFeishuPayload(actualPayload, contract.fields);

const ambiguous = await readJson("samples/ambiguous-ai-output.json");
validateAiOutput(ambiguous, contract.categories);
assert.equal(ambiguous.missing_fields.includes("amount"), true);
assert.throws(() => buildFeishuPayload(ambiguous), /Amount is missing/);

assert.equal(dateToShanghaiMidnightMs("2026-08-05"), 1785859200000);

console.log("All local checks passed.");
