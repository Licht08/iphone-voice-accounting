# 飞书多维表格配置

如果你是第一次配置飞书，先看更详细的新手手册：`docs/feishu-setup-beginner.md`。本文只保留字段和接口摘要。

## 数据表字段

| 字段名 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 金额 | 数字 | 是 | 记账金额，默认人民币 |
| 分类 | 单选 | 是 | 固定分类列表 |
| 备注 | 文本 | 是 | AI 生成，可在确认页编辑 |
| 日期 | 日期 | 是 | 消费或收入发生日期 |
| 原始语音文本 | 文本 | 是 | 语音转文字原文 |
| 状态 | 单选 | 是 | `已确认` 或 `待修正` |
| client_record_id | 文本 | 是 | 客户端 UUID；AI 不得生成，用于超时重试防重 |

## 分类选项

- `餐饮`
- `交通`
- `购物`
- `娱乐`
- `生活`
- `其他`

现有表中的 `其它` 是历史遗留选项。保留历史数据即可，新记录统一使用 `其他`。

## 权限准备

1. 在飞书开放平台创建自建应用。
2. 开通多维表格新增记录相关权限。
3. 发布或启用应用权限变更。
4. 在目标多维表格右上角把应用添加为文档应用。
5. 确保应用对目标多维表格有编辑权限。

新手注意：第 4 步很容易漏。应用开了 API 权限，不等于它已经能访问你的具体多维表格。

## 需要从飞书取得的参数

- `app_id`：飞书自建应用 ID。
- `app_secret`：飞书自建应用密钥。
- `app_token`：多维表格 App 标识。
- `table_id`：目标数据表标识。

这些参数只填进 iPhone 快捷指令，不写入仓库文件。

## 接口

获取 `tenant_access_token`：

```http
POST https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal
```

新增记录：

```http
POST https://open.feishu.cn/open-apis/bitable/v1/apps/:app_token/tables/:table_id/records
```

按 `client_record_id` 查询记录：

```http
POST https://open.feishu.cn/open-apis/bitable/v1/apps/:app_token/tables/:table_id/records/search?page_size=2
```

查询请求使用 `filter.conditions`，其中 `field_name` 为 `client_record_id`、`operator` 为 `is`、`value` 为只包含当前 UUID 的数组。完整请求体和恢复流程见 `docs/idempotency.md`。

飞书日期字段使用毫秒级时间戳。本项目用本地脚本把 `YYYY-MM-DD` 转为当天 `Asia/Shanghai` 零点对应的 Unix 毫秒。
