# 藏历 Zangli：项目与维护指南

本文档描述 2026-12-17 的当前实现。它替代本文件早期关于“美化版”、横屏优先、渐变背景和未来再添加 PWA/英文版的说明。

## 1. 项目定位与当前状态

藏历 Zangli 是一个直接部署到静态托管平台的原生 JavaScript 应用。它不使用前端框架，也没有运行时依赖。Node.js 只用于生成页面、订阅文件和运行验证。

当前状态：

- 查询范围：1951-01-08 至 2051-02-11，共 36,560 个公历日。
- 公共语言：简体中文 `/`、繁体中文 `/tw/`、英文 `/en/`。
- 隐藏测试语言：藏文 `/bo/`，使用 `noindex, follow`，不出现在语言菜单、`hreflang` 或 sitemap。
- 兼容入口：`/zh-tw/` 在 `dist/` 部署下通过服务端规则永久 301 到 `/tw/`（源码根保留兼容 CSP 的静态跳转页）。
- 品牌与图标：页眉站名与域名 `zangli.org` 共用 `scripts/brand.js`。图标母版为藏文乌金体转曲的 `icons/seal.svg`，PWA 分别提供圆角 `any`（`seal-192.png`、`seal-512.png`）与铺满底色 `maskable`（`seal-maskable-192.png`、`seal-maskable-512.png`），iOS 使用 `/apple-touch-icon.png`（180px），社交分享使用 `1200×630` `/icons/og-card.png`。
- 资源版本：由 `scripts/release-config.js` 统一控制。
- 自动验证：JavaScript 语法、独立来源黄金样本、节日口径、历书表结构与连续性、四个时区一致性、语言、页面结构、PWA、路由配置、生成物一致性和 514 条订阅事件。
- 当前主要缺口：黄金样本只有 2019、2025、2026 年的少量独立来源和 2027 年全年，尚未覆盖每个年代；2018 年神变节与一个外部来源不一致，待核对；原历书无法逐页核对，见 [TODO.md](TODO.md)。

## 2. 用户看到什么

页面的主信息顺序固定为：

1. 今日藏历摘要（翻月不会改变它；其他日期点击月历查看详情）。“今天”一行旁写着日期口径，点开可切换本地日期或北京时间。
2. 下一殊胜日（从明天起，整栏可点击）。今天与下一殊胜日是左右两栏，不用卡片（D032）。
3. 当月完整月历。
4. 按需展开的年度殊胜日、藏历反查和计算口径。
5. 页脚中的“安装到桌面”：能弹出系统安装窗口时直接调用，否则按设备显示安装步骤（D016）。

桌面内容最大宽度为 1000px，避免月历在大屏上过度横向拉伸（D003）。目标视口为 1440×900 和 390×844：两种尺寸都应在首屏看到日期摘要和完整月历。移动端隐藏单元格内的长事件名，只保留印记圆点；桌面端公历日在左上、藏历日在右上，印记与事件名同一行、最多两行（同日两个节日时年度大节在前），缺日写在藏历日下方。理发吉日默认不在月历标出，图例末尾的“理发吉日”开关打开后才画小空心圈，选择记在本机（D032）。今天是红色圆加浅红底，最近打开过详情的日期是细墨框（选中），键盘焦点是蓝色外框；月历只占一个 Tab 停靠点，用方向键、Home / End、PageUp / PageDown 移动。界面尽量用版式而不是说明文字表达含义，见 DECISIONS D015。

三个工具入口默认全部收起：

- 年度殊胜日首次展开时才计算并渲染列表；默认只列年度节日和日月食，可切换年份，或打开“含每月例行”查看全年；“添加到日历”提供订阅和下载当年 `.ics`。
- 藏历反查只选藏历月、日，改动即出结果：从今天所在的藏历年起列出五个藏历年的对应日期，闰月、重日、缺日都会标注（D017）。
- 计算口径用四个短条目说明数据来源、“今天”的口径、节日规则和日月食，并可直接打开日期口径设置。

## 3. 本地运行教程

### 前置条件

- Node.js 22 或更新版本，用于脚本与测试。
- Python 3 或任意静态文件服务器，用于本地预览。

### 第一步：启动页面

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

访问 `http://127.0.0.1:4173/`，即可看到当日藏历与月历。

### 第二步：修改源码

- 修改页面结构或多语言静态文案：编辑 `scripts/generate-pages.js`。
- 修改界面行为：编辑 `js/app.js`。
- 修改视觉：编辑 `css/style.css`。
- 修改历法：编辑 `zangli.js`，并先补对应测试。
- 修改日月食：编辑 `eclipse.js`，同时验证北京时间归档与所在地显示差异。

### 第三步：生成并验证

```bash
npm run generate
npm run verify
```

预期结果包含：

```text
JavaScript syntax checks passed for 29 files.
Calendar checks passed: 6 sourced samples, 36560 days, observance policy and 4 time zones.
Product checks passed: locale data, time zones, pages, PWA assets and 514 subscription events.
Generated-file checks passed for 12 files.
```

## 4. 架构

```text
scripts/release-config.js
          │ 统一资源版本
          ▼
scripts/generate-pages.js ───► /, /tw/, /en/, /bo/, widget, sw.js
scripts/generate-subscription.js ───► calendar/zangli-special-days.ics

浏览器加载顺序：
js/langDetect.js
    └─► js/i18n-data.js ─► js/i18n.js
                              └─► zangli.js ─► eclipse.js ─► js/app.js

js/app.js
    ├─► 日期摘要与月历
    ├─► 殊胜日、反查与详情 dialog
    ├─► 分享、提醒和年度导出
    └─► 主题、日期口径、路由和 PWA 注册
```

### 核心模块参考

| 文件 | 责任 | 关键公开接口或产物 |
|---|---|---|
| `zangli.js` | 公历到藏历对照、闰月、缺日、重日、节日事件 | `startDate`、`endDate`、`getZangli(date)`（返回 `events[]`）、`toZangliCivilDate()` |
| `eclipse.js` | NASA 日月食数据、TD→UT 换算、北京时间日期索引 | `getEclipse(date)` |
| `js/i18n-data.js` | 简繁转换表、英文和藏文词典 | `window.ZANGLI_*` |
| `js/i18n.js` | 根据路径确定语言并提供翻译 | `window.ZANGLI_LOCALE`、`trans()` |
| `js/langDetect.js` | 根路径首次语言选择、`/zh-tw` 兼容 | `localStorage.zangli-language` |
| `js/app.js` | 主界面状态、渲染、路由、导出与交互 | 浏览器全局脚本，无模块导出 |
| `js/widget.js` | 旧版桌面小组件页面，保留兼容，无入口（D016） | `/widget/` |
| `sw.js` | 应用壳预缓存、语言感知离线回退 | `zangli-<ASSET_VERSION>` 缓存 |

这些脚本依赖固定加载顺序和浏览器全局变量。TypeScript 或 ES 模块迁移不能只改扩展名，必须同步调整 HTML 生成器、VM 测试和 Service Worker 构建边界。

## 5. 生成物与源码边界

以下文件由生成脚本维护：

| 生成物 | 来源 |
|---|---|
| `index.html` | `scripts/generate-pages.js` 的 `zh-cn` 配置 |
| `tw/index.html` | `scripts/generate-pages.js` 的 `tw` 配置 |
| `en/index.html` | `scripts/generate-pages.js` 的 `en` 配置 |
| `bo/index.html` | `scripts/generate-pages.js` 的 `bo` 配置 |
| `404.html`、`tw/404.html`、`en/404.html`、`bo/404.html` | `scripts/generate-pages.js` 的 `renderNotFound()` |
| `widget/index.html` | 原文件模板加统一资源版本替换 |
| `sw.js` | 原文件模板加统一资源版本与缓存名替换 |
| `calendar/zangli-special-days.ics` | `scripts/generate-subscription.js` |
| `sitemap.xml` | `scripts/generate-pages.js`（含全部年份页） |

`npm run check:generated` 会在临时目录重新生成这 12 个文件（含 `sitemap.xml`）并逐字节比较。生成结果只取决于源码和 `ASSET_VERSION`，不读取系统时钟。生成物漂移时，运行 `npm run generate`，不要在检查脚本中绕过差异。

年份对照表页（`/2027/`、`/tw/2027/`、`/en/2027/` 等 303 页）不在上表中：它们由 `scripts/generate-year-pages.js` 在 `npm run build` 时只生成到 `dist/`，不提交进仓库（D022）。本地预览这些页面：

```bash
npm run build
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

同样只在构建时生成的还有年度数据 `/data/1951.json`–`/data/2051.json` 与 `/data/index.json`（`scripts/generate-year-data.js`，D023）。它们和根目录的 `llms.txt` 是给 AI 代理与其他程序的入口：月历页面由 JavaScript 生成，代理抓到的是空壳，需要从年份页或数据文件读日期。数据字段一经公开要保持稳定，只增不删；字段说明写在每个文件的 `fields` 里，`llms.txt` 里的问答示例要随字段一起更新。

## 6. 路由与语言

| 路径 | 状态 | 日期深链接 |
|---|---|---|
| `/` | 公共简体中文 | `/date/YYYY-MM-DD` |
| `/tw/` | 公共繁体中文 | `/tw/date/YYYY-MM-DD` |
| `/en/` | 公共英文 | `/en/date/YYYY-MM-DD` |
| `/bo/` | 隐藏藏文 Beta | `/bo/date/YYYY-MM-DD` |
| `/widget/` | 旧版桌面小组件，保留兼容，无入口 | 无 |
| `/zh-tw/` | 兼容重定向 | 重定向到 `/tw/` |

生产环境必须在服务器层将日期深链接回退到对应语言入口。仓库同时维护 `_redirects`、`.htaccess` 和 `nginx.conf`，不能只验证其中一种。

## 7. 日期与时区口径

“设备本地日期”和“北京时间日期”只决定把哪一个公历日传给 `getZangli()`。它们不会按所在地重新推算藏历。

`getZangli()` 接受 `Date`、时间戳、`YYYY-MM-DD` 字符串或 `{year, month, day}`。纯日期入参不经过时区；`Date` 与时间戳取运行环境的本地日期；内部用整数日序换算，结果不受运行时区影响（见 DECISIONS D012）。

节日规则见 DECISIONS D011：按真实月日匹配，年度节日不落在闰月，重日取第一天，缺日提前一天并在详情中说明。

日月食数据按北京时间日期建立索引，食甚时间先由 TD 按 NASA 目录的 ΔT 多项式换算为 UT（见 DECISIONS D013）。详情页可以同时展示设备时区和北京时间，但可见性仍取决于实际地理位置。不要把页面显示的时间描述成用户所在地一定可见的观测预报。

## 8. PWA 与缓存

- 安装时预缓存四个语言入口、小组件、JS、CSS、图标、manifest 和订阅文件。
- 页面导航优先网络，断网时按路径回退到对应语言入口。
- 静态资源优先缓存。
- 只删除 `zangli-` 前缀的旧缓存。
- 404 或其他非成功响应不进入缓存。
- 发布公共资源变化时必须更新 `ASSET_VERSION`，否则已安装 PWA 可能继续使用旧资源。

## 9. 当前测试覆盖与限制

`npm run verify` 当前覆盖：

- 29 个 JavaScript 文件语法有效。
- `tests/fixtures/zangli-golden.json` 中的独立来源黄金样本（Shechen 2025、Rikon/Sakya 2019、FPMT）。
- 历书表结构、按另一种写法展开同一张表的全范围对照、相邻日期推进规则。
- 节日口径：每个藏历年各年度节日恰好一次且月日正确；重日、缺日、闰月规则。
- 输入契约：边界日、非法日期、`null`/`NaN`、等价入参。
- UTC、上海、温哥华、Apia 四个时区全范围结果一致。
- 日月食类型与 TD→UT 样本。
- 全部日月食与 NASA 五千年目录逐条配对：类型一致、食甚 TD 相差不超过 1 秒、目录里同时段没有遗漏（`tests/fixtures/eclipse-nasa.json`，2026-11-13 下载）。
- 简体、繁体、英文、藏文页面结构及藏文隐藏策略。
- 日期深链接服务器配置。
- 本地存储不可用时的安全回退代码路径。
- 原生 `dialog`、紧凑首屏、工具默认折叠和事件标记布局约束。
- 514 条 2026–2030 订阅事件及 RFC 行折叠要求。
- 12 个生成文件无漂移；`npm run build` 的输出只含站点文件。
- 语言跳转（浏览器语言、手动选择、爬虫、非根路径）和各语言 404 页。

独立来源的覆盖范围：历书日期有 2019、2025、2026、2027 四年的样本，其中 2027 年是全年逐日核对。节日、理发吉日和飞幡日都是按藏历月日推算的规则，对所有年份生效，但规则本身只用这三年（理发吉日、飞幡日只用 2027 年）核对过。各项改动的生效范围见 [D019](DECISIONS.md)，待复核的边界情况和对应日期见 [TODO](TODO.md)“只用 2027 年核对的规则”。

`npm run test:e2e`（D029）在真实 Chromium 中检查 `npm run build` 的输出，服务器按 `dist/_redirects` 模拟 Cloudflare Pages：

- 1440×900、390×844 首屏能看到今天卡片和完整月历，无横向滚动，桌面内容宽度不超过 1000px。
- 三个工具默认收起、互斥展开，年度列表首次打开才生成；翻月不改变今天卡片、不滚动页面、不写浏览器历史。
- 月历只占一个 Tab 停靠点，方向键 / Home / End / PageUp / PageDown（含 Shift）只移动焦点；Enter 打开详情，Tab 不离开详情，Escape 与浏览器后退关闭后焦点回到原日期；跨午夜刷新后焦点仍在月历。
- 年月面板的方向键、PageUp / PageDown、Escape 焦点恢复、1951 和 2051 年边界，以及矮窗口（1024×480）里不被裁掉。
- 四种语言的 `/date/YYYY-MM-DD` 与未知路径（真实 404、对应语言）；越界日期回退并提示；`/zh-tw/` 跳转。
- 本地存储被禁用时页面、主题切换和详情仍可用。
- 离线后语言入口和日期链接可用，404 与日期链接不进入缓存。

首次运行：

```bash
npm ci
npx playwright install chromium
npm run test:e2e
```

全范围对照与性质测试只能证明解码和规则自洽，不等于历法内容已经逐条与原始历书校验。新增黄金样本必须人工摘录自独立来源并写明页码，不能由 `getZangli()` 输出生成。

## 10. 已确认的维护方向

- 保持主页面为高信息密度、低装饰的历书工具，不回到铺满大屏的后台式布局。
- 首屏优先今日、下一殊胜日和完整月历，低频工具按需展开。
- 继续使用原生 JavaScript，直到黄金样本测试具备保护核心数据的能力。
- 生成器是多语言 HTML 的唯一事实来源。
- 藏文版本保持隐藏 Beta，完成语言审校后才能公开。

完整理由和取舍见 [DECISIONS.md](DECISIONS.md)。后续工作见 [TODO.md](TODO.md)。部署步骤见 [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)。

## 11. 历史文档说明

本目录中的 Logo、SEO、语言和 Windows Chrome 专题报告记录了过去的问题与处理过程。它们不是当前架构的事实来源。发生冲突时，以本指南、`../AGENTS.md`、`DECISIONS.md`、测试和当前代码为准。

## 访问统计

首页及年份页在打开后自动加载 GA4，不显示统计询问或同意入口，只在页脚用一行小字说明使用 GA4 及其 Cookie。仅正式域名启用；不发送具体查询日期或分享文字，广告相关设置保持关闭。发布前必须在 GA4 数据流关闭增强型衡量，详见 [统计维护说明](ANALYTICS.md)。

## 2027 年下载版月历（D030）

三种公开语言的 2027 年对照表页均可下载简体 PDF，网页打印仍保留。更新日期、节日、日月食、品牌或版式后，在装有苹方、宋体、Georgia 和 Playwright Chromium 的 macOS 上运行：

```bash
npm run build
node scripts/render-2027-pdf.js
npm run test:e2e
```

制版读取 `dist/data/2027.json`，输出 `downloads/zangli-2027.pdf`，与制版脚本一起提交。检查 14 页、365 个日期链接、五月和八月的六周排版、九月三十日的两个节日及末页汇总。普通构建只复制成品。

## 站名与品牌（D031）

站名由 `scripts/brand.js` 的 `siteNames` 维护。仅根首页声明 WebSite，保留各语言的 WebApplication；简繁体首页标题以站名结尾，与 WebSite 声明保持一致；年份页 Dataset 的 `creator` 统一用简体站名。更新品牌时同步检查安装清单、分享文案、订阅和 PDF。安装清单的 `name` 与页眉一致，`short_name` 用各语言的桌面短名称。年度 JSON 和 `llms.txt` 采用简体主站署名。

分享卡片 `icons/og-card.png` 与 PDF 一样随源码提交。在装有宋体、苹方、Georgia 和 Playwright Chromium 的 macOS 上运行：

```bash
node scripts/render-share-card.js
```
