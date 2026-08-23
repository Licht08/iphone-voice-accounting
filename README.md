# iPhone 语音记账到飞书多维表格

这是一个个人自用的快捷指令直连方案：iPhone 触发「记账」快捷指令，语音输入后交给 AI 解析，确认无误再写入飞书多维表格。

## 交付内容

- 快捷指令搭建步骤：`docs/shortcut-flow.md`
- 飞书新手配置手册：`docs/feishu-setup-beginner.md`
- 飞书字段和接口摘要：`docs/feishu-bitable.md`
- 防重复写入和超时恢复：`docs/idempotency.md`
- AI 解析契约和提示词：`docs/ai-contract.md`、`prompts/accounting-parser.md`
- 项目机制和架构理解手册：`docs/project-architecture-learning.md`
- 唯一字段与分类配置：`config/categories.json`
- 可验证示例：`samples/`
- 本地校验脚本：`scripts/validate.mjs`

## 最快落地步骤

1. 按 `docs/feishu-setup-beginner.md` 完成飞书网页配置。
2. 在飞书 API 调试台确认能新增一条测试记录。
3. 如果调试台成功，再继续搭建 iPhone 快捷指令。
4. 在 iPhone 快捷指令中按 `docs/shortcut-flow.md` 搭建「记账」。
5. 按 `docs/idempotency.md` 加入 `client_record_id`、本地 pending 文件和写入前查询。
6. 用 `prompts/accounting-parser.md` 作为 AI 解析提示词。
7. 在快捷指令中手动填写占位配置：`app_id`、`app_secret`、`app_token`、`table_id`、AI 接口配置。
8. 先用测试文本「中午吃饭花了28」跑通，再绑定侧边按钮或替代入口。

## 本地验证

```powershell
npm test
```

本地验证不会请求 AI 或飞书，只验证结构、示例和 payload 生成逻辑。

当前协议写入 `日期、金额、分类、备注、原始语音文本、状态、client_record_id` 七个字段。分类统一为 `餐饮、交通、购物、娱乐、生活、其他`；飞书历史选项 `其它` 不再用于新记录。

`client_record_id` 由 iPhone 生成并跨重试保留。每次新增前必须先查询该 ID；查询失败时禁止继续新增。

## 安全边界

首版选择快捷指令直连，真实密钥会保存在 iPhone 快捷指令中。它适合个人自用，不适合多人共享、公开分发或长期生产化。后续如果要多人使用，应改为服务端中转。
