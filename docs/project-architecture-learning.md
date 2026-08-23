# 项目架构理解手册

这份文档不是快捷指令操作教程，而是解释这个项目背后的机制：语音、AI、JSON、飞书接口之间到底如何配合，以及以后要改字段、改分类、改流程时应该按什么顺序动手。

## 1. 先给项目一句话定义

本项目是一个个人自用的语音记账自动化流程：

```text
iPhone 语音输入
-> 快捷指令组装请求
-> AI 把自然语言解析成固定 JSON
-> 快捷指令让用户确认
-> 快捷指令把 JSON 转成飞书接口需要的 payload
-> 飞书多维表格新增一条记录
```

它不是一个完整 App，也不是传统后端系统。首版选择快捷指令直连，是为了把个人使用场景做到最短路径。

## 2. 系统里有哪些角色

### 2.1 iPhone 快捷指令

快捷指令是这个项目的流程编排器。它负责：

- 启动记账流程。
- 获取语音听写结果。
- 组装 AI 请求。
- 调用 DeepSeek API。
- 读取 AI 返回的 JSON 字段。
- 让用户确认和修改。
- 获取飞书 token。
- 调用飞书新增记录接口。

可以把快捷指令理解为一个“没有代码文件的前端加流程脚本”。

### 2.2 AI

AI 的职责只有一个：把一句自然语言转换成固定结构。

例如用户说：

```text
中午吃饭花了28
```

AI 应该返回：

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

注意：AI 不是“匹配 JSON 文件”。更准确地说，AI 是根据提示词和输入内容，生成一个符合我们协议的 JSON 对象。

### 2.3 JSON

JSON 是系统之间交换数据的格式。它本身不是数据库，也不是智能逻辑。

在这个项目里，JSON 有三类作用：

- 给 AI 的输入 JSON：告诉 AI 用户说了什么、当前时间、允许分类有哪些。
- AI 返回的输出 JSON：告诉快捷指令金额、分类、备注、日期是什么。
- 发给飞书的 payload JSON：告诉飞书要新增哪几个字段。

### 2.4 飞书多维表格

飞书是最终数据存储位置。它要求新增记录时必须按自己的接口格式传数据。

例如：

```json
{
  "fields": {
    "金额": 28,
    "分类": "餐饮",
    "备注": "中午吃饭",
    "日期": 1785859200000,
    "原始语音文本": "中午吃饭花了28",
    "状态": "已确认",
    "client_record_id": "3f27b5e2-12ab-4f06-9f3e-7e9b46a2d811"
  }
}
```

这里的 `fields`、字段名、字段类型、日期毫秒时间戳，都是飞书接口要求。

## 3. 完整数据流

```mermaid
flowchart TD
  A["用户说一句话"] --> B["iPhone 听写成 raw_text"]
  B --> C["快捷指令组装 ai_input"]
  C --> D["DeepSeek API"]
  D --> E["AI 返回 content_text"]
  E --> F["快捷指令把 content_text 转成 parsed 字典"]
  F --> G["逐个取出 amount/category/note/occurred_at/raw_text/missing_fields"]
  G --> H["用户确认或修改"]
  H --> I["组装 feishu_record_body"]
  I --> J["获取 tenant_access_token"]
  J --> K["调用飞书新增记录 API"]
  K --> L["飞书表格新增一行"]
```

关键点：系统不是一步到位把语音写入飞书，而是分成多层转换。每一层都有自己的输入和输出。

## 4. AI 和 JSON 到底怎么配合

### 4.1 快捷指令先组装 AI 输入

快捷指令会把语音文本、当前时间、时区、分类列表放进一个 JSON：

```json
{
  "text": "中午吃饭花了28",
  "now": "2026-08-05T12:30:00+08:00",
  "timezone": "Asia/Shanghai",
  "categories": ["餐饮", "交通", "购物", "娱乐", "生活", "其他"]
}
```

这个 JSON 的作用是给 AI 提供上下文：

- `text`：要解析的原始内容。
- `now`：用于判断“今天、昨天、前天”。
- `timezone`：日期按中国时区解释。
- `categories`：限制 AI 只能从这些分类里选。

### 4.2 提示词约束 AI 的输出格式

提示词在 `prompts/accounting-parser.md`。它告诉 AI：

- 你是个人记账文本解析器。
- 只输出 JSON。
- 不要 Markdown。
- 不要解释文字。
- 字段固定为 `amount`、`category`、`note`、`occurred_at`、`raw_text`、`missing_fields`。
- `category` 只能从允许分类中选择。
- 金额不明确时，`amount` 填 `null`。

这就是第一层约束。

### 4.3 API 参数要求 AI 返回 JSON

快捷指令请求 DeepSeek 时，还会带上：

```json
{
  "response_format": {
    "type": "json_object"
  }
}
```

这表示要求模型尽量返回 JSON 对象。它是第二层约束。

注意：这仍然不是绝对可信。AI 可能返回字段缺失、分类错误、日期错误。所以后面还需要确认和验证。

### 4.4 快捷指令把 AI 响应逐层取出来

DeepSeek 返回的结构不是直接等于记账 JSON。记账 JSON 在这个路径里：

```text
ai_raw_response
└─ choices
   └─ 第一项
      └─ message
         └─ content
```

所以快捷指令必须按顺序取：

```text
ai_raw_response -> choices -> first_choice -> message_dict -> content_text
```

然后再把 `content_text` 转成字典 `parsed`。

如果跳过这一步，就拿不到 `amount`、`category` 这些字段。

## 5. 什么是“内部协议”

内部协议就是我们自己规定的数据结构。它不属于 DeepSeek，也不属于飞书，是本项目内部为了稳定协作定义的标准。

当前 AI 输出协议是：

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

每个字段的含义：

- `amount`：金额。必须是数字；不明确时是 `null`。
- `category`：分类。只能是 `餐饮`、`交通`、`购物`、`娱乐`、`生活`、`其他`。
- `note`：备注。简短描述事项，不要重复金额。
- `occurred_at`：发生日期，格式是 `YYYY-MM-DD`。
- `raw_text`：原始语音文本。
- `missing_fields`：缺失或不确定字段。

这些规则分别写在：

- `docs/ai-contract.md`
- `prompts/accounting-parser.md`
- `schemas/ai-parse-output.schema.json`
- `samples/ai-output.json`

架构上的要求是：这些文件必须保持一致。

## 6. 什么是“飞书 API 要求”

飞书不认识我们的 `amount`、`category`、`occurred_at`。飞书只认识它表格里的字段名：

```text
金额
分类
备注
日期
原始语音文本
状态
client_record_id
```

所以系统必须做一次转换：

```text
AI 输出字段 -> 飞书字段
```

对应关系是：

| AI 输出字段 | 飞书字段 |
| --- | --- |
| `amount` | `金额` |
| `category` | `分类` |
| `note` | `备注` |
| `occurred_at` | `日期` |
| `raw_text` | `原始语音文本` |
| 固定值 `已确认` | `状态` |
| 客户端生成的 UUID | `client_record_id` |

其中最容易出错的是日期。

AI 输出的是：

```json
"occurred_at": "2026-08-05"
```

飞书日期字段需要的是毫秒级时间戳：

```json
"日期": 1785859200000
```

本地脚本 `scripts/build-feishu-payload.mjs` 里有同样的转换逻辑，用来验证这个规则。

## 7. AI 出错时怎么防止脏数据写入

这个项目有三层防线。

### 7.1 提示词防线

提示词要求 AI 只输出固定 JSON，不要输出解释文字，不要输出额外字段。

这能减少错误，但不能彻底避免错误。

### 7.2 协议和示例防线

项目里有 schema 和 samples：

- `schemas/ai-parse-output.schema.json`
- `schemas/feishu-record.schema.json`
- `samples/ai-output.json`
- `samples/ambiguous-ai-output.json`
- `samples/feishu-record.payload.json`

它们用来验证项目文件之间是否一致。

例如：

- AI 输出字段有没有变。
- 分类是不是合法。
- 飞书字段有没有少。
- 日期能不能转成时间戳。
- 金额不明确时是否能识别为缺失。

### 7.3 用户确认防线

这是最重要的一层。

快捷指令在写入飞书前，会让用户确认金额、分类、备注和日期。用户取消时不写入飞书。

原因很直接：AI 不是可信系统，不能让 AI 的结果直接进入最终账本。

### 7.4 超时和重复写入防线

HTTP 请求超时不等于飞书没有写入。请求可能已经到达飞书，只是成功响应没有回到 iPhone。

因此项目不能把“重新点一次”实现成一次全新的新增请求。正确流程是：

```text
生成并持久化 client_record_id
-> 新增前按 ID 查询
-> 不存在才新增
-> 结果不明确时保留原 ID
-> 下次运行先查询旧 ID
```

这里的 `client_record_id` 不属于 AI 语义，也不能由 AI 生成。它是客户端控制写入副作用的确定性协议。完整状态机见 `docs/idempotency.md`。

## 8. 金额不明确时发生什么

如果用户说：

```text
买东西一百多
```

金额不精确，AI 应该返回：

```json
{
  "amount": null,
  "category": "购物",
  "note": "买东西",
  "occurred_at": "2026-08-05",
  "raw_text": "买东西一百多",
  "missing_fields": ["amount"]
}
```

含义是：

- AI 能判断这是购物。
- AI 能判断备注是买东西。
- 但金额不确定。
- 所以 `amount` 不能编造，必须是 `null`。
- `missing_fields` 必须包含 `amount`。

这类结果不能直接写入，必须让用户编辑确认金额。

## 9. 为什么配置要有唯一来源

项目规定 `config/categories.json` 是唯一配置来源。

它现在包含：

```json
{
  "fields": ["日期", "金额", "分类", "备注", "原始语音文本", "状态", "client_record_id"],
  "categories": ["餐饮", "交通", "购物", "娱乐", "生活", "其他"],
  "category_aliases": {
    "其它": "其他"
  },
  "statuses": ["已确认", "待修正"]
}
```

这样做是为了避免多个文件各自维护一套分类。

如果提示词里写了 `其他`，schema 里写了 `其它`，飞书里又只有 `其他`，系统就会出现看起来很小但很难排查的问题。

架构师要特别关注这种问题：多个地方表达同一条规则时，必须明确谁是源头。

## 10. 如果要修改内容，应该怎么操作

不要直接看到哪个文件顺手改哪个文件。正确方式是按影响范围从上到下改。

### 10.1 修改分类

例如要新增分类 `学习`。

正确顺序：

1. 改 `CLAUDE.md`，说明分类协议变化。
2. 改 `config/categories.json`，在 `categories` 中增加 `学习`。
3. 改 `schemas/ai-parse-output.schema.json`，允许 `学习`。
4. 改 `schemas/feishu-record.schema.json`，允许 `学习`。
5. 改 `prompts/accounting-parser.md`，加入分类说明。
6. 改 `docs/ai-contract.md`，同步字段规则。
7. 改 `docs/shortcut-flow.md`，同步快捷指令说明。
8. 改 `samples/*.json`，增加或更新示例。
9. 跑 `npm test`。
10. 最后确认飞书多维表格的 `分类` 单选字段也已经有 `学习`。

如果本地文件允许 `学习`，但飞书字段没有这个选项，写入时仍然可能失败。

### 10.2 修改字段

例如新增 `收支方向`。

这比新增分类风险更高，因为它涉及飞书表结构。当前项目规则里，数据库 schema 或数据结构变更需要先确认。

正确顺序：

1. 先设计协议：字段名叫 `direction` 还是 `type`，取值是 `收入/支出` 还是 `income/expense`。
2. 改 `CLAUDE.md`，说明项目从只记录支出变成支持收支方向。
3. 改 `config/categories.json`，增加方向配置，例如 `directions`。
4. 改飞书表结构约定，明确新增字段 `收支方向`。
5. 改 `schemas/ai-parse-output.schema.json`，增加 `direction`。
6. 改 `schemas/feishu-record.schema.json`，增加 `收支方向`。
7. 改 `prompts/accounting-parser.md`，要求 AI 判断方向。
8. 改 `docs/ai-contract.md`。
9. 改 `docs/shortcut-flow.md`。
10. 改 `scripts/build-feishu-payload.mjs`。
11. 改 `scripts/validate.mjs`。
12. 改 `samples/*.json`。
13. 跑 `npm test`。
14. 最后在 iPhone 快捷指令里同步新增取值、确认和写入动作。

### 10.3 修改 AI 模型或 API 地址

例如从 DeepSeek 换成其他模型。

需要检查：

- 新 API 的请求 URL 是否不同。
- Header 是否不同。
- 请求体字段是否不同。
- 响应路径是否还是 `choices -> message -> content`。
- 是否支持 `response_format: {"type": "json_object"}`。
- 返回内容是否仍然能转成 JSON 字典。

如果响应路径变了，快捷指令第 10 节的取值步骤也必须改。

### 10.4 修改飞书字段名

例如把 `备注` 改成 `说明`。

需要同步：

- 飞书多维表格真实字段名。
- `config/categories.json` 的 `fields`。
- `schemas/feishu-record.schema.json`。
- `samples/feishu-record.payload.json`。
- `scripts/build-feishu-payload.mjs`。
- `docs/shortcut-flow.md`。
- `docs/feishu-bitable.md`。

字段名必须完全一致。中文字段多一个空格、少一个字，都会导致写入失败。

## 11. 修改前先判断改的是哪一层

每次想改内容，先判断你改的是哪一层：

| 修改内容 | 属于哪一层 | 风险 |
| --- | --- | --- |
| 新增分类 | 内部协议 + 飞书单选项 | 中 |
| 改字段名 | 飞书 API payload + 文档 + 脚本 | 高 |
| 新增字段 | 内部协议 + 飞书表结构 + 快捷指令 | 高 |
| 改 AI 提示词 | AI 解析层 | 中 |
| 改 AI 服务商 | 外部依赖 + 响应解析 | 高 |
| 改快捷指令确认方式 | 用户确认流程 | 中 |
| 改日期规则 | AI 协议 + payload 转换 | 高 |

架构思维不是记住所有文件，而是先判断“这个改动会影响哪些边界”。

## 12. 本地验证在验证什么

运行：

```powershell
npm test
```

它不会真的调用 AI，也不会真的写飞书。

它验证的是：

- `config/categories.json` 和 schema 是否一致。
- 示例 AI 输出结构是否正确。
- 模糊金额是否会被标记为缺失。
- AI 输出能不能转换成飞书 payload。
- 日期能不能转成飞书需要的毫秒时间戳。
- `client_record_id` 是否为 UUID。
- 查询到同一 ID 时是否会跳过新增。

所以 `npm test` 只能证明本地协议没有明显冲突，不能证明真实 iPhone 快捷指令、DeepSeek API、飞书 API 一定可用。

真实链路还需要在 iPhone 上手动测试：

```text
中午吃饭花了28
昨天打车35
买东西一百多
```

## 13. 你应该怎么读这个项目

建议按这个顺序读：

1. `CLAUDE.md`：先看规则和边界。
2. `README.md`：看项目交付内容。
3. `docs/ai-contract.md`：理解 AI 输入输出协议。
4. `prompts/accounting-parser.md`：理解 AI 为什么会按这个格式输出。
5. `config/categories.json`：理解唯一配置来源。
6. `schemas/*.json`：理解结构约束。
7. `samples/*.json`：理解正确例子长什么样。
8. `scripts/build-feishu-payload.mjs`：理解内部协议如何转成飞书 payload。
9. `scripts/validate.mjs`：理解项目怎么自检。
10. `docs/shortcut-flow.md`：最后再看快捷指令实际搭建。

不要一开始就看 `docs/shortcut-flow.md`。那份文档很长，适合照着搭建，不适合先理解架构。

## 14. 一句话总结

这个项目的核心不是“语音输入调用 AI”，而是：

```text
用固定协议把不稳定的自然语言和 AI 输出，收束成可确认、可验证、可写入飞书的结构化记录。
```

以后你做任何修改，都先问四个问题：

1. 这次改动影响输入、内部协议、AI 输出，还是飞书 payload？
2. 哪个文件是这条规则的源头？
3. 哪些文件依赖这条规则，必须同步？
4. 改完用什么示例和命令证明它没有破坏现有流程？
