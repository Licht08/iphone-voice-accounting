const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function dateToShanghaiMidnightMs(dateText) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
    throw new Error(`Invalid date: ${dateText}`);
  }

  const [year, month, day] = dateText.split("-").map(Number);
  return Date.UTC(year, month - 1, day) - SHANGHAI_OFFSET_MS;
}

export function buildFeishuPayload(parsed) {
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Parsed result must be an object.");
  }

  if (parsed.amount === null || parsed.missing_fields?.includes("amount")) {
    throw new Error("Amount is missing. Confirm and edit before writing.");
  }

  return {
    fields: {
      金额: parsed.amount,
      分类: parsed.category,
      备注: parsed.note,
      日期: dateToShanghaiMidnightMs(parsed.occurred_at),
      原始语音文本: parsed.raw_text,
      状态: "已确认"
    }
  };
}
