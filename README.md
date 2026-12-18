# 小豆子星光工作室 V1

为小豆子打造的家庭 AI 创作工作室展示站。小豆子提出创意，乐乐、阳阳、糖豆协作，爷爷审核后入库。

## V1 功能
- 三篇小闪版示例故事完整内置：月球上的小兔子、海底的蓝色歌声、给小恐龙的星星。
- 故事书架、全文阅读、收藏、分场景与插画提示词展示。
- 新作品写入数据库并进入待审核状态；管理员可审核、退回、评分。
- 手机适配；首页使用原创星空占位插画，无外部模型 API 调用。

## 技术结构
- Cloudflare Worker 页面和 API。
- Cloudflare D1 持久化数据库（SQLite 兼容）。
- D1 schema migration：drizzle/0001_stories.sql。
- Sites 私有预览配置：.openai/hosting.json；后台口令只放在 Sites Secret 环境变量 ADMIN_PASSWORD。

## 构建
node scripts/build.mjs
node scripts/validate-artifact.mjs

