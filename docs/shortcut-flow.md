# iPhone 快捷指令「记账」完整新手搭建手册

这份文档记录已经实际跑通的完整流程。它适合直接打开「快捷指令」App，点运行按钮或用操作按钮启动。

> 本文的基础写入步骤必须同时应用 `docs/idempotency.md`。没有 `client_record_id`、pending 文件和写入前查询的版本，不具备超时重试防重能力。

最终效果：你说一句 `今天晚上吃饭花了28`，快捷指令调用 AI，得到金额、分类、备注和日期；你可以逐项修改，确认后写入飞书多维表格。

> 本文不会写入真实密钥。`AI_API_KEY`、`FEISHU_APP_SECRET` 等内容只能填写在你自己的 iPhone 中。

## 1. 先认识快捷指令里的三个概念

### 1.1 动作

底部搜索框中搜索并添加的每一张方块叫一个“动作”，例如：

- `文本`
- `设定变量`
- `听写文本`
- `获取 URL 内容`
- `获取字典值`

本文写“添加动作：`文本`”时，就是在底部搜索框输入“文本”，再点搜索结果中的对应动作。

### 1.2 变量名和变量值

例如下面这组由两个动作组成：

```text
文本：https://api.deepseek.com/v1/chat/completions
设定变量：AI_BASE_URL = 文本
```

- `AI_BASE_URL` 是变量名，由你在“设定变量”动作中输入。
- 右边的“文本”是上一个动作产生的值。
- 不能只输入变量名，却不给它一个值。

### 1.3 蓝色或橙色变量胶囊

快捷指令里的变量会显示成有颜色的小胶囊。本文写“插入变量 `amount`”时：

1. 点输入框。
2. 点键盘上方的“选择变量”或“变量”。
3. 在变量列表里选择 `amount`。
4. 确认输入框里出现变量胶囊。

不要直接用键盘打出 `amount` 这几个字。手打的是普通文字，不是变量。

## 2. 最终动作顺序

完成后，快捷指令从上到下应该是这个结构：

```text
固定配置变量
↓
听写文本 -> raw_text
↓
当前日期 -> now
↓
组装 ai_input
↓
组装 ai_body
↓
请求 DeepSeek
↓
ai_raw_response -> choices -> first_choice -> message -> content
↓
content 转字典 -> parsed
↓
取出 amount、category、note、occurred_at、raw_text、missing_fields
↓
逐项询问并保存 confirmed_* 变量
↓
菜单：确认写入 / 取消
├─ 确认写入：生成并保存 ID -> 获取飞书 token -> 查询 ID -> 必要时写入 -> 确认后清理 pending
└─ 取消：提示已取消 -> 停止快捷指令
```

## 3. 新建快捷指令

1. 打开 iPhone 的「快捷指令」App。
2. 进入底部的「快捷指令」，不要进入「自动化」。
3. 点右上角 `+`。
4. 点顶部名称，改成：`记账`。
5. 后续所有动作都在同一个快捷指令中，从上往下排列。

## 4. 添加七组固定配置变量

每一组都要添加一个 `文本`，再添加一个 `设定变量`。

### 4.1 AI_BASE_URL

1. 添加动作：`文本`。
2. 文本内容填写：

```text
https://api.deepseek.com/v1/chat/completions
```

3. 在它下面添加动作：`设定变量`。
4. 变量名填写：`AI_BASE_URL`。
5. 值选择上一步的“文本”。

### 4.2 AI_MODEL

1. 添加动作：`文本`。
2. 文本内容填写：`deepseek-chat`。
3. 添加动作：`设定变量`。
4. 变量名填写：`AI_MODEL`。
5. 值选择上一步的“文本”。

使用 `deepseek-chat` 可以避免返回很长的 `reasoning_content`。真正的记账 JSON 仍然要从 `message.content` 中取得。

### 4.3 AI_API_KEY

1. 添加动作：`文本`。
2. 文本内容填写你自己的 DeepSeek API Key。
3. 添加动作：`设定变量`。
4. 变量名填写：`AI_API_KEY`。
5. 值选择上一步的“文本”。

不要截图或发送这个值。如果密钥曾经出现在公开截图中，应到 DeepSeek 后台作废并重新生成。

### 4.4 FEISHU_APP_ID

1. 添加动作：`文本`。
2. 填写飞书开放平台中的 `App ID`。
3. 添加动作：`设定变量`。
4. 变量名填写：`FEISHU_APP_ID`。
5. 值选择上一步的“文本”。

### 4.5 FEISHU_APP_SECRET

1. 添加动作：`文本`。
2. 填写飞书开放平台中的 `App Secret`。
3. 添加动作：`设定变量`。
4. 变量名填写：`FEISHU_APP_SECRET`。
5. 值选择上一步的“文本”。

### 4.6 FEISHU_APP_TOKEN

1. 添加动作：`文本`。
2. 填写普通多维表格地址中 `/base/` 后、`?` 前的内容。
3. 添加动作：`设定变量`。
4. 变量名填写：`FEISHU_APP_TOKEN`。
5. 值选择上一步的“文本”。

### 4.7 FEISHU_TABLE_ID

1. 添加动作：`文本`。
2. 填写多维表格地址中 `table=` 后、下一个 `&` 前的内容，通常以 `tbl` 开头。
3. 添加动作：`设定变量`。
4. 变量名填写：`FEISHU_TABLE_ID`。
5. 值选择上一步的“文本”。

到这里应该已经存在七个变量：

```text
AI_BASE_URL
AI_MODEL
AI_API_KEY
FEISHU_APP_ID
FEISHU_APP_SECRET
FEISHU_APP_TOKEN
FEISHU_TABLE_ID
```

## 5. 获取一句语音文本

1. 在固定配置动作下面添加动作：`听写文本`。
2. 语言选择：`中文（普通话）`。
3. 停止听写选择：`暂停后`。
4. 在它下面添加动作：`设定变量`。
5. 变量名填写：`raw_text`。
6. 值选择“听写文本”的结果。

第一次测试时，可以临时加一个 `快速查看`，输入选择 `raw_text`。运行后说：

```text
今天晚上吃饭花了28
```

如果能看到同样的文字，说明听写部分正确。测试完成后删除这个临时 `快速查看`。

## 6. 获取当前日期和时间

有些 iOS 版本找不到名为“当前日期”的动作，但能找到“日期”。使用下面的方法：

1. 添加动作：`日期`。
2. 确认该动作的值是“当前日期”。
3. 添加动作：`格式化日期`。
4. 日期选择上一步的“日期”。
5. 格式选择 `ISO 8601`；如果没有，选择自定格式并填写 `yyyy-MM-dd'T'HH:mm:ssXXX`。
6. 添加动作：`设定变量`。
7. 变量名填写：`now`。
8. 值选择“格式化后的日期”。

## 7. 组装 AI 输入 ai_input

1. 添加动作：`文本`。
2. 粘贴下面内容：

```json
{
  "text": "raw_text",
  "now": "now",
  "timezone": "Asia/Shanghai",
  "categories": ["餐饮", "交通", "购物", "娱乐", "生活", "其他"]
}
```

3. 删除引号里的普通文字 `raw_text`，在原位置插入变量胶囊 `raw_text`，保留它两侧的双引号。
4. 删除引号里的普通文字 `now`，在原位置插入变量胶囊 `now`，保留它两侧的双引号。
5. 添加动作：`设定变量`。
6. 变量名填写：`ai_input`。
7. 值选择上一步的“文本”。

临时检查时，在下面添加 `快速查看`，输入选择 `ai_input`。正确结果类似：

```json
{
  "text": "今天晚上吃饭花了28",
  "now": "2026-08-08T20:30:00+08:00",
  "timezone": "Asia/Shanghai",
  "categories": ["餐饮", "交通", "购物", "娱乐", "生活", "其他"]
}
```

检查完成后删除这个临时动作。

## 8. 组装 DeepSeek 请求体 ai_body

1. 添加动作：`文本`。
2. 粘贴下面内容：

```json
{
  "model": "AI_MODEL",
  "messages": [
    {
      "role": "system",
      "content": "你是个人记账文本解析器。只输出一个 JSON 对象，不要 Markdown，不要代码块，不要解释。字段固定为 amount、category、note、occurred_at、raw_text、missing_fields。amount 必须是数字，金额不明确时为 null 并在 missing_fields 中加入 amount。category 只能是餐饮、交通、购物、娱乐、生活、其他，不得输出历史选项其它。occurred_at 必须是 YYYY-MM-DD。未说日期时按 Asia/Shanghai 使用当天。"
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

3. 删除普通文字 `AI_MODEL`，在原位置插入变量胶囊 `AI_MODEL`，保留双引号。
4. 删除普通文字 `ai_input`，在原位置插入变量胶囊 `ai_input`，保留双引号。
5. 添加动作：`设定变量`。
6. 变量名填写：`ai_body`。
7. 值选择上一步的“文本”。

不要对 `ai_body` 使用“从输入中获取 URL”。它是请求体，不是网址。

## 9. 请求 DeepSeek

1. 添加动作：`获取 URL 内容`。
2. URL 位置选择变量胶囊 `AI_BASE_URL`。
3. 展开动作详细设置。
4. 方法选择：`POST`。
5. 在“头部”中添加两行。

第一行：

```text
键：Authorization
文本：Bearer [AI_API_KEY变量胶囊]
```

`Bearer` 后面必须有一个空格，然后插入 `AI_API_KEY` 变量胶囊。

第二行：

```text
键：Content-Type
文本：application/json
```

6. 请求体类型选择：`文件`。
7. 文件选择变量胶囊 `ai_body`。
8. 在它下面添加动作：`设定变量`。
9. 变量名填写：`ai_raw_response`。
10. 值选择上一个“获取 URL 内容”动作产生的 `URL 的内容`。

如果 `快速查看` 总显示 `api.deepseek.com`，说明它查看的是 URL 动作的输入网址，而不是输出。必须先执行“获取 URL 内容”，再把它的输出保存成 `ai_raw_response`。

## 10. 从 AI 响应中逐层取出 content

这一段不能跳层。DeepSeek 的记账 JSON 位于：

```text
ai_raw_response
└─ choices
   └─ 第一项
      └─ message
         └─ content
```

### 10.1 把接口响应变成字典

1. 添加动作：`从输入中获取字典`。有些版本显示为“从……获取字典”。
2. 输入选择变量 `ai_raw_response`。
3. 添加动作：`设定变量`。
4. 变量名填写：`ai_response`。
5. 值选择上一步的“字典”。

注意：这里的 `ai_response` 必须等于整个字典，不能设为 `choices`，更不能设为“键”。

### 10.2 获取 choices

1. 添加动作：`获取字典值`。
2. 动作应显示成：`在 ai_response 中获取 choices 的值`。
3. `ai_response` 要选择变量胶囊。
4. 键的位置直接输入：`choices`。这里的 `choices` 是键名，不是已有变量。
5. 添加动作：`设定变量`。
6. 变量名填写：`choices`。
7. 值选择上一步的“字典值”。

### 10.3 获取 choices 第一项

1. 添加动作：`获取列表项目`。
2. 列表选择变量 `choices`。
3. 项目选择：`第一项`。
4. 添加动作：`设定变量`。
5. 变量名填写：`first_choice`。
6. 值选择上一步的“来自列表的项目”。

### 10.4 获取 message

1. 添加动作：`获取字典值`。
2. 字典选择变量 `first_choice`。
3. 键直接输入：`message`。
4. 添加动作：`设定变量`。
5. 变量名填写：`message_dict`。
6. 值选择上一步的“字典值”。

这里的 `message` 是 JSON 中的键名，不是要提前创建的变量。

### 10.5 获取 content

1. 添加动作：`获取字典值`。
2. 字典选择变量 `message_dict`。
3. 键直接输入：`content`。
4. 添加动作：`设定变量`。
5. 变量名填写：`content_text`。
6. 值选择上一步的“字典值”。

`content_text` 不会自己出现。只有完成这次“设定变量”后，后面的动作才能选择它。

### 10.6 把 content_text 转成 parsed 字典

1. 添加动作：`从输入中获取字典`。
2. 输入选择变量 `content_text`。
3. 添加动作：`设定变量`。
4. 变量名填写：`parsed`。
5. 值选择上一步的“字典”。

如果你误把“获取字典值”的键留成“字典值”，`parsed` 会为空。这里必须是“从 `content_text` 获取字典”，不是“在 `content_text` 中获取某个键”。

## 11. 从 parsed 中取出六个字段

每个字段都要用一组“获取字典值 + 设定变量”。不要让后一个“设定变量”引用到更早的旧“字典值”。

### 11.1 amount

1. `获取字典值`：在变量 `parsed` 中获取键 `amount` 的值。
2. `设定变量`：变量名 `amount`，值选择紧挨着上一步产生的“字典值”。

### 11.2 category

1. `获取字典值`：在 `parsed` 中获取键 `category` 的值。
2. `设定变量`：`category` = 紧挨着上一步的“字典值”。

### 11.3 note

1. `获取字典值`：在 `parsed` 中获取键 `note` 的值。
2. `设定变量`：`note` = 紧挨着上一步的“字典值”。

### 11.4 occurred_at

1. `获取字典值`：在 `parsed` 中获取键 `occurred_at` 的值。
2. `设定变量`：`occurred_at` = 紧挨着上一步的“字典值”。

### 11.5 raw_text

1. `获取字典值`：在 `parsed` 中获取键 `raw_text` 的值。
2. `设定变量`：变量名填写 `confirmed_raw_text`。
3. 值选择紧挨着上一步的“字典值”。

键名仍然是 `raw_text`，只有保存后的变量名叫 `confirmed_raw_text`。

### 11.6 missing_fields

1. `获取字典值`：在 `parsed` 中获取键 `missing_fields` 的值。
2. `设定变量`：`missing_fields` = 紧挨着上一步的“字典值”。

## 12. 临时检查 AI 解析字段

“显示提醒”只有标题输入框时，不要直接把多个变量塞进去。先添加一个 `文本` 动作：

```text
金额：[amount变量]
分类：[category变量]
备注：[note变量]
日期：[occurred_at变量]
```

每一行按回车换行，方括号位置都要插入变量胶囊。然后：

1. 添加动作：`显示提醒`。
2. 标题选择上一个“文本”的输出。
3. 运行测试。

正确结果应类似：

```text
金额：28
分类：餐饮
备注：今天晚上吃饭
日期：2026-08-08
```

如果只显示“金额：”而没有 `28`，说明插入的 `amount` 是空变量，回到第 10、11 节检查 `content_text -> parsed -> amount`。确认成功后删除这两个临时测试动作。

## 13. 逐项修改并保存 confirmed 变量

这部分是普通快捷指令版与 Siri 版的主要区别。普通版允许每次逐项修改。

### 13.1 金额

1. 添加动作：`询问输入`。
2. 提示填写：`金额`。
3. 默认答案插入变量 `amount`。
4. 输入类型选择：`数字`。
5. 添加动作：`设定变量`。
6. 变量名填写：`confirmed_amount`。
7. 值选择上一步的“提供的输入”。

### 13.2 分类

1. 添加动作：`询问输入`。
2. 提示填写：`分类`。
3. 默认答案插入变量 `category`。
4. 输入类型选择：`文本`。
5. 添加动作：`设定变量`。
6. 变量名填写：`confirmed_category`。
7. 值选择上一步的“提供的输入”。

输入值必须是飞书当前使用的选项之一：`餐饮`、`交通`、`购物`、`娱乐`、`生活`、`其他`。不要再输入历史选项 `其它`。

### 13.3 备注

1. 添加动作：`询问输入`。
2. 提示填写：`备注`。
3. 默认答案插入变量 `note`。
4. 输入类型选择：`文本`。
5. 添加动作：`设定变量`。
6. 变量名填写：`confirmed_note`。
7. 值选择上一步的“提供的输入”。

### 13.4 日期

1. 添加动作：`询问输入`。
2. 提示填写：`日期，格式 YYYY-MM-DD`。
3. 默认答案插入变量 `occurred_at`。
4. 输入类型选择：`文本`。
5. 添加动作：`设定变量`。
6. 变量名填写：`confirmed_date`。
7. 值选择上一步的“提供的输入”。

## 14. 添加确认菜单

1. 添加动作：`从菜单中选取`。
2. 提示填写：`确认写入？`。
3. 只添加两个菜单项：

```text
确认写入
取消
```

添加菜单后，编辑器会自动出现三个分隔卡片：

```text
确认写入
取消
结束菜单
```

它们是分支边界，不是让你再次添加的普通动作。

后面第 15 至第 18 节的所有飞书动作，都必须放在“确认写入”卡片下面、“取消”卡片上面。

取消动作必须放在“取消”卡片下面、“结束菜单”卡片上面。

## 15. 确认写入分支：把日期转换成毫秒

### 15.1 发生日期 occurred_at_ms

把下面动作放在“确认写入”分支中：

1. 添加动作：`从输入中获取日期`。
2. 输入选择变量 `confirmed_date`。
3. 添加动作：`获取日期间的时长`。部分版本显示为“获取日期之间的时间”。
4. 起始日期设置为 `1970年1月1日 00:00`。
5. 结束日期选择上一步得到的日期。
6. 单位选择：`秒`。
7. 添加动作：`计算`。
8. 第一个数字选择上一步的结果，不要输入“上一步结果”这几个字。
9. 运算选择乘法 `×`。
10. 第二个数字输入 `1000`。
11. 添加动作：`设定变量`。
12. 变量名填写：`occurred_at_ms`。
13. 值选择计算结果。

第一次可以临时添加 `显示提醒`，标题选择 `occurred_at_ms`，确认它是 13 位数字。检查后删除临时提醒。

## 16. 确认写入分支：获取飞书 tenant_access_token

### 16.1 组装 token 请求体

1. 添加动作：`文本`。
2. 粘贴：

```json
{
  "app_id": "FEISHU_APP_ID",
  "app_secret": "FEISHU_APP_SECRET"
}
```

3. 把普通文字 `FEISHU_APP_ID` 替换为变量胶囊 `FEISHU_APP_ID`，保留双引号。
4. 把普通文字 `FEISHU_APP_SECRET` 替换为变量胶囊 `FEISHU_APP_SECRET`，保留双引号。
5. 添加动作：`设定变量`。
6. 变量名填写：`feishu_token_body`。
7. 值选择上一步的“文本”。

### 16.2 添加 token URL

1. 添加动作：`URL`。
2. 内容填写：

```text
https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal
```

3. 添加动作：`设定变量`。
4. 变量名填写：`feishu_token_url`。
5. 值选择上一步的 URL。

这里必须先用 `URL` 动作保存真正的网址。不要把包含多行 JSON 的 `feishu_token_body` 放进 URL，否则会报“无法将多信息文本转换为 URL”。

### 16.3 请求 token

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
7. 添加动作：`从输入中获取字典`，输入选择刚才的 `URL 的内容`。
8. 添加动作：`获取字典值`，键填写 `tenant_access_token`。
9. 添加动作：`设定变量`。
10. 变量名填写：`tenant_access_token`。
11. 值选择紧挨着上一步的“字典值”。

不要把 token 放进 `快速查看`，也不要截图。

## 17. 确认写入分支：组装飞书记录

1. 添加动作：`文本`。
2. 粘贴下面内容：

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

3. 按下面规则逐个替换普通文字：

| JSON 位置 | 插入的变量 | 是否保留双引号 |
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

金额和发生日期时间戳是数字，所以变量外不能有双引号；分类、备注和原始文本是字符串，所以需要保留双引号。

在调用新增接口前，不得直接继续第 18 节。必须按 `docs/idempotency.md` 先保存 pending 文件并查询 `client_record_id`；只有查询成功且结果为 0 条时才能新增。

## 18. 确认写入分支：调用飞书新增记录接口

### 18.1 组装接口 URL

1. 添加动作：`文本`。
2. 输入：

```text
https://open.feishu.cn/open-apis/bitable/v1/apps/FEISHU_APP_TOKEN/tables/FEISHU_TABLE_ID/records
```

3. 把 `FEISHU_APP_TOKEN` 替换成变量胶囊 `FEISHU_APP_TOKEN`。
4. 把 `FEISHU_TABLE_ID` 替换成变量胶囊 `FEISHU_TABLE_ID`。
5. 添加动作：`设定变量`。
6. 变量名填写：`feishu_record_url`。
7. 值选择上一步的“文本”。

### 18.2 发起写入请求

1. 添加动作：`获取 URL 内容`。
2. URL 选择变量 `feishu_record_url`。
3. 方法选择：`POST`。
4. 添加两个头部。

第一行：

```text
键：Authorization
文本：Bearer [tenant_access_token变量胶囊]
```

第二行：

```text
键：Content-Type
文本：application/json; charset=utf-8
```

5. 请求体选择：`文件`。
6. 文件选择变量 `feishu_record_body`。
7. 添加动作：`从输入中获取字典`，输入选择 `URL 的内容`。
8. 添加动作：`设定变量`。
9. 变量名填写：`feishu_record_response`。
10. 值选择上一步的“字典”。
11. 添加动作：`获取字典值`。
12. 字典选择 `feishu_record_response`，键填写 `code`。
13. 添加动作：`设定变量`。
14. 变量名填写：`feishu_code`。
15. 值选择紧挨着上一步的“字典值”。

### 18.3 判断是否成功

1. 在 `feishu_code` 下面、仍然位于“确认写入”分支内，添加动作：`如果`。
2. 条件设置：变量 `feishu_code` 等于数字 `0`。
3. 在“如果”分支中添加动作：`文本`。
4. 文本内容：`已记账：[confirmed_category变量] [confirmed_amount变量] 元`。
5. 在它下面添加动作：`显示提醒`，标题选择上一步文本。
6. 在“否则”分支中添加动作：`文本`。
7. 文本内容：`写入失败，飞书错误码：[feishu_code变量]`。
8. 在它下面添加动作：`显示提醒`，标题选择上一步文本。
9. 保留“结束如果”。

只有 `code = 0` 才表示飞书写入成功。

## 19. 取消分支

找到确认菜单自动生成的“取消”分支卡片。在“取消”下面、“结束菜单”上面添加：

1. 动作：`显示提醒`。
2. 标题填写：`已取消，没有写入飞书`。
3. 关闭“显示取消按钮”，只保留“好”。
4. 添加动作：`停止执行此快捷指令`。

正确结构是：

```text
确认写入
  日期转换
  获取飞书 token
  写入飞书
  判断 code

取消
  显示提醒：已取消，没有写入飞书
  停止执行此快捷指令

结束菜单
```

不要把“显示提醒”和“停止执行”添加成菜单项。菜单项始终只有“确认写入”和“取消”。

## 20. 完整测试顺序

不要第一次就只测最终结果。按下面顺序逐段测试：

1. 只保留听写后的临时 `快速查看`，确认 `raw_text` 正确。
2. 查看 `ai_input`，确认 JSON 中有语音和当前时间。
3. 查看 `ai_raw_response`，确认接口有返回。
4. 查看 `content_text`，确认看到纯记账 JSON。
5. 查看字段汇总文本，确认金额、分类、备注和日期都有值。
6. 在确认菜单选择“取消”，确认飞书没有新增记录。
7. 再运行一次并选择“确认写入”，确认飞书新增一行。
8. 测试 `交电费80`，应写成生活分类。
9. 测试 `昨天打车35`，应写成交通、昨天日期。
10. 测试 `买东西一百多`，金额不明确时必须手动修改，不能直接写入。
11. 保留一份已经成功写入的 pending 文件后重新运行，必须识别为已存在并且不能新增第二条。
12. 模拟查询失败，确认新增记录动作不会执行。

## 21. 常见错误对照

### 快速查看只显示 api.deepseek.com

查看的是 URL 输入，不是接口输出。把 `快速查看` 放在“获取 URL 内容”之后，并选择 `ai_raw_response`。

### 快速查看显示“无项目”

上游变量是空的。按顺序分别查看：`ai_raw_response`、`choices`、`first_choice`、`message_dict`、`content_text`、`parsed`，第一个为空的位置就是断点。

### ai_response 被设成“键”

删除错误的“设定变量”动作，重新选择“从 ai_raw_response 获取字典”的输出。`ai_response` 应该是整个字典。

### parsed 中取不到 amount

检查顺序必须是：

```text
message_dict --键 content--> content_text
content_text --从输入中获取字典--> parsed
parsed --键 amount--> amount
```

### 弹窗只显示“金额：”

文本里的 `amount` 胶囊没有值。不要反复改弹窗，先修复 `content_text -> parsed -> amount`。

### 无法将多信息文本转换为 URL

把 JSON 请求体误放进了 URL。URL 使用单独的 `URL` 或“文本”动作；请求体在“获取 URL 内容”的“文件”位置选择对应 body 变量。

### 写入飞书失败

依次检查：

1. `feishu_code` 是否为 `0`。
2. 飞书字段名是否完全一致。
3. `金额`、`日期` 是否为数字且没有双引号。
4. `Authorization` 是否是 `Bearer`、一个空格、token 变量。
5. 飞书应用是否有表格编辑权限。
6. `FEISHU_APP_TOKEN` 和 `FEISHU_TABLE_ID` 是否来自 `/base/` 地址。

## 22. 绑定操作按钮

如果 iPhone 有操作按钮：

1. 打开「设置」。
2. 进入「操作按钮」。
3. 滑动到「快捷指令」。
4. 点“选取快捷指令”。
5. 选择 `记账`。

如果没有操作按钮，可以在「设置 -> 辅助功能 -> 触控 -> 轻点背面」中，把轻点两下或三下绑定到 `记账`。
