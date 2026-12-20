# 藏历 Zangli

站名为「藏历 Zangli」，繁体版为「藏曆 Zangli」，英文版为「Zangli」。安装后的桌面短名称分别为「藏历」「藏曆」「Zangli」。域名仍为 zangli.org，已有书签和订阅链接继续有效。

藏历 Zangli 是一个无框架、可离线使用的公历与藏历对照工具，查询范围为 1951-01-08 至 2051-02-11。项目提供简体中文、繁体中文、英文页面，以及不公开索引的藏文 Beta。

## 当前能力

- 2027 年简体、繁体和英文对照表页均可下载[简体横版月历](../downloads/zangli-2027.pdf)，全年 14 页。

- 页眉显示拼音域名 `zangli.org`，浏览器标签、PWA 与手机桌面共用藏文乌金体「ལོ」朱红方印
- 今日藏历摘要、下一殊胜日和完整月历（跨午夜唤醒自动刷新），书页式版面（D032）
- 殊胜日、功德增广日及日月食标记；理发吉日可在图例中打开显示
- 藏历反查、日期详情、分享链接和 `.ics` 提醒
- 2026–2030 日历订阅与年度导出
- 设备本地日期、北京时间两种“今天”口径
- PWA 安装（按设备显示安装步骤）、离线访问、深色模式和多语言日期深链接

当前桌面内容最大宽度为 1000px。PC 与手机均优先在首屏展示日期摘要和月历；年度殊胜日、藏历反查和计算口径默认收起，按需展开。

## 三步开始开发

项目没有运行时依赖。开发工具建议使用 Node.js 22 或更新版本。

```bash
# 1. 启动仅本机可访问的静态服务器
python3 -m http.server 4173 --bind 127.0.0.1

# 2. 修改后重新生成页面、缓存版本和订阅文件
npm run generate

# 3. 提交前运行完整验证
npm run verify

# 发布目录（只含站点文件）
npm run build
```

打开 `http://127.0.0.1:4173/`。这个静态服务器不会模拟生产环境的日期深链接重写；相关规则位于 `_redirects`、`.htaccess` 和 `nginx.conf`。

## 维护规则

- `index.html`、`tw/index.html`、`en/index.html` 和 `bo/index.html` 由 `scripts/generate-pages.js` 生成，不要只修改生成后的 HTML。
- 修改模板、公共资源或缓存策略时，先更新 `scripts/release-config.js`，再运行 `npm run generate`。
- `zangli.js` 和 `eclipse.js` 是历法与日月食核心。修改前先补充来源可追溯的正确性测试。
- 项目目前仍使用原生 JavaScript。TypeScript 7 迁移已评估，但需在历法正确性测试增强后单独进行。
- 历法黄金样本在 `tests/fixtures/zangli-golden.json`，每条必须附来源与页码；`npm run test:calendar` 单独运行历法测试。

## 文档入口

- [完整项目与维护指南](README_ENHANCED.md)
- [AI / 自动化代理接手说明](../AGENTS.md)
- [已确认的产品与工程决策](DECISIONS.md)
- [项目待办](TODO.md)
- [生产部署检查清单](DEPLOYMENT_CHECKLIST.md)
- [TypeScript 7 迁移评估](TYPESCRIPT_7_MIGRATION.md)
- [当前优化状态报告](OPTIMIZATION_REPORT.md)
- [历法核心审计（2026-10-26）](audits/CALENDAR_CORE_AUDIT_2026-10-26.md)
- [全站代码与新视觉方案综合评审（2026-12-01）](audits/PROJECT_REVIEW_2026-12-01.md)

## 数据口径

藏历对照来自《藏历、公历、农历对照百年历书（1951–2050）》。设备本地日期模式只决定查询哪个公历日，不会按用户所在地重新推算藏历天文参数。不同寺院、传承或历书的日期可能存在差异。节日按藏历真实月日标注：年度节日不落在闰月，重日只在第一天标注，缺日的节日提前一天（见 [D011](DECISIONS.md)）。日月食按北京时间日期归档，食甚时间已由力学时换算为世界时，实际可见性取决于所在地。

原项目：[stonelf/zangli](https://github.com/stonelf/zangli)。本仓库已永久分叉，不向上游提交 PR（见 [D025](DECISIONS.md)）。许可证见 [LICENSE.md](../LICENSE.md)。

## 访问统计

首页及年份页在打开后自动加载 GA4，不显示统计询问或同意入口，只在页脚用一行小字说明使用 GA4 及其 Cookie。仅正式域名启用；不发送具体查询日期或分享文字，广告相关设置保持关闭。发布前必须在 GA4 数据流关闭增强型衡量，详见 [统计维护说明](ANALYTICS.md)。
