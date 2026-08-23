# AI 解析契约

## 输入

```json
{
  "text": "中午吃饭花了28",
  "now": "2026-08-05T12:30:00+08:00",
  "timezone": "Asia/Shanghai",
  "categories": ["餐饮", "交通", "购物", "娱乐", "生活", "其他"]
}
```

## 输出

AI 必须只返回 JSON，不要 Markdown，不要解释文字。

```json
{
  "amount": 28,
  "category": "餐饮",
  "note": "中午吃饭",
  "occurred_at": "2026-08-05",
  "raw_text": "中午吃饭花了28",
  "missing_fields": []
}
```

## 字段规则

- `amount`：数字；不明确时填 `null`，并把 `amount` 加入 `missing_fields`。
- `category`：只能从输入 `categories` 中选择。
- 历史选项 `其它` 不再用于新记录，统一输出 `其他`。
- `note`：简短中文备注，不要重复金额。
- `occurred_at`：`YYYY-MM-DD`。
- `raw_text`：原始输入文本。
- `missing_fields`：缺失或不确定字段名数组。

`client_record_id` 不属于 AI 输出。它必须由快捷指令生成、持久化并加入最终飞书 payload；不得让 AI 生成或修改。

## 日期规则

- 未说日期：使用 `now` 所在日期。
- `昨天`：`now` 日期减 1 天。
- `前天`：`now` 日期减 2 天。
- `上周五` 等相对日期：按 `Asia/Shanghai` 解释。

## 不确定规则

以下情况不得自动写入，必须让快捷指令进入编辑确认：

- 金额不明确，例如「一百多」「几十块」。
- 只说「买东西」但没有金额。
- 日期无法判断。
- 分类无法合理归类。
