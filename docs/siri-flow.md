# Siri「语音记账」完整新手操作手册

这份文档用于把已经跑通的普通快捷指令 `记账` 改成适合 Siri 的版本。

> Siri 版必须继承 `docs/idempotency.md` 的完整防重流程。复制快捷指令时必须保留 pending 恢复、`client_record_id` 查询和成功后清理动作。

目标交互：

```text
你：嘿 Siri，语音记账
Siri 开始听写
你：今天晚上吃饭花了28
Siri：金额28元，餐饮，今天晚上吃饭，日期2026-08-08。确认写入还是取消？
你：确认写入
Siri：已记账，餐饮28元
```

Siri 不再固定逐项询问金额、分类、备注和日期。只有 AI 判断某个必填字段不明确时，才会针对那个字段追问。

## 1. 为什么 Siri 会逐项提问

普通版快捷指令中有四个 `询问输入` 动作：

```text
询问输入：金额
询问输入：分类
询问输入：备注
询问输入：日期
```

在快捷指令 App 中，它们表现为四个输入界面；从 Siri 运行时，Siri 会把四个提示逐个读出来并等你回答。

解决方法不是修改飞书请求，而是制作一个 Siri 专用副本：AI 解析后直接把结果赋给 `confirmed_*` 变量，只保留一次最终确认。

飞书仍然按照下面字段分别写入，不会把整句话塞进一个单元格：

| 飞书字段 | Siri 版使用的变量 |
| --- | --- |
| 金额 | `confirmed_amount` |
| 分类 | `confirmed_category` |
| 备注 | `confirmed_note` |
| 日期 | `occurred_at_ms` |
| 原始语音文本 | `confirmed_raw_text` |
| 状态 | 固定为 `已确认` |
| client_record_id | `client_record_id`，由快捷指令生成并跨重试保留 |

## 2. 先复制已经跑通的快捷指令

不要直接修改原来的 `记账`，否则一旦改错，普通版也不能用了。

1. 打开「快捷指令」App。
2. 找到已经能成功写入飞书的 `记账`。
3. 长按它。
4. 选择“复制”或“制作副本”。不同 iOS 版本名称可能不同。
5. 打开副本。
6. 点顶部名称。
7. 改名为：`语音记账`。

现在应同时保留：

```text
记账       普通版，可逐项编辑
语音记账   Siri 版，一句话解析
```

## 3. Siri 版中保持不动的部分

从副本顶部开始，下面这些动作全部保留，不要删除：

1. 七组固定配置变量。
2. `听写文本 -> raw_text`。
3. `日期 -> 格式化日期 -> now`。
4. 组装 `ai_input`。
5. 组装 `ai_body`。
6. `获取 URL 内容` 请求 DeepSeek。
7. `ai_raw_response -> ai_response -> choices -> first_choice -> message_dict -> content_text -> parsed`。
8. 从 `parsed` 中获取六个字段的动作。
9. 确认菜单里的飞书 token、日期转换、写入飞书和 `feishu_code` 判断动作。

如果这些部分还没跑通，先按 [普通快捷指令手册](./shortcut-flow.md) 完整搭建并测试，不要先改 Siri 版。

## 4. 找到需要修改的位置

向下滚动，找到从 `parsed` 取完字段之后的这四组动作：

```text
询问输入：金额
设定变量 confirmed_amount = 提供的输入

询问输入：分类
设定变量 confirmed_category = 提供的输入

询问输入：备注
设定变量 confirmed_note = 提供的输入

询问输入：日期
设定变量 confirmed_date = 提供的输入
```

它们位于：

```text
从 parsed 获取 missing_fields
设定变量 missing_fields

【这里是要修改的位置】

从菜单中选取：确认写入？
```

## 5. 删除八个旧动作

每个 `询问输入` 和它下面对应的 `设定变量` 都要删除，所以一共删除八张动作卡片：

1. 删除 `询问输入：金额`。
2. 删除紧跟它的 `设定变量 confirmed_amount = 提供的输入`。
3. 删除 `询问输入：分类`。
4. 删除紧跟它的 `设定变量 confirmed_category = 提供的输入`。
5. 删除 `询问输入：备注`。
6. 删除紧跟它的 `设定变量 confirmed_note = 提供的输入`。
7. 删除 `询问输入：日期`。
8. 删除紧跟它的 `设定变量 confirmed_date = 提供的输入`。

不要删除这些动作：

```text
在 parsed 中获取 amount 的值
在 parsed 中获取 category 的值
在 parsed 中获取 note 的值
在 parsed 中获取 occurred_at 的值
在 parsed 中获取 raw_text 的值
在 parsed 中获取 missing_fields 的值
```

这些是 AI 结果的来源，删掉后 Siri 版会得到空值。

## 6. 在原位置添加直接赋值动作

使用的动作名称是：`设定变量`。

不是“文本”，不是“询问输入”，也不是“获取变量”。

### 6.1 confirmed_amount

1. 在原来金额询问的位置添加动作：`设定变量`。
2. 左边变量名填写：`confirmed_amount`。
3. 右边点输入位置。
4. 选择变量 `amount`。
5. 最终动作应显示：

```text
将变量 confirmed_amount 设为 amount
```

右边的 `amount` 必须是变量胶囊，不能是手打文字。

### 6.2 confirmed_category

1. 在下面再添加动作：`设定变量`。
2. 变量名填写：`confirmed_category`。
3. 值选择变量胶囊 `category`。

最终显示：

```text
将变量 confirmed_category 设为 category
```

### 6.3 confirmed_note

1. 添加动作：`设定变量`。
2. 变量名填写：`confirmed_note`。
3. 值选择变量胶囊 `note`。

最终显示：

```text
将变量 confirmed_note 设为 note
```

### 6.4 confirmed_date

1. 添加动作：`设定变量`。
2. 变量名填写：`confirmed_date`。
3. 值选择变量胶囊 `occurred_at`。

最终显示：

```text
将变量 confirmed_date 设为 occurred_at
```

### 6.5 confirmed_raw_text

如果普通版在“从 parsed 获取 raw_text”后已经把结果保存成 `confirmed_raw_text`，这一条不要重复添加。

如果普通版只保存成了 `raw_text`，则添加：

```text
设定变量 confirmed_raw_text = raw_text
```

完成后，这一段应该是：

```text
从 parsed 取出字段
↓
设定变量 confirmed_amount = amount
设定变量 confirmed_category = category
设定变量 confirmed_note = note
设定变量 confirmed_date = occurred_at
confirmed_raw_text 已存在
↓
缺失字段检查
↓
确认菜单
```

## 7. 添加“只在信息缺失时追问”

直接赋值解决了 Siri 每次固定询问四次的问题，但不能让模糊金额自动写入。例如“买东西一百多”不能直接当成 100 元。

把下面检查放在五个直接赋值动作之后、确认菜单之前。

### 7.1 金额为空时才询问

1. 添加动作：`如果`。
2. 条件左边选择变量 `confirmed_amount`。
3. 条件选择“没有任何值”或“没有值”。
4. 在“如果”分支内添加动作：`询问输入`。
5. 提示填写：`金额不明确，请说出准确金额`。
6. 输入类型选择：`数字`。
7. 在它下面添加动作：`设定变量`。
8. 变量名填写：`confirmed_amount`。
9. 值选择刚才的“提供的输入”。
10. “否则”分支不放动作。
11. 保留“结束如果”。

正常金额不会触发这个问题，只有 `amount` 为空时 Siri 才追问。

### 7.2 分类不确定时才询问

AI 会把无法判断的分类暂时设为 `其他`，并可能在 `missing_fields` 中加入 `category`。

1. 添加动作：`如果`。
2. 左边选择变量 `missing_fields`。
3. 条件选择“包含”。
4. 右边输入普通文字：`category`。
5. 在“如果”分支中添加动作：`询问输入`。
6. 提示填写：`分类不明确，请说餐饮、交通、购物、娱乐、生活或其他`。
7. 默认答案选择变量 `confirmed_category`。
8. 添加动作：`设定变量`。
9. `confirmed_category` = 刚才的“提供的输入”。
10. “否则”分支不放动作。
11. 保留“结束如果”。

如果你的 iOS“如果”动作无法对列表使用“包含”，先跳过分类追问。AI 会使用 `其他`，最终确认时仍可以取消。

### 7.3 日期不确定时才询问

1. 添加动作：`如果`。
2. 左边选择变量 `missing_fields`。
3. 条件选择“包含”。
4. 右边输入普通文字：`occurred_at`。
5. 在“如果”分支添加动作：`询问输入`。
6. 提示填写：`日期不明确，请按 YYYY-MM-DD 回答`。
7. 默认答案选择变量 `confirmed_date`。
8. 添加动作：`设定变量`。
9. `confirmed_date` = 刚才的“提供的输入”。
10. 保留“结束如果”。

备注不是必填追问项。AI 生成简短备注后直接使用，不需要 Siri 再问一遍。

## 8. 把最终确认改成 Siri 友好的内容

保留原来的“确认写入 / 取消”菜单，但把提示改成完整账单摘要。这样 Siri 只问一次确认。

### 8.1 先组装确认文本

在“从菜单中选取”上面添加动作：`文本`。

内容填写：

```text
金额：[confirmed_amount变量] 元
分类：[confirmed_category变量]
备注：[confirmed_note变量]
日期：[confirmed_date变量]
是否确认写入？
```

方括号里的内容都要插入变量胶囊，每一项之间按回车换行。

添加动作：`设定变量`。

```text
confirmation_text = 上一步文本
```

### 8.2 修改确认菜单提示

1. 找到原来的 `从菜单中选取`。
2. 点它的提示文字“确认写入？”。
3. 删除原提示。
4. 插入变量胶囊 `confirmation_text`。
5. 菜单项仍然只保留：

```text
确认写入
取消
```

不要把“显示提醒”或“停止执行”添加为菜单项。

## 9. 确认写入分支保持什么内容

“确认写入”分支中继续使用普通版已经跑通的全部动作，不需要为 Siri 修改飞书字段：

```text
确认写入
  confirmed_date 转 occurred_at_ms
  组装 feishu_token_body
  请求 tenant_access_token
  组装 feishu_record_body
  组装 feishu_record_url
  请求飞书新增记录
  获取 feishu_code
  如果 feishu_code = 0
    成功反馈
  否则
    失败反馈
```

`feishu_record_body` 仍然必须使用这些变量：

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

因此 Siri 版依然会分别填写金额、分类、备注和日期。

## 10. 添加 Siri 语音反馈

普通版用 `显示提醒` 就够了，但 Siri 版建议同时添加 `朗读文本`，这样手机锁屏时也能听到结果。

### 10.1 成功反馈

在 `feishu_code = 0` 的分支中：

1. 添加动作：`文本`。
2. 内容填写：

```text
已记账，[confirmed_category变量]，[confirmed_amount变量] 元
```

3. 添加动作：`朗读文本`。
4. 输入选择上一步的文本。

如果找不到 `朗读文本`，可以搜索“朗读”或“说出文本”。保留原来的 `显示提醒` 也可以，只是锁屏时不一定会读出声音。

### 10.2 失败反馈

在 `feishu_code` 不等于 `0` 的“否则”分支中：

1. 添加动作：`文本`。
2. 内容填写：

```text
记账失败，飞书错误码 [feishu_code变量]
```

3. 添加动作：`朗读文本`。
4. 输入选择上一步文本。

## 11. 取消分支

在“取消”分支下面、“结束菜单”上面保留：

1. `显示提醒`：`已取消，没有写入飞书`。
2. 可选添加 `朗读文本`：`已取消，没有写入`。
3. `停止执行此快捷指令`。

正确结构：

```text
确认写入
  写入飞书
  成功或失败反馈

取消
  显示提醒：已取消，没有写入飞书
  朗读文本：已取消，没有写入
  停止执行此快捷指令

结束菜单
```

## 12. Siri 版最终完整顺序

修改完成后，从上到下核对：

```text
文本 + 设定变量 AI_BASE_URL
文本 + 设定变量 AI_MODEL
文本 + 设定变量 AI_API_KEY
文本 + 设定变量 FEISHU_APP_ID
文本 + 设定变量 FEISHU_APP_SECRET
文本 + 设定变量 FEISHU_APP_TOKEN
文本 + 设定变量 FEISHU_TABLE_ID

听写文本
设定变量 raw_text

日期
格式化日期
设定变量 now

文本 ai_input
设定变量 ai_input

文本 ai_body
设定变量 ai_body

获取 AI URL 内容
设定变量 ai_raw_response
从 ai_raw_response 获取字典
设定变量 ai_response
从 ai_response 获取 choices
设定变量 choices
从 choices 获取列表第一项
设定变量 first_choice
从 first_choice 获取 message
设定变量 message_dict
从 message_dict 获取 content
设定变量 content_text
从 content_text 获取字典
设定变量 parsed

从 parsed 获取 amount -> amount
从 parsed 获取 category -> category
从 parsed 获取 note -> note
从 parsed 获取 occurred_at -> occurred_at
从 parsed 获取 raw_text -> confirmed_raw_text
从 parsed 获取 missing_fields -> missing_fields

设定变量 confirmed_amount = amount
设定变量 confirmed_category = category
设定变量 confirmed_note = note
设定变量 confirmed_date = occurred_at

如果 confirmed_amount 没有值 -> 只追问金额
如果 missing_fields 包含 category -> 只追问分类
如果 missing_fields 包含 occurred_at -> 只追问日期

文本 confirmation_text
菜单：确认写入 / 取消

确认写入
  日期转毫秒
  生成或恢复 client_record_id
  保存 pending-record.json
  获取飞书 token
  组装飞书记录
  查询 client_record_id
  仅在不存在时写入飞书
  检查 code
  确认已存在后清理 pending 文件
  朗读成功或失败

取消
  提示已取消
  停止执行

结束菜单
```

## 13. 第一次运行前的设置

1. 先在快捷指令 App 中手动运行一次 `语音记账`。
2. iPhone 询问麦克风、语音识别、网络或访问网页权限时，选择允许。
3. 确认手动运行能写入飞书。
4. 再测试 Siri。

第一次直接从 Siri 运行时，系统权限弹窗可能打断语音流程，所以应先手动授权一次。

## 14. 正确的 Siri 使用方式

推荐分两句话说：

```text
第一句：嘿 Siri，语音记账
等待快捷指令开始听写
第二句：今天晚上吃饭花了28
```

不要依赖这一句：

```text
嘿 Siri，语音记账今天晚上吃饭花了28
```

普通快捷指令不会稳定地把 Siri 唤醒词后面的剩余内容自动传给“听写文本”动作。分两句最稳定。

## 15. Siri 测试清单

### 测试一：普通支出

说：

```text
今天晚上吃饭花了28
```

预期：Siri 不再逐项询问金额、分类、备注和日期，只读一次确认摘要。

### 测试二：相对日期

说：

```text
昨天打车35
```

预期：金额 35、分类交通、日期为昨天。

### 测试三：生活支出

说：

```text
交电费80
```

预期：金额 80、分类生活。

### 测试四：金额不明确

说：

```text
买东西一百多
```

预期：Siri 只追问准确金额，不应直接写入。

### 测试五：取消

在最终确认时说“取消”。

预期：Siri 提示已取消，飞书不新增记录。

## 16. Siri 仍然逐项询问时怎么检查

如果 Siri 仍然一个个问金额、分类、备注和日期，说明 Siri 副本中还残留 `询问输入` 动作。

1. 打开 `语音记账`，不要打开原来的 `记账`。
2. 在编辑器底部搜索不是查找现有动作，必须手动向下滚动检查。
3. 找到所有 `询问输入`。
4. 正常情况下，只允许在“如果金额为空”“如果分类不明确”“如果日期不明确”分支中存在询问。
5. 位于主流程、每次都会执行的四个旧询问必须删除。
6. 确认 Siri 调用的快捷指令名称是 `语音记账`，不是旧的 `记账`。

## 17. 常见问题

### Siri 没有开始听写

确认副本中仍然存在 `听写文本`，并在 iPhone 设置中允许快捷指令使用麦克风和语音识别。

### Siri 解析后变量为空

这不是直接赋值动作的问题。按普通版文档检查：

```text
ai_raw_response -> choices -> first_choice -> message_dict -> content_text -> parsed
```

### Siri 确认后没有反应

检查飞书写入动作是否确实位于“确认写入”分支下面、“取消”分支上面。分支外或取消分支内的位置都不对。

### Siri 说成功但飞书没有记录

成功反馈必须放在 `如果 feishu_code = 0` 里面。不能在调用飞书后无条件朗读“成功”。

### Siri 仍调用旧版

把 Siri 版改成更容易区分的名字，例如 `语音记一笔`，然后说“嘿 Siri，语音记一笔”。
