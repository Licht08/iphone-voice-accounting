# 防重复写入与超时恢复

这份文档是所有快捷指令版本的必装步骤。它解决下面这种结果不明确的情况：

```text
快捷指令发出新增请求
-> 飞书已经写入
-> 响应在返回途中超时
-> 用户重新运行
-> 如果生成新 ID 并再次新增，就会出现两笔账
```

## 1. 方案结论

每次新记账生成一个 UUID，保存为 `client_record_id`。同一次记账的首次请求、超时恢复和人工重试必须使用同一个 ID。

完整防重依赖两部分：

1. 飞书记录保存 `client_record_id`。
2. iPhone 在首次写入前把 ID 和待写入 payload 保存为本地待处理文件。

只做第 1 项不够。如果用户重新运行时生成新 UUID，飞书仍会把它当成另一笔记录。

## 2. 飞书字段

在目标数据表新增字段：

| 字段名 | 类型 | 用途 |
| --- | --- | --- |
| `client_record_id` | 文本 | 标识一次记账尝试，内容为 UUID |

示例：

```text
3f27b5e2-12ab-4f06-9f3e-7e9b46a2d811
```

这个字段由快捷指令生成。AI 不得生成或修改它。

## 3. 本地待处理文件约定

快捷指令使用一个固定文件：

```text
iCloud Drive/Shortcuts/VoiceAccounting/pending-record.json
```

目录约定：

- `VoiceAccounting/` 只保存语音记账运行状态。
- `pending-record.json` 最多只有一个，表示上一笔尚未确认结果的记账。
- 文件内容不保存 API Key、App Secret 或 tenant token。
- 不按时间自动清理；只有确认飞书已存在记录，或用户明确放弃时才能删除。

文件结构：

```json
{
  "client_record_id": "3f27b5e2-12ab-4f06-9f3e-7e9b46a2d811",
  "created_at": "2026-08-23T20:30:00+08:00",
  "record_payload": {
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
}
```

## 4. 飞书查询接口

查询 URL：

```text
POST https://open.feishu.cn/open-apis/bitable/v1/apps/FEISHU_APP_TOKEN/tables/FEISHU_TABLE_ID/records/search?page_size=2
```

请求头与新增记录相同：

```text
Authorization: Bearer [tenant_access_token]
Content-Type: application/json; charset=utf-8
```

请求体：

```json
{
  "filter": {
    "conjunction": "and",
    "conditions": [
      {
        "field_name": "client_record_id",
        "operator": "is",
        "value": ["3f27b5e2-12ab-4f06-9f3e-7e9b46a2d811"]
      }
    ]
  },
  "field_names": ["client_record_id"]
}
```

`page_size=2` 是有意设置的：正常只能查到 0 或 1 条；查到 2 条时说明历史上已经产生重复数据，应停止新增并提示人工检查。

飞书官方接口说明：[查询记录](https://open.feishu.cn/document/uAjLw4CM/ukTMukTMukTM/reference/bitable-v1/app-table-record/search)。

## 5. 新记账流程

用户完成确认后，按下面顺序执行：

```text
生成一次 UUID -> client_record_id
-> 组装包含 client_record_id 的 feishu_record_body
-> 立即保存 pending-record.json
-> 获取 tenant_access_token
-> 按 client_record_id 查询飞书
   -> 查询失败：停止，不新增，保留 pending 文件
   -> 查到 1 条：视为已写入，删除 pending 文件
   -> 查到 2 条：停止并提示重复，保留 pending 文件
   -> 查到 0 条：允许调用新增记录接口
       -> code = 0：删除 pending 文件，提示成功
       -> 明确失败：保留 pending 文件，提示稍后恢复
       -> 超时或无响应：保留 pending 文件，直接结束
```

顺序不能交换。尤其不能在新增请求发出后才保存待处理文件，因为请求可能已经成功，但快捷指令来不及保存 ID。

## 6. 下次运行时的恢复流程

快捷指令开始后、听写新账单之前，先检查 `pending-record.json`。

如果文件不存在，进入正常的新记账流程。

如果文件存在：

1. 读取其中的 `client_record_id` 和 `record_payload`。
2. 获取飞书 token。
3. 按旧 `client_record_id` 查询。
4. 根据查询结果处理：

```text
查到 1 条
-> 上次其实已经写入
-> 删除 pending 文件
-> 提示“上一笔已确认写入，没有重复记账”

查到 0 条
-> 上次没有写入
-> 询问“重试 / 稍后处理 / 放弃此笔”
   -> 重试：使用文件里的原 payload，绝不生成新 ID
   -> 稍后处理：保留文件并结束
   -> 放弃此笔：再次展示账单内容，由用户明确确认后删除文件

查询失败
-> 无法判断是否已存在
-> 禁止新增
-> 保留文件并结束
```

在旧待处理记录解决前，不允许开始新记账。这样可以避免固定文件被新账单覆盖。

## 7. 快捷指令需要新增的变量

| 变量名 | 含义 |
| --- | --- |
| `client_record_id` | 当前待处理记录的 UUID |
| `pending_record` | 从本地文件读取的完整字典 |
| `pending_record_payload` | 待重试的飞书新增 payload |
| `feishu_search_url` | 飞书查询记录 URL |
| `feishu_search_body` | 按 ID 查询的请求体 |
| `feishu_search_response` | 查询接口响应字典 |
| `feishu_search_items` | `data.items` 列表 |
| `duplicate_count` | 查询到的相同 ID 记录数 |

生成 ID 时添加“生成 UUID”动作；部分 iOS 版本可能显示为“获取 UUID”。生成后立刻设置变量 `client_record_id`，本次重试链路不得再次执行该动作。

## 8. 必测场景

1. 正常新增：查询为 0 条，新增成功，pending 文件被删除。
2. 新增成功但模拟未清理文件：再次运行时查询为 1 条，不再新增，并清理文件。
3. 飞书查询失败：不得调用新增接口，pending 文件保留。
4. 查询为 0 条后重试：新增 payload 中的 ID 与 pending 文件完全一致。
5. 查询为 2 条：提示已经出现重复，不再新增。
6. 用户选择稍后处理：不得覆盖 pending 文件，也不得开始新听写。
7. 用户明确放弃：只删除 pending 文件，不删除飞书记录。

## 9. 能力边界

飞书文本字段本身不是这里声明的数据库唯一约束。“先查询再新增”是两个独立请求，因此不能解决两个设备同时查询为 0、随后同时新增的并发竞争。

当前方案适用于个人、单设备、串行运行。需要多人或严格并发唯一时，应改成服务端接收 `client_record_id`，在具备唯一约束或原子锁的存储层中执行幂等写入。
