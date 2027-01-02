# 生产部署检查清单

> 文档类别：发布参考。

本文对应 2026-08-10 的静态站点、PWA 和多语言路由结构。

## 发布前生成与验证

- [ ] 确认 `git status --short` 没有意外改动或漏掉的生成物。
- [ ] 如果 JS、CSS、页面模板或缓存策略变化，更新 `scripts/release-config.js` 的 `ASSET_VERSION`。
- [ ] 运行 `npm run generate`。
- [ ] 运行 `npm run verify`，确认 JavaScript 语法、历法测试、产品测试、514 条订阅事件和 12 个生成物检查通过。
- [ ] 托管平台的构建命令为 `npm run build`，发布目录为 `dist`；部署后 `/docs/TODO.md`、`/AGENTS.md` 应返回 404（注：`dist/` 不含 `.htaccess`，若使用 Apache 自托管请额外将 `.htaccess` 复制到站点根目录）。
- [ ] 年份对照表页：`/2027/`、`/tw/2027/`、`/en/2027/` 返回 200，`/1950/`、`/2052/` 返回 404；首页页脚的对照表链接可用。
- [ ] 图标变更后，检查四种语言的 manifest、`/icons/seal.svg`、`/icons/og-card.png` 和 `/apple-touch-icon.png` 均能加载，在桌面与 iOS / Android 主屏幕核对圆角 `any` 与自适应 `maskable` 裁切。
- [ ] 运行 `git diff --check`。
- [ ] 确认 `index.html`、`tw/index.html`、`en/index.html`、`bo/index.html`、`widget/index.html` 和 `sw.js` 的资源版本一致。

## 路由

仓库同时维护三套部署规则：

- Netlify 或兼容平台：`_redirects`、`_headers`
- Apache：`.htaccess`
- Nginx：`nginx.conf`

逐项验证：

- [ ] `/date/YYYY-MM-DD` 返回简体入口。
- [ ] `/tw/date/YYYY-MM-DD` 返回繁体入口。
- [ ] `/en/date/YYYY-MM-DD` 返回英文入口。
- [ ] `/bo/date/YYYY-MM-DD` 返回藏文 Beta 入口。
- [ ] `/zh-tw/` 301 或静态回退到 `/tw/`，不产生脚本 MIME 错误。
- [ ] `/widget/` 正常加载（旧书签兼容，页面上不再有入口）。
- [ ] 页脚“安装到桌面”：Chrome / Edge 直接弹出系统安装窗口；iPhone Safari、微信内置浏览器显示对应步骤；已安装的 PWA 中不显示此入口。

- [ ] 未知路径返回 404 状态：`/no-such-page` 显示简体 404 页，`/en/no-such-page` 显示英文 404 页，`/tw/`、`/bo/` 同理。
- [ ] 根地址 `/`：手动选过英文或繁体后会跳到对应语言；选过简体后留在 `/`。

不要让未知路径回退到任何语言的首页。根目录的 `404.html` 不能删除：没有它时 Cloudflare Pages 会把站点当成单页应用，所有未知路径以 200 返回简体首页（D018）。

## 页面与交互抽查

- [ ] 1440×900 下内容宽度不超过 1000px，日期摘要和完整月历进入首屏。
- [ ] 390×844 下日期摘要和完整月历进入首屏，没有水平滚动。
- [ ] 年度殊胜日、藏历反查、计算口径默认全部收起。
- [ ] 三个工具互斥展开，再次点击当前入口可以收起。
- [ ] 翻月时首屏卡片保持“今天”，页面不跳动；“今天”按钮在当月变淡。
- [ ] 打开某天详情并关闭后，该日保留细墨框（选中）；点“今天”按钮后选中消失。
- [ ] 键盘：Tab 只进入月历一次；方向键移动蓝色焦点框且不改变选中，越过月界自动翻月；Enter 打开详情。
- [ ] 年度殊胜日首次展开前列表为空；展开后默认只列年度节日和日月食，年份可切换，“含每月例行”可列出全年，“添加到日历”菜单可订阅或下载。
- [ ] 藏历反查改动月、日即出结果，从今天所在的藏历年起列出五年；缺日显示“缺日，提前一天”。
- [ ] 桌面事件文字与标记点不重叠；手机仅显示标记点。
- [ ] 键盘打开日期详情后，Tab 不离开 dialog；Escape 关闭并恢复原焦点。
- [ ] 切换语言后，日期深链接保留对应语言前缀。

## 日期与存储边界

- [ ] 设备本地日期与北京时间口径显示正确，并能切换。
- [ ] 禁止浏览器站点存储后，页面仍能渲染，主题和日期口径回退到默认值。
- [ ] 在 UTC 日期边界附近抽查 America/Vancouver 与 Asia/Shanghai 的“今天”。
- [ ] 日月食详情明确区分设备时区和北京时间，不把时间显示当作所在地可见性保证。

## PWA、缓存与响应头

- [ ] HTML 与 `sw.js` 不使用长期缓存。
- [ ] 带 `?v=<ASSET_VERSION>` 的 JS/CSS 可以使用一年 immutable 缓存。
- [ ] 新 Service Worker 激活后只删除旧的 `zangli-` 缓存。
- [ ] 在线加载一次后断网刷新，当前语言页面仍可用。
- [ ] 在线请求一个不存在资源得到 404；断网后同一资源应网络失败，而不是命中缓存的 404。
- [ ] 日历订阅文件返回 `text/calendar; charset=utf-8`。
- [ ] `/AGENTS.md`、`/docs/TODO.md`、`/scripts/generate-pages.js` 的响应带 `X-Robots-Tag: noindex`。
- [ ] 至少启用 `X-Content-Type-Options`、`Referrer-Policy` 和适合当前内联 JSON-LD 的 CSP。

## 搜索与隐藏 Beta

藏文 `/bo/` 当前可直接访问，但仍是隐藏 Beta：

- [ ] 页面使用 `noindex, follow`。
- [ ] 语言菜单不显示藏文。
- [ ] 公共页面不包含藏文 `hreflang`。
- [ ] sitemap 不包含 `/bo/`。
- [ ] Search Console 中没有新的 `/bo/` 公共索引。

## 发布后

- [ ] 用无缓存窗口检查简体、繁体、英文首页。
- [ ] 用已安装 PWA 检查资源版本是否更新。
- [ ] 抽查一个日期详情分享链接、一个年度导出文件和订阅地址。
- [ ] 发布后检查 https://zangli.org/ 源码仅有一个 WebSite，站名为「藏历 Zangli」，并在 Search Console 检查根网址和请求重新编入索引。
- [ ] 记录部署平台、提交 SHA、`ASSET_VERSION` 和抽查结果。

## GA4（D024、D026）

- [ ] **发布前**关闭数据流 16356658289 的增强型衡量总开关、Google Signals 与广告个性化，按 [ANALYTICS.md](ANALYTICS.md) 配置报表。
- [ ] 首页、年份页各只有一个统计模块；无同意界面，页脚有一行 GA4 使用说明（藏文 Beta 为英文）；正式域名打开后自动加载并发送一次页面浏览，预览域名无 Google 脚本/收集请求。
- [ ] 实际部署响应的 CSP 允许 Google tag 和 GA 收集域名，控制台无策略错误；拒绝、脚本拦截、离线不影响查历。
- [ ] 确认部署已完成、首页源码已引用新 `ASSET_VERSION` 之后，再访问带新版本号的资源地址。提前访问会让 Cloudflare 把旧文件缓存到新地址（有效期一年）；`20261230-1` 因此作废，只能再升版本。
- [ ] 在正式域名打开 `/date/YYYY-MM-DD?q=test`，网络面板中 `collect` 请求只有一条 `en=page_view`，`dl`、`dt` 不含日期或查询参数。
- [ ] 在 Google 实时报告 / DebugView 验证正式域名，不能以本地测试代替生产收数验收。

## 2027 年月历下载

- [ ] 确认三种公开语言的 2027 年页均可下载 `/downloads/zangli-2027.pdf`，响应为 `application/pdf`，文件与审核过的 14 页版本一致。历法或版式修改后按维护指南重新制版。
