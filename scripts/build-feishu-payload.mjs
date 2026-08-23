const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertClientRecordId(clientRecordId) {
  if (typeof clientRecordId !== "string" || !UUID_PATTERN.test(clientRecordId)) {
    throw new Error("client_record_id must be a UUID.");
  }

  return clientRecordId;
}

export function dateToShanghaiMidnightMs(dateText) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
    throw new Error(`Invalid date: ${dateText}`);
  }

  const [year, month, day] = dateText.split("-").map(Number);
  return Date.UTC(year, month - 1, day) - SHANGHAI_OFFSET_MS;
}

export function buildFeishuPayload(parsed, clientRecordId) {
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Parsed result must be an object.");
  }

  if (parsed.amount === null || parsed.missing_fields?.includes("amount")) {
    throw new Error("Amount is missing. Confirm and edit before writing.");
  }

  assertClientRecordId(clientRecordId);

  return {
    fields: {
      金额: parsed.amount,
      分类: parsed.category,
      备注: parsed.note,
      日期: dateToShanghaiMidnightMs(parsed.occurred_at),
      原始语音文本: parsed.raw_text,
      状态: "已确认",
      client_record_id: clientRecordId
    }
  };
}
