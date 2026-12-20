# AI / 自动化代理接手说明

本文件适用于整个仓库。开始工作前先阅读本文件、`docs/README.md`、`docs/DECISIONS.md` 和 `docs/TODO.md`。

## 当前快照

- 快照日期：2026-12-20。
- 站名（D031）：藏历 Zangli，繁体为藏曆 Zangli，英文为 Zangli。仅根首页输出 WebSite 声明；简繁体首页标题以「- 藏历 Zangli」「- 藏曆 Zangli」结尾。
- 历法核心：2026-10-26 按[审计报告](docs/audits/CALENDAR_CORE_AUDIT_2026-10-26.md)修复节日口径、输入与日序计算、日月食时间尺度，见 `docs/DECISIONS.md` D011–D014。
- 界面基线（D015）：最大内容宽度 1000px（D003）；首屏卡片始终是“今天”，下一殊胜日从明天起找；年度殊胜日、藏历反查和计算口径默认收起，年度列表首次打开时才生成。
- 低频工具（D017）：年度殊胜日默认只列年度节日和日月食，有独立年份切换；藏历反查只选月、日，按藏历年列出五年；计算口径为四个短条目。
- 月历状态：红圆 + 浅红底 = 今天，细墨框 = 选中（最近打开过详情的日期），蓝色外框 = 键盘焦点。月历是 `role="grid"`，只占一个 Tab 停靠点，方向键 / Home / End / PageUp / PageDown 移动焦点，Enter 才选中。
- 安装（D016）：页脚“安装到桌面”优先调用浏览器安装弹窗，否则按设备显示步骤；已安装或 Firefox 桌面版不显示。`/widget/` 只为旧书签保留，没有入口。
- 路由与收录（D018）：未知路径返回真实 404 和所在语言的 404 页；根地址的语言跳转尊重手动选择，不对搜索引擎爬虫生效；页脚年份取自资源版本。
- 2027 年校对（D019）：全年 365 天已与《2027 藏汉月历（查阅版）》逐日核对一致；据此正月初一改为藏历新年、神变节移到正月十五、增加十月廿五燃灯节，并加入理发吉日与飞幡日（`getZangli().haircut`、`flagAvoid`）。
- 导航与发布（D020、D021）：月历标题是按钮，点开年月面板（年份网格一页 12 年加 12 个月，桌面端下拉、手机端底部弹出）；翻月不写入浏览器历史；`npm run build` 把站点文件复制到 `dist/`。
- 年份对照表页（D022）：`/2027/`、`/tw/2027/`、`/en/2027/` 等 303 页由 `scripts/generate-year-pages.js` 在 `npm run build` 时生成到 `dist/`，不提交进仓库；`sitemap.xml` 列出全部年份页。
- AI 入口（D023）：根目录 `llms.txt`；`npm run build` 另生成 `/data/YYYY.json`（逐日藏历数据）与 `/data/index.json`；年份页带“常见问题”和 JSON-LD（FAQPage、Dataset）。
- 访问统计（D024、D026）：首页和年份页自动启用 GA4；不显示询问或同意入口，页脚只有一行使用说明。发布前必须关闭 GA4 增强型衡量，见 `docs/ANALYTICS.md`。
- 品牌与全站审查（D027、D028）：页眉统一展示藏文乌金体「ལོ」朱红方印与 `zangli.org` 域名，浏览器标签页启用矢量 SVG 图标，PWA 拆分圆角 `any` 与铺满 `maskable` 图标；按 [2026-12-01 综合评审报告](docs/audits/PROJECT_REVIEW_2026-12-01.md)修复繁体词表、订阅 `.ics` 日月食标题、反查跨年与闰月缺日边界、跨午夜自动刷新及 `/zh-tw/` 301 / CSP 一致性。
- 首页版面（D032）：今天与下一殊胜日是无卡片的左右两栏，日期口径写在“今天”一行（页眉没有齿轮）；月历是文武双线版框，桌面格内印记与事件名同行、最多两行；理发吉日默认不标，图例末尾的开关打开后才显示（存于 `zangli-show-haircut`）；三个低频工具是三行可展开的目录。
- 资源版本：`20261220-1`（`scripts/release-config.js`）。
- 日月食数据：全部 495 条与 NASA 目录逐条配对（`tests/fixtures/eclipse-nasa.json`），TD 相差不超过 1 秒。
- 已验证视口：1440×900 与 390×844，日期摘要和完整月历均能进入首屏。
- 当前技术：无框架原生 JavaScript、HTML、CSS、Service Worker；Node.js 只用于生成和测试。唯一的开发依赖是 Playwright（D029、D030），用于 PDF 制版和 `npm run test:e2e`。
- TypeScript 7：已评估，暂不迁移。先补齐 `docs/TODO.md` 的 P0 独立来源样本。
- 当前公开语言：简体中文、繁体中文、英文。藏文 `/bo/` 是隐藏 Beta。

快照可能随提交变化。每次接手仍要运行：

```bash
git status --short
git branch --show-current
git log -5 --oneline
npm run verify
```

## 项目事实

- 支持日期：1951-01-08 至 2051-02-11。
- 藏历数据来源：《藏历、公历、农历对照百年历书（1951–2050）》。
- `zangli.js` 提供 `getZangli(date)`，处理藏历月日、闰月、缺日、重日，并返回节日事件 `events[]`。节日口径：真实月日匹配、年度节日不进闰月、重日取第一天、缺日提前一天。
- `eclipse.js` 提供 `getEclipse(date)`，把 NASA 食甚 TD 换算为 UT 后按北京时间日期索引。
- 不合并上游 `stonelf/zangli` 的前端、小程序或整个 `zangli.js`；审计结论见 `docs/audits/`。
- **永远不向 `stonelf/zangli` 提交任何内容**：不推送分支，不开 PR、issue 或评论。本仓库已与上游完全分叉（D025）。`gh` 必须带 `--repo zxsun2022/zangli` 或先运行 `gh repo set-default zxsun2022/zangli`，否则它可能默认指向上游。
- “设备本地日期 / 北京时间日期”只决定查询哪个公历日，不会重新计算所在地藏历。
- 页面依赖固定的全局脚本顺序：`i18n-data.js` → `i18n.js` → `zangli.js` → `eclipse.js` → `app.js`。

## 事实来源优先级

发生冲突时，按以下顺序判断：

1. 当前代码与自动测试。
2. `docs/DECISIONS.md` 中状态为“已接受”的决策。
3. `docs/README_ENHANCED.md` 和 `docs/DEPLOYMENT_CHECKLIST.md`。
4. `docs/` 中的历史专题报告。

Logo、SEO、语言和 Windows Chrome 专题报告保留的是历史过程，不能直接当成当前实现说明。

## 源码与生成物

不要只修改生成后的入口 HTML。

| 要改变什么 | 修改哪里 |
|---|---|
| 多语言页面结构、静态文案、SEO 元数据 | `scripts/generate-pages.js` |
| 页眉品牌标识与标签页图标引用 | `scripts/brand.js`、`icons/` |
| 主界面行为 | `js/app.js` |
| 主界面视觉 | `css/style.css` |
| 藏历计算与节日 | `zangli.js` |
| 日月食 | `eclipse.js` |
| 订阅文件 | `scripts/generate-subscription.js` |
| 年份对照表页（只生成到 `dist/`） | `scripts/generate-year-pages.js` |
| 年度数据 JSON（只生成到 `dist/`） | `scripts/generate-year-data.js` |
| 给 AI 代理的说明 | `llms.txt` |
| 2027 年 PDF 与分享卡片 | `scripts/render-2027-pdf.js`、`scripts/render-share-card.js` |
| 资源缓存版本 | `scripts/release-config.js` |
| 历法测试与黄金样本 | `scripts/test-calendar.js`、`tests/fixtures/zangli-golden.json`、`tests/fixtures/eclipse-nasa.json` |
| 产品与生成物测试 | `scripts/test-product.js`、`scripts/check-generated.js` |

以下 12 个文件由脚本维护并应随源码一起提交：

- `index.html`、`404.html`
- `tw/index.html`、`tw/404.html`
- `en/index.html`、`en/404.html`
- `bo/index.html`、`bo/404.html`
- `widget/index.html`
- `sw.js`
- `sitemap.xml`
- `calendar/zangli-special-days.ics`

修改模板或公共资源后：

```bash
npm run generate
npm run verify
```

## 不可破坏的产品决策

- 首屏的主线是“今日 → 下一殊胜日 → 完整月历”，其他日期用详情弹窗查看。不要在它们前面增加营销区或大标题，也不要用说明文字替代版式（D015）。
- 桌面最大内容宽度保持 1000px，除非有跨视口截图证明更改更好。
- 三个低频工具默认全部收起，并保持互斥展开；不要恢复默认长列表。
- 移动端不显示日历单元格内的长事件名；桌面端印记与事件名同行，各行之间不能重叠（D032）。
- 详情和年月面板使用原生 `<dialog>`，必须保留 Escape 关闭、焦点循环和焦点恢复。
- 月历状态按形状区分（圆 = 今天、框 = 选中、蓝框 = 焦点），三者可叠加；方向键只移动焦点，不改变选中。
- 安装入口只在页脚，不做自动弹出的安装横幅。
- 藏文 Beta 不进入语言菜单、`hreflang` 或 sitemap，并继续使用 `noindex, follow`。
- Service Worker 只清理 `zangli-` 前缀缓存，不能缓存 404 或其他错误响应。
- 日期深链接要回退到同语言入口，修改路由时同步 `_redirects`、`.htaccess` 和 `nginx.conf`。
- 其他未知路径必须返回 404，不能回退成首页；不要删除根目录的 `404.html`，否则托管平台会把站点当成单页应用（D018）。
- 生成脚本不能读取系统时钟，生成结果只取决于源码和 `ASSET_VERSION`。

完整理由见 `docs/DECISIONS.md`。

## 测试要求

任何提交至少运行：

```bash
npm run verify
git diff --check
```

改动界面、路由、对话框或 Service Worker 时还要运行浏览器端到端测试（D029，首次需 `npm ci && npx playwright install chromium`）：

```bash
npm run test:e2e
```

它已覆盖下列大部分检查；新增行为时在 `tests/e2e/` 补用例。高风险修改还需要：

- UI：1440×900、390×844 浏览器截图和控制台错误检查。
- 对话框（日期详情、年月面板）：键盘打开、Tab 循环、Escape 关闭、焦点恢复；年月面板还要检查方向键、PageUp / PageDown 和 1951、2051 年边界。
- PWA：在线加载后断网刷新，确认对应语言仍可用且 404 不会离线命中。
- 路由：四种语言的 `/date/YYYY-MM-DD` 直接访问。
- 历法核心：先增加独立来源的黄金样本，再改实现。禁止用当前函数输出反向生成“预期值”。

## 已知缺口

当前测试能证明 36,560 个支持日期的解码与节日规则自洽、不受时区影响，并通过独立来源样本（2019、2025、2026 年的少量日期，以及 2027 年全年逐日核对），但不能证明其他年份的每个结果都与原始历书一致。节日、理发吉日和飞幡日规则对所有年份生效，却只用 2027 年核对过，待复核的边界情况见 `docs/TODO.md`。项目负责人没有原历书；跨年代、闰月和边界日期的独立来源样本仍是最高优先级工作。

首屏、折叠面板、离线、焦点、月历键盘导航、日期深链接和 404 已由 `npm run test:e2e` 在 CI 中验证（只测 Chromium，D029）；视觉细节、Safari / Firefox 和安装引导仍靠人工。安装引导只在模拟的 iPhone、微信、Android、Mac Safari 和 Windows Chrome 上验证过，尚未真机验证。

## 文档维护

产品或架构决策变化时：

1. 更新 `docs/DECISIONS.md`，说明新理由和被替代的决定。
2. 更新 `docs/README.md` 与 `docs/README_ENHANCED.md` 的用户和维护说明。
3. 更新 `docs/TODO.md` 的状态和验收标准。
4. 如果影响发布，再更新 `docs/DEPLOYMENT_CHECKLIST.md`。

不要让历史报告重新成为当前事实来源。
