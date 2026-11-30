# 课间纸条 · 选课避雷墙

> 一张纸条，一句真话。选课之前，先听听上过的人怎么说。

一个匿名的课程经验留言墙：同学只用「课程名 + 一句话 + 标签（水 / 硬 / 有用）」留下经验，其他人用「真的 / 过时了」互相验证。不收集姓名、学号、手机号。

这是《人工智能与未来》期末项目，按 **1–2 人组：界面层 + 数据层** 完成，并附带一个简单的管理后台，用来隐藏乱写的纸条。

## 当前交付状态（重要）

- **正式共享地址（发给同学）**：<https://kejian-zhitiao.pages.dev/>
  - Cloudflare Pages 前端 + Pages 同源代理 + Cloudflare Worker + D1
  - 任何人打开都能看到同一份纸条和票数；投稿 / 投票写入服务端数据库，不是本地存储
  - 管理后台：`https://kejian-zhitiao.pages.dev/admin`，只有持有密码的人能进
- **界面预览（备用，数据仅本浏览器）**：<https://kejian-zhitiao-preview.beacon.host>
  - 只用于界面走查；投稿 / 投票写入 `localStorage`，不要作为共享版发出去
- **Worker 直连地址（当前网络打不开，不要发）**：<https://kejian-zhitiao.butter-ragamuffin.workers.dev>
  - `workers.dev` 被当前网络 DNS 污染；Pages 在服务端代理它，所以正式地址不受影响
- **项目说明**：`/about`（含 AI 使用说明、开发记录、可测试清单）

## 功能

- **纸条墙**：课程名、一句评价、水 / 硬 / 有用标签；不显示作者
- **远景 / 大院**：顶部体系切换 + 投稿必选体系；旧纸条默认归入远景，另外提供 6 张大院样张
- **匿名投稿**：抽屉式表单，体系 + 课程名 + 一句话 + 标签，实时字数限制
- **双按钮验证**：每张纸条下都有「真的」「过时了」及票数；一个匿名浏览器对同一张纸条只能投一次
- **纸条留言**：每张纸条下可以匿名问一句（如“这门课点名吗”），不需要再开新纸条；留言同样可被管理员隐藏
- **社区约定**：页面顶部固定标语 + 投稿/留言表单提示：不写老师全名，禁止人身攻击、侮辱、造谣和未经证实的指控
- **搜索 / 筛选 / 排序**：按课程或内容搜索；按体系、标签筛选；最新 / 最多人验证 / 争议最大
- **非空首屏**：迁移自带 24 张样张（18 远景 + 6 大院）和 5 条样张留言；线上如果已有真实纸条，可只清空新增的 6 张大院样张，不影响已有内容
- **管理后台**：密码登录、搜索、隐藏 / 恢复纸条、查看 / 隐藏留言、样张清理、状态统计
- **隐私边界**：不收集姓名、学号、手机号；只保存随机匿名标识的 HMAC，用于防重复投稿 / 投票
- **响应式**：桌面 3 列、平板 2 列、手机 1 列；抽屉、后台表格均适配手机

## 技术栈

| 层 | 实现 |
| --- | --- |
| 界面层 | React 19 + TypeScript + Vite + 手写 CSS |
| 数据层 | Cloudflare Workers + Hono + Cloudflare D1（SQLite） |
| 管理 | 密码 + HMAC 签名 HttpOnly Cookie 会话 |
| 测试 | Node 接口冒烟测试 + Edge CDP 浏览器交互测试 + 截图检查 |

选择 Cloudflare Workers + D1 的原因：一个免费项目同时托管页面、API 和数据库，不需要单独买服务器；免费计划没有 24 小时过期限制，适合放两个月。

## 本地运行

要求 Node.js 20+（本项目在 Node 24 下开发）和 pnpm。

```bash
pnpm install

# 本地数据库：建表 + 写入 24 张样张和 5 条样张留言
pnpm db:local

# 启动 Worker + API（端口 8787）
pnpm dev:worker
```

另开一个终端：

```bash
# Vite 前端开发服务器（端口 5173，/api 代理到 8787）
pnpm dev
```

打开 `http://localhost:5173`。如果只想跑一个进程预览生产构建：

```bash
pnpm build
pnpm preview   # 实际是 wrangler dev --local --port 8787
```

先把 `.dev.vars.example` 复制为 `.dev.vars`，本地可以填 `ADMIN_PASSWORD=kejian-admin-2026`，`SESSION_SECRET` 填任意一串足够长的随机值。**部署前必须换成生产密钥。**

### 环境变量

复制 `.dev.vars.example` 为 `.dev.vars`：

```ini
SESSION_SECRET=换成一串足够长的随机值
ADMIN_PASSWORD=换成一个只有你知道的管理密码
```

- `SESSION_SECRET`：给匿名浏览器标识和管理会话签名，必须稳定，不能每次启动随机生成
- `ADMIN_PASSWORD`：管理后台密码，只保存在服务端环境变量里

`.dev.vars` 已被 `.gitignore` 忽略，不会被打包进 `dist` 或上传为静态资源。

## 部署到 Cloudflare（正式公网地址）

前置：一个免费的 Cloudflare 账号。

```bash
# 1. 登录（会打开浏览器）
npx wrangler login

# 2. 创建 D1 数据库，记下输出的 database_id
npx wrangler d1 create kejian-zhitiao
```

把输出的 `database_id` 填进 `wrangler.jsonc` 的 `d1_databases[0].database_id`（替换当前的零 UUID）。

```bash
# 3. 在远程数据库执行迁移（建表 + 体系字段 + 留言表 + 样张）
npx wrangler d1 migrations apply DB --remote

# 4. 设置两个生产密钥（按提示输入，不要写进代码）
npx wrangler secret put SESSION_SECRET
npx wrangler secret put ADMIN_PASSWORD

# 5. 构建前端并部署 Worker
pnpm build
npx wrangler deploy
```

部署完成后，Wrangler 会输出形如 `https://kejian-zhitiao.<你的子域>.workers.dev` 的地址。这个地址由 Cloudflare 托管，免费计划不会因为没人访问而过期；满足“公共网址存活两个月以上”的要求。

可选：在 Cloudflare Dashboard 给 Worker 绑定自己的域名。自定义域名需要该域名的 DNS 在 Cloudflare 托管。

### 说明：临时预览部署

如果暂时没有 Cloudflare 账号，`npx wrangler deploy --temporary` 可能生成一个临时预览地址；临时账号和地址有有效期，**不能作为两个月的正式地址**。正式提交请用上面的登录部署流程。

## 测试

```bash
# 确保本地 dev:worker 已启动
node scripts/smoke.mjs
```

覆盖 37 项：健康检查、统计、两个体系、列表、投稿、重复投稿、非法标签、未选择体系、投票、重复投票、搜索、留言、重复留言、管理员登录、隐藏 / 恢复纸条、隐藏 / 恢复留言、未登录越权、主页 HTML。

浏览器交互测试（需要 Edge 和 Python `websocket-client`）：

```bash
python scripts/ui_test.py
```

覆盖 22 项：首页渲染、无横向滚动、投稿抽屉、体系 / 标签切换、提交、投票、展开留言、提交留言、管理员登录、后台展开留言、后台隐藏、回到首页。测试会生成测试纸条；交付前可用后台隐藏，或重置本地数据库：

```bash
# 停止 dev:worker 后
rm -rf .wrangler/state/v3/d1
pnpm db:local
```

## 数据与规则

- `notes`：纸条正文、课程、标签、**学院体系（`college`: yuanjing / dayuan）**、状态（visible / hidden）、样张标记、演示票数
- `votes`：`(note_id, voter_id)` 联合主键，从数据库层保证一张纸条一人一票
- `comments`：留言正文、所属纸条、状态、样张标记、`creator_hash`；同一浏览器对同一张纸条的同一条内容只能留一次
- 匿名标识：HttpOnly Cookie 中的随机 UUID + HMAC 签名；数据库只存 `creator_hash`，不存原始 Cookie
- 管理操作只改 `status`，不修改原文；纸条和留言的隐藏都可恢复
- 样张数据带 `is_seed = 1`，卡片上显示「样张」，后台可一键删除纸条及其样张留言

## 已知边界

- “一人一票”按浏览器去重，清除浏览器数据后会获得新标识；匿名产品无法同时做到强实名校验和不收集身份信息
- 管理登录限流是单 Worker 实例内的内存计数，不是分布式风控；对班级规模足够
- 样张中的票数是演示用初始值，不是真实用户投票；清空样张后统计会同步减少

## 目录

```
worker/index.ts           API、鉴权、静态资源
migrations/               建表 + 样张
src/App.tsx               纸条墙
src/Admin.tsx             管理后台
src/About.tsx             项目说明 / AI 使用说明 / 开发记录
src/components/           卡片、投稿抽屉、头部、图标
src/styles.css            全站样式
scripts/smoke.mjs         接口冒烟测试
scripts/ui_test.py        Edge CDP 交互测试
docs/                     提交用说明文档
```
