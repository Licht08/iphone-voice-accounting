import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildFeishuPayload, dateToShanghaiMidnightMs } from "./build-feishu-payload.mjs";
import {
  buildDuplicateSearchPayload,
  createClientRecordId,
  decideCreateAction,
  validatePendingRecord
} from "./idempotency.mjs";

const root = new URL("../", import.meta.url);
const AI_OUTPUT_KEYS = ["amount", "category", "note", "occurred_at", "raw_text", "missing_fields"];
const CLIENT_RECORD_ID = "3f27b5e2-12ab-4f06-9f3e-7e9b46a2d811";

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
  assert.equal(payload.fields.client_record_id, CLIENT_RECORD_ID);
}

const contract = await readJson("config/categories.json");
const aiInputSchema = await readJson("schemas/ai-parse-input.schema.json");
const aiOutputSchema = await readJson("schemas/ai-parse-output.schema.json");
const feishuSchema = await readJson("schemas/feishu-record.schema.json");
const searchSchema = await readJson("schemas/feishu-record-search.schema.json");
const pendingSchema = await readJson("schemas/pending-record.schema.json");
const aiInput = await readJson("samples/ai-input.json");
assert.equal(aiInput.timezone, "Asia/Shanghai");
assert.deepEqual(aiInput.categories, contract.categories);
assert.deepEqual(aiOutputSchema.required, AI_OUTPUT_KEYS);
assert.deepEqual(aiOutputSchema.properties.category.enum, contract.categories);
assert.deepEqual(feishuSchema.properties.fields.required, contract.fields);
assert.deepEqual(feishuSchema.properties.fields.properties.分类.enum, contract.categories);
assert.equal(
  feishuSchema.properties.fields.properties.client_record_id.pattern,
  searchSchema.properties.filter.properties.conditions.items.properties.value.items.pattern
);
assert.deepEqual(searchSchema.properties.field_names.const, ["client_record_id"]);
assert.equal(
  pendingSchema.properties.client_record_id.pattern,
  feishuSchema.properties.fields.properties.client_record_id.pattern
);
assert.equal(aiInputSchema.properties.timezone.const, "Asia/Shanghai");
assert.equal(contract.category_aliases.其它, "其他");

const aiOutput = await readJson("samples/ai-output.json");
validateAiOutput(aiOutput, contract.categories);

const expectedPayload = await readJson("samples/feishu-record.payload.json");
const actualPayload = buildFeishuPayload(aiOutput, CLIENT_RECORD_ID);
assert.deepEqual(actualPayload, expectedPayload);
validateFeishuPayload(actualPayload, contract.fields);
assert.throws(
  () => buildFeishuPayload(aiOutput, "not-a-uuid"),
  /client_record_id must be a UUID/
);

const ambiguous = await readJson("samples/ambiguous-ai-output.json");
validateAiOutput(ambiguous, contract.categories);
assert.equal(ambiguous.missing_fields.includes("amount"), true);
assert.throws(() => buildFeishuPayload(ambiguous), /Amount is missing/);

const expectedSearchPayload = await readJson("samples/feishu-record-search.payload.json");
const actualSearchPayload = buildDuplicateSearchPayload(CLIENT_RECORD_ID);
assert.deepEqual(actualSearchPayload, expectedSearchPayload);
assert.doesNotThrow(() => buildDuplicateSearchPayload(createClientRecordId()));

const foundSearchResponse = await readJson("samples/feishu-record-search-found.response.json");
assert.deepEqual(decideCreateAction(foundSearchResponse, CLIENT_RECORD_ID), {
  action: "skip_create",
  matchCount: 1,
  recordIds: ["rec_existing"]
});

const emptySearchResponse = await readJson("samples/feishu-record-search-empty.response.json");
assert.deepEqual(decideCreateAction(emptySearchResponse, CLIENT_RECORD_ID), {
  action: "create",
  matchCount: 0,
  recordIds: []
});

assert.throws(
  () => decideCreateAction({ code: 999, data: { items: [] } }, CLIENT_RECORD_ID),
  /Duplicate search failed/
);

const pendingRecord = await readJson("samples/pending-record.json");
assert.equal(validatePendingRecord(pendingRecord), pendingRecord);
assert.throws(
  () =>
    validatePendingRecord({
      ...pendingRecord,
      client_record_id: "11111111-1111-4111-8111-111111111111"
    }),
  /Pending record ID must match/
);

assert.equal(dateToShanghaiMidnightMs("2026-08-05"), 1785859200000);

console.log("All local checks passed.");
