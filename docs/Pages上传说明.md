# 课间纸条 · Cloudflare Pages 上传说明

这个文件夹可以直接上传到 Cloudflare Pages，得到一个国内可访问的免费地址。

## 上传步骤

> 2026-11-24 更新：第一次上传的版本页面白屏，原因是 Pages 没有正确提供子目录里的 JS/CSS。现在改成**单文件 HTML**（CSS/JS 全内联），只有 4 个根目录文件，重新上传即可。

1. 打开 Cloudflare Dashboard → **Workers & Pages**，点开带 `kejian-zhitiao.pages.dev` 的 Pages 项目（不是同名的 Worker）。
2. 进入 **Deployments / 部署**，点 **Create new deployment / 创建新部署**。
3. 选 **Upload assets / 上传资产**。
4. 上传新的 `kejian-zhitiao-pages.zip`（只有 `index.html`、`_worker.js`、`_headers`、`favicon.svg`）。
5. 点 **Deploy site**。地址仍是：
   `https://kejian-zhitiao.pages.dev`

## 它怎么工作

- 静态页面由 Pages 托管；
- `/api/*` 由 `_worker.js` 在 Cloudflare 内部代理到已经认领的 Worker：
  `https://kejian-zhitiao.butter-ragamuffin.workers.dev`
- 数据仍然存在 Cloudflare D1，同学之间是共享的；
- 管理后台 `/admin`，密码只告诉管理员，不要写进公开仓库。

## 注意

- 如果 Worker 的 `workers.dev` 地址以后变了，改 `_worker.js` 第一行的 `API_ORIGIN`，重新上传。
- Pages 免费计划够用；不需要绑定信用卡。
- 如果上传后 `/api/health` 返回 502，说明 Pages 到 Worker 的代理没通，把 `_worker.js` 里的地址换成 Worker 的自定义域名，或告诉我。
- 部署完先用无痕窗口打开 `https://kejian-zhitiao.pages.dev/?v=2`，避免浏览器缓存旧版本。
