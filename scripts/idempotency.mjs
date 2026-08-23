import { randomUUID } from "node:crypto";
import { assertClientRecordId } from "./build-feishu-payload.mjs";

export function createClientRecordId() {
  return randomUUID();
}

export function buildDuplicateSearchPayload(clientRecordId) {
  assertClientRecordId(clientRecordId);

  return {
    filter: {
      conjunction: "and",
      conditions: [
        {
          field_name: "client_record_id",
          operator: "is",
          value: [clientRecordId]
        }
      ]
    },
    field_names: ["client_record_id"]
  };
}

export function validatePendingRecord(pendingRecord) {
  if (!pendingRecord || typeof pendingRecord !== "object") {
    throw new Error("Pending record must be an object.");
  }

  assertClientRecordId(pendingRecord.client_record_id);

  if (
    typeof pendingRecord.created_at !== "string" ||
    Number.isNaN(Date.parse(pendingRecord.created_at))
  ) {
    throw new Error("Pending record created_at must be an ISO date-time.");
  }

  const payloadId = pendingRecord.record_payload?.fields?.client_record_id;
  if (payloadId !== pendingRecord.client_record_id) {
    throw new Error("Pending record ID must match payload client_record_id.");
  }

  return pendingRecord;
}

export function decideCreateAction(searchResponse, clientRecordId) {
  assertClientRecordId(clientRecordId);

  if (!searchResponse || typeof searchResponse !== "object") {
    throw new Error("Search response must be an object.");
  }

  if (searchResponse.code !== 0) {
    throw new Error(`Duplicate search failed with code ${searchResponse.code}.`);
  }

  const items = searchResponse.data?.items;
  if (!Array.isArray(items)) {
    throw new Error("Duplicate search response is missing data.items.");
  }

  const matchingItems = items.filter(
    (item) => item?.fields?.client_record_id === clientRecordId
  );

  if (matchingItems.length > 0) {
    return {
      action: "skip_create",
      matchCount: matchingItems.length,
      recordIds: matchingItems.map((item) => item.record_id).filter(Boolean)
    };
  }

  return {
    action: "create",
    matchCount: 0,
    recordIds: []
  };
}
