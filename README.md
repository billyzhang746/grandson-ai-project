# 小豆子星光工作室 V1.1.1

后台支持编辑标题和正文。已通过的作品保存即更新，待审作品仍需审核。确认删除后作品标记为 deleted，从书架和后台隐藏。如需恢复，由数据库管理员按作品 ID 将状态改回 pending 后重新审核。

## AI 编剧乐乐

输入 1 到 160 个字符的虚构创意，由爷爷输入管理口令，点击「让乐乐写故事」。创意会发送到 Cloudflare Workers AI，请勿填写个人信息。自动过滤只能识别部分敏感内容。

生成的标题与正文可编辑，刷新页面会丢失未保存的草稿。点击「保存并提交审核」后写入 D1，爷爷阅读全文并通过后才会公开。模型不可用时仍可手写。

## Cloudflare 部署

wrangler.json 指向现有正式库，使用 DB 和 AI 绑定。新环境须换成自己的 D1 数据库并执行迁移，用 wrangler secret put ADMIN_PASSWORD 配置管理口令。不要将口令写进源码。运行 npm test 验证后使用 wrangler deploy --keep-vars 发布。AI 调用消耗 Cloudflare 账户额度。

## 原有功能
- 三篇小闪版示例故事完整内置：月球上的小兔子、海底的蓝色歌声、给小恐龙的星星。
- 故事书架、全文阅读、收藏、分场景与插画提示词展示。
- 新作品写入数据库并进入待审核状态；管理员可审核、退回、评分。
- 手机适配；首页使用原创星空占位插画。

## 技术结构
- Cloudflare Worker 页面和 API。
- Cloudflare D1 持久化数据库（SQLite 兼容）。
- D1 schema migration：drizzle/0001_stories.sql。
- Sites 私有预览配置：.openai/hosting.json。

## 构建
node scripts/build.mjs
node scripts/validate-artifact.mjs
