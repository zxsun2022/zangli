# 全站代码与新视觉方案综合评审报告

日期：2026-12-01。性质：全量代码、算法、交互、SEO、运维与新视觉分支（`codex/brand-domain-icons`）审计记录。

> 处理状态：本报告按评审时的基线提交撰写（主分支 `master` 为 `8d8a319`，视觉分支 `codex/brand-domain-icons` 为 `6dd503a`），文中的原始行号指评审时的提交。本报告列出的问题与改进方案均已在统一迭代分支 `feat/review-and-brand` 中落实，详见 `docs/DECISIONS.md`（D027–D028）与 `docs/TODO.md`。

## 审计基线与结论概览

| 分支 | Git 提交 | 说明 |
| --- | --- | --- |
| `master` | `8d8a319` | 评审时的生产环境基线（资源版本 `20261117-1`） |
| `codex/brand-domain-icons` | `6dd503a` | 页眉域名与藏文印章图标方案初版（资源版本 `20261118-1`） |

**总体评价：**
项目的核心架构克制、清晰：零运行时框架依赖，单次预展开 36,560 天历书数据与 495 条 NASA 日月食目录核对，纯公历整数日序彻底规避夏令时与历史跳日（D011–D013），首屏直给答案的版式（D015）以及静态年份对照表、JSON 数据与 `llms.txt`（D022–D023）均具备很高的工程完成度。

在此基础上，逐文件静态审计与脚本实测发现：**主分支存在 3 个此前测试未覆盖到的真实线上缺陷（繁体顶栏显示 `設undefined本地日期`、订阅日历丢失 71% 日月食标题、`/zh-tw/` 静态文件与 301 及 CSP 冲突）**，以及若干反查边界、交互细节和自托管缓存配置问题；**新视觉分支方向正确，但手工编写的藏文矢量字形失真、混用 `any maskable` 图标及缓存版本号遗漏需一并修正**。

---

## 一、主分支（`master`）评审发现

### 1. 高优先级缺陷（P0 / P1）

#### 1.1 [P0] 繁体版 `/tw/` 顶栏直接显示 `設undefined本地日期`，且动态文案简繁混杂
- **原始位置**：`js/i18n-data.js:5–7`、`js/i18n.js:7–19`、`js/app.js:20–51`
- **根因**：`traditionalCharacters`（单字映射表）中误放入双字键 `'设备':'裝置'`（另有冗余项 `'用':'用'`）。`i18n.js` 使用 `new RegExp('[' + Object.keys(traditionalCharacters).join('') + ']', 'g')` 构造单字符类正则后，将 `'设'` 与 `'备'` 拆为单字匹配；遇到 `'备'` 时 `traditionalCharacters['备']` 返回 `undefined`。
- **线上表现**：繁体桌面端页眉右上角 `#basisLabel` 直接渲染为 **`設undefined本地日期 · GMT+8`**；本地与北京跨日时，设置弹窗提示渲染为 `頁面按“設undefined本地日期”顯示`。此外 `app.js` 动态文案依赖单字替换，因字表缺字而在弹窗、Toast 和安装引导中残留大量简体字（如 `查询 / 支持范围内没有 / 归档 / 接触 / 取决 / 系统 / 浏覽器 / 按钮 / 选擇 / 菜单 / 程序坞 / 右侧 / 图標 / 安装 / 這里 / 步骤 / 口径 / 详情 / 浅色` 及简体引号 `“…”`）。
- **落地方案**：将词组归入 `traditionalPhrases` 修正单字表，并在 `js/app.js` 独立维护完整的 `traditionalMessages`（台湾/香港惯用正体用词与「…」引号），同时在 `scripts/test-product.js` 增加单字表键长与无 `undefined`/残余简体泄漏断言。

#### 1.2 [P1] 2026–2030 日历订阅 `.ics` 中 71%（17/24）的日月食从标题与提醒中丢失
- **原始位置**：`scripts/generate-subscription.js:18–21`、`calendar/zangli-special-days.ics`
- **根因**：订阅生成器使用 `title: String(zangli.extraInfo || eclipse.value)`。按天文朔望规律，日食必逢朔日（藏历三十或初一，恰为释迦牟尼佛节日或禅定胜王佛节日），月食必逢望日（藏历十五，恰为阿弥陀佛节日或神变节/萨嘎达瓦/入胎日），`zangli.extraInfo` 几乎恒为非空。
- **线上表现**：2026–2030 年全部 24 次日月食中有 **17 次**（含 2026-03-03 月全食、2026-08-13 日全食、2027-02-06 日环食等）在订阅事件的 `SUMMARY` 与提前一天的 `VALARM` 通知中只显示例行节日名，完全看不到日月食信息。此外藏历日期被拼成 `火马年1月15日`（与主站历书格式不一致），且 `DTSTAMP` 写死为 `20260716T000000Z`，修订事件标题后客户端可能不刷新。
- **落地方案**：与 `js/app.js` 的 `eventTitle()` 对齐，合并输出节日与日月食标题；藏历描述统一为传统月日写法；由 `ASSET_VERSION` 派生确定性的 `DTSTAMP` 与 `SEQUENCE`（不读取系统时钟）。

#### 1.3 [P1] `/zh-tw/` 在 Cloudflare Pages 上绕过 301，且内联脚本/样式被 CSP 拦截
- **原始位置**：`scripts/build-site.js:11`、`_redirects:1`、`_headers:5`、`zh-tw/index.html:25–89`
- **根因**：Cloudflare Pages 静态文件优先级高于 `_redirects`。`build-site.js` 将 `zh-tw/` 复制进 `dist/` 后，访问 `/zh-tw/` 会以 HTTP 200 直接返回 `zh-tw/index.html`，使 `_redirects` 的 301 规则失效；而 `_headers` 的 `Content-Security-Policy` 禁止 `'unsafe-inline'`，浏览器会拦截 `zh-tw/index.html` 的内联跳转脚本（导致丢失 `?search#hash`）和全部内联样式，且文件内残留旧版 `userLanguageChoice` 存储键与旧图标引用。
- **落地方案**：`dist/` 构建产物移除 `zh-tw` 目录，交由托管平台 `_redirects`、Nginx、Apache 统一执行服务端 301；仓库根保留的兼容 `zh-tw/index.html` 改为引用外部 `/js/langDetect.js` 与 `/css/style.css`，彻底消除 CSP 违规。

---

### 2. 算法与反查边界层面

- **核心历法与日月食换算**：36,560 天整数日序展开无夏令时与跳日偏差；495 条日月食在北京时间日期索引下无同日碰撞（495 个独立日期键），77 条含初亏/复圆的数据满足 `start < maximum < end` 顺序。
- **藏历反查（`renderReverseResults`，`js/app.js:872–905`）两处边界问题**：
  1. **正月初一缺日导致年份分组标题重复**：如 1977 火蛇年正月初一缺日，反查正月初一时，记录提前到 1977-02-18（火龙年十二月三十）。原逻辑按目标年 `yearIndex` 分组，但分组标题读取 `results[0].zangli`（提前后的日期），导致连续输出两个“火龙年”标题而漏掉“火蛇年”。
  2. **闰月缺日与重日后缺日标签错位**：`result.zangli.monthLeap && !result.skipped` 在真正的闰月发生缺日时（如 2027 年闰二月十二缺日）会吞掉应有的 `闰月` 标签；而 `result.zangli.dayLeap` 缺少 `!result.skipped` 保护，若缺日前一天恰为重日第二次出现，会被误标为 `重日`。
  - **落地方案**：在分组与结果项中显式保存目标藏历年与目标月是否闰月，精确标注 `闰月`、`重日` 与 `缺日，提前一天`。

---

### 3. 代码质量层面

- **`eclipse` 返回对象结构统一**：`eclipse.js:9–13` 在无日月食日期补齐 `extraInfo2: ""`、`maximumTimestamp: null`、`startTimestamp: null`、`endTimestamp: null`，保证全范围返回结构一致。
- **纯函数错误返回不污染控制台**：移除 `zangli.js:238` 中 `zangliError()` 的 `console.error()` 副作用，保持纯数据返回契约。
- **清理孤立文案键**：移除 `js/app.js` 在界面改版后不再使用的冗余文案键。

---

### 4. UI 与交互层面

- **跨午夜唤醒自动刷新“今天”**：已安装到桌面的 PWA 或常驻标签页跨日回到前台时（`visibilitychange` / `focus`），自动检测“今天”是否变化并同步刷新首屏摘要、下一殊胜日、月历红圆点与页脚年份链接。
- **系统深浅色实时跟随**：当用户未手动固定主题（`state.theme === 'system'`）时，监听 `prefers-color-scheme: dark` 变化事件，日落/日出切换系统外观时实时同步界面与主题按钮无障碍标签。
- **对话框交互一致性**：为 `#settingsDialog` 与 `#installDialog` 补齐点击半透明遮罩关闭（`isBackdropClick`）；窗口尺寸跨越 `720px` 时同步更新已打开 `#detailDialog` 的 `.bottom-sheet` 样式。
- **桌面端月历格优先呈现稀有日月食**：当某日既有每月例行殊胜日又有日月食时，桌面端月历格与静态年份页单元格并列展示并将一年仅约 4 次的日月食置于前侧（年度大节则保持节日与日月食并列），避免单行截断把日月食完全藏在每月例行文字后面。
- **越界/无效 `/date/...` 深链接清理**：直接访问超出支持范围或无效公历日的 `/date/...` 路径时，使用 `history.replaceState` 清理地址栏回语言入口，并通过 Toast 提示支持范围（1951-01-08 至 2051-02-11）。

---

### 5. SEO、PWA 与运维配置层面

- **自托管配置修复 `/sw.js` 强缓存隐患**：修正 `nginx.conf` 与 `.htaccess` 中 `.js` 通配规则将 `/sw.js` 设为 1 年 `immutable` 缓存的问题（明确为 `/sw.js` 设 `no-cache`），补齐 Nginx 子 `location` 安全响应头、`/data/*` 跨域头与日期深链接可选尾斜杠 `/?$`。
- **Service Worker 预缓存瘦身与命中修复**：从 `sw.js` 的 `APP_SHELL` 中移出系统日历客户端独立拉取、无需浏览器预缓存的 125KB `.ics` 订阅文件；修正 `manifest.json` 及图标预缓存 URL 的 `?v=` 版本参数匹配，并为离线未命中的非导航请求补上安静失败兜底。
- **SEO 与 AI 发现增强**：
  - 首页 `<noscript>` 增加当年静态对照表与 `/data/index.json` 直链，兼顾无脚本环境与纯静态抓取器。
  - `sitemap.xml` 区分站点代码发布日期与历法数据修订日期，避免每次小改样式都刷新全部 303 个历史/远期年份页的 `<lastmod>`。
  - “计算口径”中的 GitHub 链接改为当前维护仓库 `https://github.com/zxsun2022/zangli`，同时注明原项目 `stonelf/zangli` 来源署名（符合 D025 与许可证要求）。
  - 年份页补齐 `twitter:image` 与 `og:site_name`，并提供兼顾横版卡片（1.91:1）与微信方图居中裁切（1:1）的 `1200×630` 社交分享图。

---

## 二、`codex/brand-domain-icons` 新视觉方案评审与落地方案

### 1. 方案优势（予以保留）
- **页眉域名强化记忆**：在首页、年份页与 404 页将 `zangli.org` 与站名组合展示（桌面并排基线对齐、手机双行且维持 `56px` 顶栏高度不挤压首屏月历），解决用户截屏转发后他人难以找到原站的问题。
- **全触点品牌统一**：将浏览器标签页、PWA 图标、iOS 主屏幕图标与页眉统一为 `#8f2f2c` 朱砂底 + `#fff8e8` 暖白字的藏文「ལོ」方印，替代旧版带锯齿白边的橙色位图，并通过 `scripts/brand.js` 统一模板输出。

### 2. 评审发现的问题与改进落实
1. **采用真实藏文乌金体（Uchen）字形轮廓**：原分支手工编写的 SVG 贝塞尔路径将元音 `ོ`（那若）画成简单对称 V 弧、将基字 `ལ` 右竖底部平切成钝柱，缺少乌金体笔头（mgo）与悬针收笔神韵。改为从标准藏文乌金体字形精确提取矢量轮廓路径，保持印章端庄地道且体积不足 1KB。
2. **启用矢量 SVG Favicon + 高清 ICO 回退**：在 `<head>` 并列声明 `<link rel="icon" href="/favicon.ico?v=..." sizes="32x32">` 与 `<link rel="icon" href="/icons/seal.svg?v=..." type="image/svg+xml">`，消除高分屏标签页小尺寸位图模糊问题。
3. **拆分 PWA Manifest 的 `any` 与 `maskable` 图标**：遵循 W3C 与 Lighthouse 规范，不再混写 `"purpose": "any maskable"`——`"any"` 使用与页眉一致的圆角方印（避免桌面端显示成直角红砖），`"maskable"` 使用铺满朱砂底且字形收在中心 80% 安全圆内的专用图标。
4. **补齐图标资源版本控制与缓存头**：为 `/icons/*` 配置长期强缓存，并在页眉 `<img>`、`<link rel="apple-touch-icon">`、社交预览图及 `sw.js` 中统一附带 `?v=${ASSET_VERSION}`。
5. **暗色模式、读屏无障碍与极窄屏细节**：
   - 暗色模式下为 `.brand-mark` 增加浅色内轮廓线（`outline: 1px solid rgba(255, 248, 232, .16); outline-offset: -1px`），避免暗红印章融入深色纸底；
   - 为页眉装饰性域名 `.brand-domain` 添加 `aria-hidden="true"`，避免中文/藏文读屏器每次聚焦首页链接时中途切换英文语音朗读网址；
   - 在 `<=360px` 极窄屏隐藏 `.brand-domain` 而非折行站名，防止顶栏变成三行挤占首屏月历高度。
6. **清理冗余图标与补齐测试**：移除重复的 `icons/apple-touch-icon.png`（统一使用根目录 `/apple-touch-icon.png`）、未引用的 `favicon-16x16.png` / `favicon-32x32.png` 及旧版橙色 `logo-*.png`；同步更新 `widget/index.html`，并在 `scripts/test-product.js` 增加对新品牌结构、图标资产与构建产物的完整断言。
