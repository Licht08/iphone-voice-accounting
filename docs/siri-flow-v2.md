# Siri「语音记录」独立搭建手册 V2

这是一份从零开始的完整搭建说明，第一步就是新建一个空白的 Siri 流程。

> 本文的基础流程必须同时应用 `docs/idempotency.md`。没有 `client_record_id`、pending 文件和写入前查询的版本，不具备超时重试防重能力。

完成后的交互方式：

```text
你：嘿 Siri，语音记录
Siri 开始听写
你：昨天打车花了35
Siri：金额35元，分类交通，备注昨天打车，日期2026-08-07。请选择确认写入或取消。
你：确认写入
Siri：已记账，交通35元
```

正常情况下，Siri 不会分别询问金额、分类、备注和日期。AI 无法确定某个必填字段时，Siri 才会追问那个字段。

> `AI_API_KEY` 和 `FEISHU_APP_SECRET` 是密钥，只能填写在自己的 iPhone 中，不要截图、发送或写入公开文件。

## 1. 开始前需要准备什么

开始前准备下面七项内容：

| 变量名 | 填写内容 | 示例格式 |
| --- | --- | --- |
| `AI_BASE_URL` | DeepSeek 对话接口地址 | `https://api.deepseek.com/v1/chat/completions` |
| `AI_MODEL` | DeepSeek 模型名称 | `deepseek-chat` |
| `AI_API_KEY` | DeepSeek API Key | 只填写到手机中 |
| `FEISHU_APP_ID` | 飞书自建应用 App ID | 通常以 `cli_` 开头 |
| `FEISHU_APP_SECRET` | 飞书自建应用 App Secret | 只填写到手机中 |
| `FEISHU_APP_TOKEN` | 多维表格标识 | `/base/` 后、`?` 前的内容 |
| `FEISHU_TABLE_ID` | 数据表标识 | `table=` 后以 `tbl` 开头的内容 |

飞书多维表格必须提前存在这些字段：

| 字段名 | 类型 | 可用值 |
| --- | --- | --- |
| `金额` | 数字 | 数字 |
| `分类` | 单选 | `餐饮`、`交通`、`购物`、`娱乐`、`生活`、`其他` |
| `备注` | 文本 | 任意文本 |
| `日期` | 日期 | 毫秒时间戳 |
| `原始语音文本` | 文本 | 任意文本 |
| `状态` | 单选 | `已确认`、`待修正` |
| `client_record_id` | 文本 | 快捷指令生成的 UUID |

## 2. 先理解“普通文字”和“变量胶囊”

快捷指令里的变量通常显示成蓝色或橙色的小胶囊。

本文出现下面写法时：

```text
已记账：[confirmed_category变量] [confirmed_amount变量] 元
```

实际操作方法是：

1. 先输入普通文字 `已记账：`。
2. 点键盘上方的“变量”或“选择变量”。
3. 选择 `confirmed_category`，让它显示成变量胶囊。
4. 输入一个空格。
5. 再插入变量胶囊 `confirmed_amount`。
6. 最后输入普通文字 `元`。

不要直接用键盘打出 `confirmed_amount`。手打出来的是普通文字，不会自动变成金额。

## 3. 新建 Siri 流程「语音记录」

1. 打开 iPhone 的「快捷指令」App。
2. 进入底部的「快捷指令」。
3. 不要进入「自动化」。
4. 点右上角 `+`。
5. 点顶部名称。
6. 名称填写：`语音记录`。
7. 可以选择一个容易识别的图标。

后面所有动作都添加到这个 `语音记录` 中，并且严格按照本文顺序从上到下排列。

## 4. 添加七组固定配置

每组固定配置都由两个动作组成：

```text
文本
设定变量
```

### 4.1 添加 AI_BASE_URL

1. 在底部搜索框搜索：`文本`。
2. 添加 `文本` 动作。
3. 内容填写：

```text
https://api.deepseek.com/v1/chat/completions
```

4. 在它下面搜索并添加：`设定变量`。
5. 变量名填写：`AI_BASE_URL`。
6. 值选择上一步的“文本”。

完成后应显示成类似：

```text
文本 https://api.deepseek.com/v1/chat/completions
将变量 AI_BASE_URL 设为 文本
```

### 4.2 添加 AI_MODEL

1. 添加动作：`文本`。
2. 内容填写：`deepseek-chat`。
3. 添加动作：`设定变量`。
4. 变量名填写：`AI_MODEL`。
5. 值选择上一步的“文本”。

### 4.3 添加 AI_API_KEY

1. 添加动作：`文本`。
2. 内容填写自己的 DeepSeek API Key。
3. 添加动作：`设定变量`。
4. 变量名填写：`AI_API_KEY`。
5. 值选择上一步的“文本”。

### 4.4 添加 FEISHU_APP_ID

1. 添加动作：`文本`。
2. 内容填写飞书自建应用的 App ID。
3. 添加动作：`设定变量`。
4. 变量名填写：`FEISHU_APP_ID`。
5. 值选择上一步的“文本”。

### 4.5 添加 FEISHU_APP_SECRET

1. 添加动作：`文本`。
2. 内容填写飞书自建应用的 App Secret。
3. 添加动作：`设定变量`。
4. 变量名填写：`FEISHU_APP_SECRET`。
5. 值选择上一步的“文本”。

### 4.6 添加 FEISHU_APP_TOKEN

1. 添加动作：`文本`。
2. 内容填写普通多维表格地址中 `/base/` 后、`?` 前的内容。
3. 添加动作：`设定变量`。
4. 变量名填写：`FEISHU_APP_TOKEN`。
5. 值选择上一步的“文本”。

### 4.7 添加 FEISHU_TABLE_ID

1. 添加动作：`文本`。
2. 内容填写多维表格地址中 `table=` 后、下一个 `&` 前的内容。
3. 添加动作：`设定变量`。
4. 变量名填写：`FEISHU_TABLE_ID`。
5. 值选择上一步的“文本”。

现在向上检查，应该已经存在：

```text
AI_BASE_URL
AI_MODEL
AI_API_KEY
FEISHU_APP_ID
FEISHU_APP_SECRET
FEISHU_APP_TOKEN
FEISHU_TABLE_ID
```

## 5. 添加 Siri 听写

1. 在七组固定配置下面添加动作：`听写文本`。
2. 语言选择：`中文（普通话）`。
3. 停止听写选择：`暂停后`。
4. 在它下面添加动作：`设定变量`。
5. 变量名填写：`raw_text`。
6. 值选择上一步“听写文本”的输出。

第一次测试时，可以在下面临时添加动作：`快速查看`。

1. `快速查看` 的输入选择变量 `raw_text`。
2. 点右下角运行按钮。
3. 说：`今天晚上吃饭花了28`。
4. 如果快速查看显示同样文字，说明听写正确。
5. 测试后删除这个临时 `快速查看`。

## 6. 获取当前时间 now

有些 iOS 版本没有“当前日期”，但有“日期”。使用下面流程：

1. 添加动作：`日期`。
2. 确认动作中的值是“当前日期”。
3. 添加动作：`格式化日期`。
4. 日期选择上一步的“日期”。
5. 格式选择：`ISO 8601`。
6. 如果没有 ISO 8601，选择自定格式并填写：

```text
yyyy-MM-dd'T'HH:mm:ssXXX
```

7. 添加动作：`设定变量`。
8. 变量名填写：`now`。
9. 值选择上一步“格式化后的日期”。

## 7. 组装 AI 输入 ai_input

为了避免 JSON 中嵌套 JSON，这一版把 `ai_input` 做成一行普通文本。

1. 添加动作：`文本`。
2. 输入下面内容：

```text
原始文本：[raw_text变量]；当前时间：[now变量]；时区：Asia/Shanghai；允许分类：餐饮、交通、购物、娱乐、生活、其他。
```

3. `[raw_text变量]` 的位置插入变量胶囊 `raw_text`。
4. `[now变量]` 的位置插入变量胶囊 `now`。
5. 添加动作：`设定变量`。
6. 变量名填写：`ai_input`。
7. 值选择上一步的“文本”。

临时检查时，可以添加 `快速查看` 并选择变量 `ai_input`。正常内容类似：

```text
原始文本：今天晚上吃饭花了28；当前时间：2026-08-08T20:30:00+08:00；时区：Asia/Shanghai；允许分类：餐饮、交通、购物、娱乐、生活、其他。
```

检查后删除临时动作。

## 8. 组装 DeepSeek 请求体 ai_body

1. 添加动作：`文本`。
2. 粘贴下面内容：

```json
{
  "model": "AI_MODEL",
  "messages": [
    {
      "role": "system",
      "content": "你是个人记账文本解析器。只输出一个 JSON 对象，不要 Markdown，不要代码块，不要解释。字段固定为 amount、category、note、occurred_at、raw_text、missing_fields。amount 必须是数字，金额不明确时填 null，并在 missing_fields 中加入 amount。category 只能是餐饮、交通、购物、娱乐、生活、其他，不得输出历史选项其它。note 是简短中文备注，不重复金额。occurred_at 必须是 YYYY-MM-DD。未说日期时按 Asia/Shanghai 使用当天。raw_text 原样返回原始文本。missing_fields 只填写无法确定的字段名。"
    },
    {
      "role": "user",
      "content": "ai_input"
    }
  ],
  "temperature": 0,
  "response_format": {
    "type": "json_object"
  }
}
```

3. 找到普通文字 `AI_MODEL`。
4. 删除这段普通文字，在原位置插入变量胶囊 `AI_MODEL`。
5. 保留变量胶囊两侧的双引号。
6. 找到普通文字 `ai_input`。
7. 删除这段普通文字，在原位置插入变量胶囊 `ai_input`。
8. 保留变量胶囊两侧的双引号。
9. 添加动作：`设定变量`。
10. 变量名填写：`ai_body`。
11. 值选择上一步的“文本”。

最终 `ai_body` 是请求体，不是网址。不要对它使用“从输入中获取 URL”。

## 9. 调用 DeepSeek

1. 添加动作：`获取 URL 内容`。
2. URL 位置选择变量胶囊 `AI_BASE_URL`。
3. 点开动作右侧或底部的详细设置。
4. 方法选择：`POST`。
5. 找到“头部”。
6. 添加第一行头部：

```text
键：Authorization
文本：Bearer [AI_API_KEY变量]
```

具体操作：

1. 键的位置输入普通文字 `Authorization`。
2. 文本的位置先输入 `Bearer`。
3. 在 `Bearer` 后输入一个空格。
4. 再插入变量胶囊 `AI_API_KEY`。

添加第二行头部：

```text
键：Content-Type
文本：application/json
```

继续设置请求体：

1. 请求体类型选择：`文件`。
2. 文件位置选择变量胶囊 `ai_body`。
3. 在“获取 URL 内容”下面添加动作：`设定变量`。
4. 变量名填写：`ai_raw_response`。
5. 值选择上一步产生的 `URL 的内容`。

不要把 `ai_raw_response` 设置成 `AI_BASE_URL`。前者是接口返回结果，后者只是接口地址。

## 10. 从 DeepSeek 响应中取得 content_text

DeepSeek 返回的真正记账 JSON 位于：

```text
ai_raw_response
└─ choices
   └─ 第一项
      └─ message
         └─ content
```

必须按照下面顺序逐层取得，不能直接从最外层获取 `amount`。

### 10.1 ai_raw_response 转成 ai_response

1. 添加动作：`从输入中获取字典`。
2. 输入选择变量 `ai_raw_response`。
3. 添加动作：`设定变量`。
4. 变量名填写：`ai_response`。
5. 值选择上一步产生的“字典”。

`ai_response` 必须是整个返回字典，不能设置成“键”或 `choices`。

### 10.2 获取 choices

1. 添加动作：`获取字典值`。
2. 字典选择变量胶囊 `ai_response`。
3. 键的位置输入普通文字：`choices`。
4. 添加动作：`设定变量`。
5. 变量名填写：`choices`。
6. 值选择紧挨着上一步的“字典值”。

这里键位置的 `choices` 是普通键名，不需要提前创建变量。

### 10.3 获取第一项 first_choice

1. 添加动作：`获取列表项目`。
2. 列表选择变量 `choices`。
3. 项目选择：`第一项`。
4. 添加动作：`设定变量`。
5. 变量名填写：`first_choice`。
6. 值选择上一步的“来自列表的项目”。

### 10.4 获取 message_dict

1. 添加动作：`获取字典值`。
2. 字典选择变量 `first_choice`。
3. 键输入普通文字：`message`。
4. 添加动作：`设定变量`。
5. 变量名填写：`message_dict`。
6. 值选择紧挨着上一步的“字典值”。

### 10.5 获取 content_text

1. 添加动作：`获取字典值`。
2. 字典选择变量 `message_dict`。
3. 键输入普通文字：`content`。
4. 添加动作：`设定变量`。
5. 变量名填写：`content_text`。
6. 值选择紧挨着上一步的“字典值”。

`content_text` 是 AI 返回的纯 JSON 文本，正常结果类似：

```json
{
  "amount": 28,
  "category": "餐饮",
  "note": "今天晚上吃饭",
  "occurred_at": "2026-08-08",
  "raw_text": "今天晚上吃饭花了28",
  "missing_fields": []
}
```

### 10.6 content_text 转成 parsed

1. 添加动作：`从输入中获取字典`。
2. 输入选择变量 `content_text`。
3. 添加动作：`设定变量`。
4. 变量名填写：`parsed`。
5. 值选择上一步产生的“字典”。

## 11. 从 parsed 取出六个字段

每个字段都需要一组“获取字典值 + 设定变量”。每次设置变量时，都要选择紧挨着上一个动作产生的“字典值”。

### 11.1 amount

1. 添加动作：`获取字典值`。
2. 字典选择 `parsed`。
3. 键输入：`amount`。
4. 添加动作：`设定变量`。
5. 变量名填写：`amount`。
6. 值选择上一步的“字典值”。

### 11.2 category

1. `获取字典值`：在 `parsed` 中获取键 `category`。
2. `设定变量`：`category` = 上一步的“字典值”。

### 11.3 note

1. `获取字典值`：在 `parsed` 中获取键 `note`。
2. `设定变量`：`note` = 上一步的“字典值”。

### 11.4 occurred_at

1. `获取字典值`：在 `parsed` 中获取键 `occurred_at`。
2. `设定变量`：`occurred_at` = 上一步的“字典值”。

### 11.5 confirmed_raw_text

1. `获取字典值`：在 `parsed` 中获取键 `raw_text`。
2. 添加动作：`设定变量`。
3. 变量名填写：`confirmed_raw_text`。
4. 值选择上一步的“字典值”。

注意：JSON 键名是 `raw_text`，保存后的变量名才是 `confirmed_raw_text`。

### 11.6 missing_fields

1. `获取字典值`：在 `parsed` 中获取键 `missing_fields`。
2. `设定变量`：`missing_fields` = 上一步的“字典值”。

## 12. 把 AI 结果直接保存成最终变量

这里全部使用动作：`设定变量`。

不要添加固定执行的“询问输入”，否则 Siri 会逐项询问。

### 12.1 confirmed_amount

1. 添加动作：`设定变量`。
2. 变量名填写：`confirmed_amount`。
3. 值选择变量胶囊 `amount`。

最终显示：

```text
将变量 confirmed_amount 设为 amount
```

### 12.2 confirmed_category

1. 添加动作：`设定变量`。
2. 变量名填写：`confirmed_category`。
3. 值选择变量胶囊 `category`。

### 12.3 confirmed_note

1. 添加动作：`设定变量`。
2. 变量名填写：`confirmed_note`。
3. 值选择变量胶囊 `note`。

### 12.4 confirmed_date

1. 添加动作：`设定变量`。
2. 变量名填写：`confirmed_date`。
3. 值选择变量胶囊 `occurred_at`。

完成后应该连续看到：

```text
将变量 confirmed_amount 设为 amount
将变量 confirmed_category 设为 category
将变量 confirmed_note 设为 note
将变量 confirmed_date 设为 occurred_at
```

右边的 `amount`、`category`、`note`、`occurred_at` 都必须是变量胶囊。

## 13. 只在必填字段不明确时追问

这部分位于四个直接赋值动作下面。

### 13.1 金额不明确时追问

1. 添加动作：`如果`。
2. 左边选择变量 `missing_fields`。
3. 条件选择：`包含`。
4. 右边输入普通文字：`amount`。
5. 在“如果”分支内添加动作：`询问输入`。
6. 提示填写：`金额不明确，请说出准确金额`。
7. 输入类型选择：`数字`。
8. 在它下面添加动作：`设定变量`。
9. 变量名填写：`confirmed_amount`。
10. 值选择刚才的“提供的输入”。
11. “否则”分支不添加动作。
12. 保留“结束如果”。

例如你说“买东西一百多”，AI 应把 `amount` 放进 `missing_fields`，这时 Siri 才会询问准确金额。

### 13.2 分类不明确时追问

1. 添加动作：`如果`。
2. 左边选择变量 `missing_fields`。
3. 条件选择：`包含`。
4. 右边输入普通文字：`category`。
5. 在“如果”分支内添加动作：`询问输入`。
6. 提示填写：`分类不明确，请回答餐饮、交通、购物、娱乐、生活或其他`。
7. 输入类型选择：`文本`。
8. 默认答案选择变量 `confirmed_category`。
9. 在它下面添加动作：`设定变量`。
10. 变量名填写：`confirmed_category`。
11. 值选择刚才的“提供的输入”。
12. 保留“结束如果”。

### 13.3 日期不明确时追问

1. 添加动作：`如果`。
2. 左边选择变量 `missing_fields`。
3. 条件选择：`包含`。
4. 右边输入普通文字：`occurred_at`。
5. 在“如果”分支内添加动作：`询问输入`。
6. 提示填写：`日期不明确，请按 YYYY-MM-DD 回答`。
7. 输入类型选择：`文本`。
8. 默认答案选择变量 `confirmed_date`。
9. 在它下面添加动作：`设定变量`。
10. 变量名填写：`confirmed_date`。
11. 值选择刚才的“提供的输入”。
12. 保留“结束如果”。

备注不需要追问。AI 生成简短备注后直接使用。

## 14. 组装并朗读确认内容

### 14.1 创建 confirmation_text

1. 添加动作：`文本`。
2. 输入：

```text
金额：[confirmed_amount变量] 元
分类：[confirmed_category变量]
备注：[confirmed_note变量]
日期：[confirmed_date变量]
```

3. 每个方括号位置都插入对应变量胶囊。
4. 每一项之间按回车换行。
5. 添加动作：`设定变量`。
6. 变量名填写：`confirmation_text`。
7. 值选择上一步的“文本”。

### 14.2 让 Siri 读出确认内容

1. 添加动作：`朗读文本`。
2. 输入选择变量 `confirmation_text`。

如果找不到 `朗读文本`，搜索“朗读”或“说出文本”。

### 14.3 添加确认菜单

1. 添加动作：`从菜单中选取`。
2. 提示填写：`请选择确认写入或取消`。
3. 菜单项只添加：

```text
确认写入
取消
```

添加后会自动出现：

```text
确认写入
取消
结束菜单
```

这些是分支边界。

后面的日期转换、飞书 token 和写入动作，都必须放在“确认写入”下面、“取消”上面。

取消提示和停止动作必须放在“取消”下面、“结束菜单”上面。

## 15. 确认写入分支：发生日期转毫秒

找到菜单自动生成的“确认写入”卡片，在它下面添加：

1. 动作：`从输入中获取日期`。
2. 输入选择变量 `confirmed_date`。
3. 添加动作：`获取日期间的时长`。部分版本显示为“获取日期之间的时间”。
4. 起始日期设置为：`1970年1月1日 00:00`。
5. 结束日期选择上一步得到的日期。
6. 单位选择：`秒`。
7. 添加动作：`计算`。
8. 第一个数字选择上一步的结果。
9. 不要输入“上一步结果”这几个字。
10. 运算选择乘法 `×`。
11. 第二个数字输入：`1000`。
12. 添加动作：`设定变量`。
13. 变量名填写：`occurred_at_ms`。
14. 值选择“计算结果”。

`occurred_at_ms` 正常应是 13 位数字。

## 16. 确认写入分支：组装飞书 token 请求体

1. 添加动作：`文本`。
2. 粘贴：

```json
{
  "app_id": "FEISHU_APP_ID",
  "app_secret": "FEISHU_APP_SECRET"
}
```

3. 删除普通文字 `FEISHU_APP_ID`。
4. 在原位置插入变量胶囊 `FEISHU_APP_ID`，保留双引号。
5. 删除普通文字 `FEISHU_APP_SECRET`。
6. 在原位置插入变量胶囊 `FEISHU_APP_SECRET`，保留双引号。
7. 添加动作：`设定变量`。
8. 变量名填写：`feishu_token_body`。
9. 值选择上一步的“文本”。

## 17. 确认写入分支：请求飞书 token

### 18.1 添加 token URL

1. 添加动作：`URL`。
2. 内容填写：

```text
https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal
```

3. 添加动作：`设定变量`。
4. 变量名填写：`feishu_token_url`。
5. 值选择上一步的 URL。

### 18.2 调用 token 接口

1. 添加动作：`获取 URL 内容`。
2. URL 选择变量 `feishu_token_url`。
3. 方法选择：`POST`。
4. 添加一个头部：

```text
键：Content-Type
文本：application/json; charset=utf-8
```

5. 请求体选择：`文件`。
6. 文件选择变量 `feishu_token_body`。
7. 添加动作：`从输入中获取字典`。
8. 输入选择刚才的 `URL 的内容`。
9. 添加动作：`获取字典值`。
10. 字典选择上一步的“字典”。
11. 键输入：`tenant_access_token`。
12. 添加动作：`设定变量`。
13. 变量名填写：`tenant_access_token`。
14. 值选择紧挨着上一步的“字典值”。

### 18.3 token 为空时停止

1. 添加动作：`如果`。
2. 左边选择变量 `tenant_access_token`。
3. 条件选择：`没有任何值`。
4. 在“如果”分支添加动作：`朗读文本`。
5. 内容填写：`飞书授权失败，记录没有写入`。
6. 在它下面添加动作：`停止执行此快捷指令`。
7. “否则”分支不放动作。
8. 保留“结束如果”。

不要把 `tenant_access_token` 放进快速查看或截图。

## 18. 确认写入分支：组装飞书记录 body

1. 添加动作：`文本`。
2. 粘贴：

```json
{
  "fields": {
    "金额": confirmed_amount,
    "分类": "confirmed_category",
    "备注": "confirmed_note",
    "日期": occurred_at_ms,
    "原始语音文本": "confirmed_raw_text",
    "状态": "已确认",
    "client_record_id": "client_record_id"
  }
}
```

3. 按下面规则把普通文字替换成变量胶囊：

| 普通文字 | 插入变量 | 变量两侧是否保留双引号 |
| --- | --- | --- |
| `confirmed_amount` | `confirmed_amount` | 否 |
| `confirmed_category` | `confirmed_category` | 是 |
| `confirmed_note` | `confirmed_note` | 是 |
| `occurred_at_ms` | `occurred_at_ms` | 否 |
| `confirmed_raw_text` | `confirmed_raw_text` | 是 |
| `client_record_id` | `client_record_id` | 是 |

4. 添加动作：`设定变量`。
5. 变量名填写：`feishu_record_body`。
6. 值选择上一步的“文本”。

金额和发生日期是数字，所以不能有双引号。其他字段是文本，所以必须保留双引号。

完成 body 后，必须按 `docs/idempotency.md` 保存 pending 文件并查询 `client_record_id`，不能直接调用新增接口。

## 19. 确认写入分支：组装飞书记录 URL

1. 添加动作：`文本`。
2. 输入：

```text
https://open.feishu.cn/open-apis/bitable/v1/apps/FEISHU_APP_TOKEN/tables/FEISHU_TABLE_ID/records
```

3. 删除普通文字 `FEISHU_APP_TOKEN`。
4. 在原位置插入变量胶囊 `FEISHU_APP_TOKEN`。
5. 删除普通文字 `FEISHU_TABLE_ID`。
6. 在原位置插入变量胶囊 `FEISHU_TABLE_ID`。
7. 添加动作：`设定变量`。
8. 变量名填写：`feishu_record_url`。
9. 值选择上一步的“文本”。

正确网址最终类似：

```text
https://open.feishu.cn/open-apis/bitable/v1/apps/一段app_token/tables/一段table_id/records
```

## 20. 确认写入分支：新增飞书记录

1. 添加动作：`获取 URL 内容`。
2. URL 选择变量 `feishu_record_url`。
3. 方法选择：`POST`。
4. 添加第一行头部：

```text
键：Authorization
文本：Bearer [tenant_access_token变量]
```

`Bearer` 后面必须有一个空格，再插入 `tenant_access_token` 变量胶囊。

5. 添加第二行头部：

```text
键：Content-Type
文本：application/json; charset=utf-8
```

6. 请求体选择：`文件`。
7. 文件选择变量 `feishu_record_body`。
8. 添加动作：`从输入中获取字典`。
9. 输入选择刚才的 `URL 的内容`。
10. 添加动作：`设定变量`。
11. 变量名填写：`feishu_record_response`。
12. 值选择上一步的“字典”。
13. 添加动作：`获取字典值`。
14. 字典选择变量 `feishu_record_response`。
15. 键输入：`code`。
16. 添加动作：`设定变量`。
17. 变量名填写：`feishu_code`。
18. 值选择紧挨着上一步的“字典值”。

## 22. 确认写入分支：判断是否成功

1. 在 `feishu_code` 下面添加动作：`如果`。
2. 条件设置：变量 `feishu_code` 等于数字 `0`。

在“如果”分支中添加：

1. 动作：`文本`。
2. 内容填写：

```text
已记账，[confirmed_category变量]，[confirmed_amount变量] 元
```

3. 添加动作：`朗读文本`。
4. 输入选择上一步的文本。
5. 可选添加 `显示提醒`，标题也选择上一步文本。

在“否则”分支中添加：

1. 动作：`文本`。
2. 内容填写：

```text
记账失败，飞书错误码 [feishu_code变量]
```

3. 添加动作：`朗读文本`。
4. 输入选择上一步文本。
5. 可选添加 `显示提醒`。

最后保留“结束如果”。只有 `feishu_code = 0` 才能朗读“已记账”。

## 23. 取消分支

找到菜单中的“取消”卡片。在“取消”下面、“结束菜单”上面添加：

1. 动作：`朗读文本`。
2. 内容填写：`已取消，没有写入飞书`。
3. 添加动作：`显示提醒`。
4. 标题填写：`已取消，没有写入飞书`。
5. 关闭“显示取消按钮”。
6. 添加动作：`停止执行此快捷指令`。

正确菜单结构必须是：

```text
确认写入
  日期转 occurred_at_ms
  获取 tenant_access_token
  组装 feishu_record_body
  写入飞书
  判断 feishu_code
  朗读成功或失败

取消
  朗读已取消
  显示已取消
  停止执行此快捷指令

结束菜单
```

菜单项始终只有“确认写入”和“取消”。不要把“显示提醒”“朗读文本”或“停止执行”添加成菜单项。

## 24. 完成后的完整动作顺序

从顶部开始核对：

```text
文本 -> AI_BASE_URL
文本 -> AI_MODEL
文本 -> AI_API_KEY
文本 -> FEISHU_APP_ID
文本 -> FEISHU_APP_SECRET
文本 -> FEISHU_APP_TOKEN
文本 -> FEISHU_TABLE_ID

听写文本 -> raw_text
日期 -> 格式化日期 -> now

文本 -> ai_input
文本 -> ai_body
获取 DeepSeek URL 内容 -> ai_raw_response

ai_raw_response -> 字典 -> ai_response
ai_response 的 choices -> choices
choices 第一项 -> first_choice
first_choice 的 message -> message_dict
message_dict 的 content -> content_text
content_text -> 字典 -> parsed

parsed.amount -> amount
parsed.category -> category
parsed.note -> note
parsed.occurred_at -> occurred_at
parsed.raw_text -> confirmed_raw_text
parsed.missing_fields -> missing_fields

amount -> confirmed_amount
category -> confirmed_category
note -> confirmed_note
occurred_at -> confirmed_date

缺少 amount 时询问金额
缺少 category 时询问分类
缺少 occurred_at 时询问日期

组装 confirmation_text
朗读 confirmation_text
菜单：确认写入 / 取消

确认写入分支
  confirmed_date -> occurred_at_ms
  生成或恢复 client_record_id
  保存 pending-record.json
  请求 tenant_access_token
  查询 client_record_id
  仅在不存在时请求新增飞书记录
  确认已存在后清理 pending 文件
  code = 0 时朗读成功
  code != 0 时朗读失败

取消分支
  朗读取消
  停止执行

结束菜单
```

## 25. 第一次运行和授权

第一次不要直接喊 Siri，先手动运行一次：

1. 在「快捷指令」App 中打开 `语音记录`。
2. 点右下角运行按钮。
3. 系统询问麦克风权限时选择允许。
4. 系统询问语音识别权限时选择允许。
5. 系统询问访问 `api.deepseek.com` 时选择允许。
6. 系统询问访问 `open.feishu.cn` 时选择允许。
7. 说一条测试记录。
8. 选择“确认写入”。
9. 到飞书检查是否新增一行。

手动运行成功后，再使用 Siri。这样系统权限弹窗不会在 Siri 对话中间打断流程。

## 26. 正确使用 Siri

推荐分两句话操作：

```text
第一句：嘿 Siri，语音记录
等待听写开始
第二句：今天中午吃饭花了28
```

然后等待 Siri 朗读解析结果，再回答：

```text
确认写入
```

或者：

```text
取消
```

不要把唤醒词、流程名称和账单内容全部连成一句。Siri 不一定会把流程名称后面的内容传给“听写文本”。

## 27. 分阶段测试

### 27.1 测试听写

说：

```text
今天晚上吃饭花了28
```

预期 `raw_text` 显示同样内容。

### 27.2 测试 AI

临时快速查看 `content_text`，预期看到纯 JSON，并且没有 Markdown 代码块。

### 27.3 测试字段

临时创建一个 `文本`：

```text
金额：[amount变量]
分类：[category变量]
备注：[note变量]
日期：[occurred_at变量]
```

再使用 `显示提醒` 显示这个文本。预期字段都有值。

### 27.4 测试取消

在最终菜单选择“取消”，确认飞书没有新增记录。

### 27.5 测试写入

再次运行并选择“确认写入”，确认飞书新增一行。

### 27.6 测试生活支出

说：`交电费80`。

预期：

```text
金额：80
分类：生活
```

### 27.7 测试相对日期

说：`昨天打车35`。

预期分类为交通，日期为昨天。

### 27.8 测试模糊金额

说：`买东西一百多`。

预期 Siri 追问准确金额，不得直接写入。

## 28. 常见问题

### 28.1 Siri 每次仍然询问金额、分类、备注和日期

检查主流程中是否添加了固定执行的 `询问输入`。正确流程只允许在 `missing_fields` 条件成立的“如果”分支中询问。

### 28.2 快速查看只显示 api.deepseek.com

你查看的是请求 URL，不是返回结果。快速查看必须放在“获取 URL 内容”之后，并选择 `ai_raw_response`。

### 28.3 显示“无项目”

依次临时查看：

```text
ai_raw_response
choices
first_choice
message_dict
content_text
parsed
amount
```

第一个显示为空的位置，就是流程断开的地方。

### 28.4 ai_response 被设置成“键”

重新选择“从 ai_raw_response 获取字典”产生的整个字典。`ai_response` 不能等于“键”。

### 28.5 金额只显示标题，没有数字

先检查 `content_text` 中是否有 `"amount": 28`，再检查 `parsed -> amount`。不要只修改显示提醒。

### 28.6 无法将多信息文本转换为 URL

JSON 请求体被放到了 URL 位置。URL 只能选择 `AI_BASE_URL`、`feishu_token_url` 或 `feishu_record_url`；请求体应放在“文件”位置。

### 28.7 飞书写入失败

按顺序检查：

1. `tenant_access_token` 是否有值。
2. `feishu_code` 是否为 `0`。
3. 飞书字段名是否完全一致。
4. 金额、日期变量外是否错误地保留了双引号。
5. `Authorization` 是否为 `Bearer`、一个空格、token 变量。
6. 飞书应用是否有目标多维表格的编辑权限。
7. `FEISHU_APP_TOKEN` 和 `FEISHU_TABLE_ID` 是否填写正确。

### 28.8 Siri 没有朗读结果

确认成功和失败分支中存在 `朗读文本`，并且它的输入选择了上一个“文本”动作的输出。

### 28.9 Siri 找不到“语音记录”

1. 确认流程名称确实是 `语音记录`。
2. 先在快捷指令 App 中手动运行一次。
3. 再说：`嘿 Siri，运行语音记录`。
4. 如果仍然冲突，把名称改为更独特的 `语音记一笔`。
