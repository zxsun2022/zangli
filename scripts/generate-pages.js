const fs = require('fs');
const path = require('path');
const { siteNames, renderBrand, renderFavicons } = require('./brand');
const { ASSET_VERSION, YEAR_PAGES_LASTMOD } = require('./release-config');
const { analyticsNote } = require('./analytics-note');
// 页脚年份取自发布版本，不读系统时钟：否则跨年后重新生成的页面会与已提交的生成物不一致。
const RELEASE_YEAR = ASSET_VERSION.slice(0, 4);

const sourceRoot = path.resolve(__dirname, '..');
const outputRoot = process.argv[2] ? path.resolve(process.argv[2]) : sourceRoot;
const locales = {
	'zh-cn': {
		dir: '', lang: 'zh-CN', locale: 'zh_CN', name: siteNames.zh,
		title: `藏历查询｜今日藏历、公历藏历对照表与殊胜日 - ${siteNames.zh}`,
		description: '今天藏历几号？查今日藏历与每月殊胜日，公历藏历对照表涵盖 1951–2051 年，含藏历新年、萨嘎达瓦等节日、日月食与理发吉日，可离线使用、加入日历提醒。',
		eyebrow: '公历 ↔ 藏历 · 1951–2051', tagline: '今日藏历',
		basis: '日期口径', next: '下一殊胜日', today: '今天',
		annual: '年度殊胜日', reverse: '藏历反查', about: '计算口径',
		festival: '节日', multiplier: '功德增广日', eclipse: '日月食', haircut: '理发吉日', legend: [['annual', '年度大节'], ['merit', '每月殊胜'], ['eclipse', '日月食']], anomaly: ['重/缺', '重日 / 缺日'], contact: '联系我们',
		export: '下载本年 .ics', subscribe: '订阅 2026–2030（自动更新）',
		lunarMonth: '藏历月份', lunarDay: '藏历日', sourceTitle: '你正在查看的是什么历日？',
		installButton: '安装到桌面', installLead: '像 App 一样从桌面打开，离线也能查看。',
		settings: '设置', localBasis: '设备本地日期', beijingBasis: '北京时间日期', localHelp: '适合确认你所在地的“今天”对应哪一个历书日期。', beijingHelp: '与原始日月食归档及中国常用历日保持同一天。', close: '完成',
		share: '分享', copy: '复制信息', reminder: '添加提醒', prevMonth: '上一月', nextMonth: '下一月', prevYear: '上一年', nextYear: '下一年',
		week: ['周日','周一','周二','周三','周四','周五','周六'], changeBasis: '更改日期口径', includeRoutine: '含每月例行', addToCalendar: '添加到日历', aboutItems: [['数据来源', '藏历与公历的对照来自《藏历、公历、农历对照百年历书（1951–2050）》。不同寺院、传承或历书的日期可能不同。'], ['“今天”是哪一天', '按设备所在时区或北京时间确定“今天”对应的公历日，再查同一份历书；不会按所在地重新推算藏历。'], ['节日规则', '按藏历真实月日标注：年度节日不落在闰月，重日只在第一天标注，缺日的节日提前一天。'], ['日月食', '按北京时间日期归档；能否看到取决于所在地。']], noscript: '此日历需要启用 JavaScript 才能查询。', boBeta: ''
	},
	tw: {
		dir: 'tw', lang: 'zh-TW', locale: 'zh_TW', name: siteNames.tw,
		title: `藏曆查詢｜今日藏曆、公曆藏曆對照表與殊勝日 - ${siteNames.tw}`, description: '今天藏曆幾號？查今日藏曆與每月殊勝日，公曆藏曆對照表涵蓋 1951–2051 年，含藏曆新年、薩嘎達瓦等節日、日月食與理髮吉日，可離線使用、加入日曆提醒。',
		eyebrow: '公曆 ↔ 藏曆 · 1951–2051', tagline: '今日藏曆', basis: '日期口徑', next: '下一殊勝日', today: '今天', annual: '年度殊勝日', reverse: '藏曆反查', about: '計算口徑', festival: '節日', multiplier: '功德增廣日', eclipse: '日月食', haircut: '理髮吉日', legend: [['annual', '年度大節'], ['merit', '每月殊勝'], ['eclipse', '日月食']], anomaly: ['重/缺', '重日 / 缺日'], contact: '聯絡我們', export: '下載本年 .ics', subscribe: '訂閱 2026–2030（自動更新）', lunarMonth: '藏曆月份', lunarDay: '藏曆日', sourceTitle: '你正在查看的是什麼曆日？', installButton: '安裝到桌面', installLead: '像 App 一樣從桌面打開，離線也能查看。', settings: '設定', localBasis: '裝置本地日期', beijingBasis: '北京時間日期', localHelp: '適合確認你所在地的「今天」對應哪一個曆書日期。', beijingHelp: '與原始日月食歸檔及中國常用曆日保持同一天。', close: '完成', share: '分享', copy: '複製資訊', reminder: '添加提醒', prevMonth: '上一月', nextMonth: '下一月', prevYear: '上一年', nextYear: '下一年', week: ['週日','週一','週二','週三','週四','週五','週六'], changeBasis: '更改日期口徑', includeRoutine: '含每月例行', addToCalendar: '加入日曆', aboutItems: [['資料來源', '藏曆與公曆的對照來自《藏曆、公曆、農曆對照百年曆書（1951–2050）》。不同寺院、傳承或曆書的日期可能不同。'], ['「今天」是哪一天', '按裝置所在時區或北京時間確定「今天」對應的公曆日，再查同一份曆書；不會按所在地重新推算藏曆。'], ['節日規則', '按藏曆真實月日標註：年度節日不落在閏月，重日只在第一天標註，缺日的節日提前一天。'], ['日月食', '按北京時間日期歸檔；能否看到取決於所在地。']], noscript: '此日曆需要啟用 JavaScript 才能查詢。', boBeta: ''
	},
	en: {
		dir: 'en', lang: 'en', locale: 'en_US', name: siteNames.en,
		title: 'Tibetan Calendar 1951–2051 | Dates, observances and reminders', description: 'Gregorian–Tibetan date lookup for 1951–2051 with local-day context, observance lists, reverse lookup, calendar reminders and offline access.',
		eyebrow: 'Gregorian ↔ Tibetan · 1951–2051', tagline: 'Today’s Tibetan date', basis: 'Date basis', next: 'Next observance', today: 'Today', annual: 'Annual observances', reverse: 'Reverse lookup', about: 'Method & sources', festival: 'Observances', multiplier: 'Multiplier days', eclipse: 'Eclipses', haircut: 'Haircut days', legend: [['annual', 'Annual'], ['merit', 'Monthly'], ['eclipse', 'Eclipse']], anomaly: ['+/no', 'Repeat / skip'], contact: 'Contact', export: 'Download year .ics', subscribe: 'Subscribe 2026–2030 (auto-updates)', lunarMonth: 'Tibetan month', lunarDay: 'Tibetan day', sourceTitle: 'What date are you looking at?', installButton: 'Install app', installLead: 'Open it from your home screen like an app, even offline.', settings: 'Settings', localBasis: 'Device-local date', beijingBasis: 'Beijing date', localHelp: 'Useful when you want “today” to follow your current location.', beijingHelp: 'Keeps the day aligned with the source’s eclipse filing and common China date.', close: 'Done', share: 'Share', copy: 'Copy details', reminder: 'Add reminder', prevMonth: 'Previous month', nextMonth: 'Next month', prevYear: 'Previous year', nextYear: 'Next year', week: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], changeBasis: 'Change date basis', includeRoutine: 'Include monthly days', addToCalendar: 'Add to calendar', aboutItems: [['Source', 'The Tibetan–Gregorian crosswalk comes from the Tibetan, Gregorian and Chinese Lunar Calendar Comparison (1951–2050). Monasteries, traditions and other calendars may differ.'], ['Which day is “today”', 'Your device time zone or Beijing time decides which Gregorian day is “today”, which is then looked up in the same source. Tibetan dates are not recalculated for your location.'], ['Observances', 'They follow the actual Tibetan month and day: annual observances never fall in a leap month, a repeated day carries its observance on the first occurrence, and an observance on a skipped day moves one day earlier.'], ['Eclipses', 'Filed by Beijing date; whether you can see one depends on where you are.']], noscript: 'JavaScript is required to use this calendar.', boBeta: ''
	},
	bo: {
		dir: 'bo', lang: 'bo', locale: 'bo', name: 'བོད་ཀྱི་ལོ་ཐོ།',
		robots: 'noindex, follow',
		title: 'བོད་ཀྱི་ལོ་ཐོ། 1951–2051', description: 'བོད་ཟླ་དང་སྤྱི་ལོའི་ཚེས་གྲངས་བལྟ་བ།',
		eyebrow: 'སྤྱི་ལོ། ↔ བོད་ཟླ། · 1951–2051', tagline: 'དེ་རིང་གི་ཚེས་གྲངས།', basis: 'ཚེས་གྲངས་ཀྱི་གཞི།', next: 'དུས་ཆེན་རྗེས་མ།', today: 'དེ་རིང་།', annual: 'ལོ་འཁོར་དུས་ཆེན།', reverse: 'བོད་ཟླ་འཚོལ་བ།', about: 'རྩིས་སྟངས།', festival: 'དུས་ཆེན།', multiplier: 'དགེ་བ་འཕེལ་བའི་ཉིན།', eclipse: 'ཉི་ཟླ་འཛིན་པ།', haircut: 'Haircut days', legend: [['annual', 'ལོ་འཁོར་དུས་ཆེན།'], ['merit', 'དུས་ཆེན།'], ['eclipse', 'ཉི་ཟླ་འཛིན་པ།']], anomaly: ['ལྷག/ཆད', 'ཚེས་ལྷག / ཚེས་ཆད'], contact: 'Contact', export: 'Download year .ics', subscribe: 'Subscribe 2026–2030 (auto-updates)', lunarMonth: 'བོད་ཟླ།', lunarDay: 'ཚེས།', sourceTitle: 'ཚེས་གྲངས་ཀྱི་གཞི།', installButton: 'Install', installLead: 'Open it from your home screen like an app, even offline.', settings: 'སྒྲིག་འགོད།', localBasis: 'ས་གནས་དུས་ཚོད།', beijingBasis: 'པེ་ཅིང་དུས་ཚོད།', localHelp: 'Follows the device-local Gregorian day.', beijingHelp: 'Follows the Beijing Gregorian day used for eclipse filing.', close: 'འགྲུབ།', share: 'མཉམ་སྤྱོད།', copy: 'འདྲ་བཤུས།', reminder: 'དྲན་སྐུལ།', prevMonth: 'ཟླ་སྔོན་མ།', nextMonth: 'ཟླ་རྗེས་མ།', prevYear: 'ལོ་སྔོན་མ།', nextYear: 'ལོ་རྗེས་མ།', week: ['ཉི་མ།','ཟླ་བ།','མིག་དམར།','ལྷག་པ།','ཕུར་བུ།','པ་སངས།','སྤེན་པ།'], changeBasis: 'Change date basis', includeRoutine: 'Include monthly days', addToCalendar: 'Add to calendar', aboutItems: [['Source', 'The Tibetan–Gregorian crosswalk comes from the Tibetan, Gregorian and Chinese Lunar Calendar Comparison (1951–2050). Monasteries, traditions and other calendars may differ.'], ['Which day is “today”', 'Your device time zone or Beijing time decides which Gregorian day is “today”, which is then looked up in the same source. Tibetan dates are not recalculated for your location.'], ['Observances', 'They follow the actual Tibetan month and day: annual observances never fall in a leap month, a repeated day carries its observance on the first occurrence, and an observance on a skipped day moves one day earlier.'], ['Eclipses', 'Filed by Beijing date; whether you can see one depends on where you are.']], noscript: 'JavaScript is required.', boBeta: '<span class="beta-badge">Beta</span>'
	}
};

const svg = paths => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
// 未知路径的 404 页。托管平台取离请求路径最近的 404.html，所以每个语言目录各放一份，错链不会丢失语言上下文。
const notFound = {
	'zh-cn': { title: '找不到这个页面', text: '链接可能已失效，或地址输入有误。', home: '返回今日藏历' },
	tw: { title: '找不到這個頁面', text: '連結可能已失效，或網址輸入有誤。', home: '返回今日藏曆' },
	en: { title: 'Page not found', text: 'The link may be out of date, or the address may be mistyped.', home: 'Back to today’s Tibetan date' },
	bo: { title: 'Page not found', text: 'The link may be out of date, or the address may be mistyped.', home: 'དེ་རིང་གི་ཚེས་གྲངས།' }
};
const publicLanguages = [['zh-cn', '/', '简体'], ['tw', '/tw/', '繁體'], ['en', '/en/', 'English']];

// 不加载任何脚本：404 页不注册 Service Worker，也不参与语言跳转。
function renderNotFound(locale, s) {
	const prefix = s.dir ? `/${s.dir}/` : '/';
	const text = notFound[locale];
	// 只有根目录的 404 列出其他语言：它接住所有不带语言前缀的错链，读者未必看得懂简体。
	// 语言目录下的 404 不链接回根地址，因为根地址会按浏览器语言再跳走。
	const otherLanguages = locale === 'zh-cn'
		? `<p class="not-found-languages">${publicLanguages.filter(([value]) => value !== locale).map(([, href, label]) => `<a href="${href}">${label}</a>`).join('')}</p>`
		: '';
	return `<!DOCTYPE html>
<html lang="${s.lang}">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
	<meta name="robots" content="noindex, follow">
	<meta name="theme-color" content="#8f2f2c">
	${renderFavicons()}
	<title>${text.title} · ${s.name}</title>
	<link rel="stylesheet" href="/css/style.css?v=${ASSET_VERSION}">
</head>
<body>
	<div class="site-shell">
		<header class="site-header">${renderBrand(prefix, s.name, s.boBeta)}</header>
		<main class="not-found"><h1>${text.title}</h1><p>${text.text}</p><a class="primary-button" href="${prefix}">${text.home}</a>${otherLanguages}</main>
	</div>
</body></html>
`;
}

// 指向年份对照表页（D022）。页面只在构建时生成到 dist/，年份取发布版本，不读系统时钟；
// 年度殊胜日面板里的链接由 app.js 随所选年份更新。
// 联系邮箱：Cloudflare Email Routing 转发到项目负责人的个人邮箱。
const CONTACT_EMAIL = 'hello@zangli.org';
const yearTableLabels = {
	'zh-cn': year => `${year} 藏历对照表`,
	tw: year => `${year} 藏曆對照表`,
	en: year => `Tibetan calendar ${year}`
};

// 只给读屏器和键盘用户的标签，同样要跟随页面语言。
const accessibleLabels = {
	'zh-cn': { skip: '跳到月历', language: '语言', theme: '切换深色模式', tools: '更多工具', year: '年份', month: '月份', picker: '选择年月', prevYears: '前 12 年', nextYears: '后 12 年' },
	tw: { skip: '跳到月曆', language: '語言', theme: '切換深色模式', tools: '更多工具', year: '年份', month: '月份', picker: '選擇年月', prevYears: '前 12 年', nextYears: '後 12 年' },
	en: { skip: 'Skip to calendar', language: 'Language', theme: 'Toggle dark mode', tools: 'Calendar tools', year: 'Year', month: 'Month', picker: 'Choose month and year', prevYears: 'Previous 12 years', nextYears: 'Next 12 years' },
	bo: { skip: 'Skip to calendar', language: 'Language', theme: 'Toggle dark mode', tools: 'Calendar tools', year: 'Year', month: 'Month', picker: 'Choose month and year', prevYears: 'Previous 12 years', nextYears: 'Next 12 years' }
};

const icons = {
	left: svg('<path d="m14.5 6-6 6 6 6"/>'),
	right: svg('<path d="m9.5 6 6 6-6 6"/>'),
	down: svg('<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>'),
	doubleLeft: svg('<path d="m12 6-6 6 6 6M18 6l-6 6 6 6"/>'),
	doubleRight: svg('<path d="m6 6 6 6-6 6M12 6l6 6-6 6"/>'),
	close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
	share: svg('<path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>'),
	theme: svg('<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>')
};

function render(locale, s) {
	const prefix = s.dir ? `/${s.dir}/` : '/';
	const hiddenCurrentLanguage = locale === 'bo' ? '<option value="bo" selected hidden>བོད་ཡིག</option>' : '';
	const languageOptions = hiddenCurrentLanguage + [['zh-cn','简体'],['tw','繁體'],['en','English']]
		.map(([value, label]) => `<option value="${value}"${value === locale ? ' selected' : ''}>${label}</option>`).join('');
	const monthOrdinals = ['正','二','三','四','五','六','七','八','九','十','十一','十二'];
	const a = accessibleLabels[locale];
	const traditionalMonths = locale === 'tw'
		? ['神變','苦行','具香','薩嘎','作淨','明淨','具醉','具賢','天降','持眾','莊嚴','滿意']
		: ['神变','苦行','具香','萨嘎','作净','明净','具醉','具贤','天降','持众','庄严','满意'];
	const dayNames = ['初一','初二','初三','初四','初五','初六','初七','初八','初九','初十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'];
	const tibetanDigits = value => String(value).replace(/\d/g, digit => '༠༡༢༣༤༥༦༧༨༩'[Number(digit)]);
	const monthOptions = Array.from({length: 12}, (_, i) => {
		const value = i + 1;
		const label = locale === 'zh-cn' || locale === 'tw' ? `${monthOrdinals[i]}月（${traditionalMonths[i]}月）`
			: locale === 'bo' ? `ཟླ་ ${tibetanDigits(value)}` : value;
		return `<option value="${value}">${label}</option>`;
	}).join('');
	const dayOptions = Array.from({length: 30}, (_, i) => {
		const value = i + 1;
		const label = locale === 'zh-cn' || locale === 'tw' ? dayNames[i]
			: locale === 'bo' ? `ཚེས་ ${tibetanDigits(value)}` : value;
		return `<option value="${value}">${label}</option>`;
	}).join('');
	return `<!DOCTYPE html>
<html lang="${s.lang}">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
	<meta name="description" content="${s.description}">
	<meta name="author" content="Stone Huang">
	<meta name="robots" content="${s.robots || 'index, follow'}">
	<meta name="theme-color" content="#8f2f2c">
	<link rel="canonical" href="https://zangli.org${prefix}">
	<meta property="og:title" content="${s.title}"><meta property="og:description" content="${s.description}"><meta property="og:type" content="website"><meta property="og:site_name" content="${s.name}"><meta property="og:url" content="https://zangli.org${prefix}"><meta property="og:image" content="https://zangli.org/icons/og-card.png?v=${ASSET_VERSION}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="${s.locale}">
	<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${s.title}"><meta name="twitter:description" content="${s.description}"><meta name="twitter:image" content="https://zangli.org/icons/og-card.png?v=${ASSET_VERSION}">
	${renderFavicons()}<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${ASSET_VERSION}"><link rel="manifest" href="${prefix}manifest.json?v=${ASSET_VERSION}">
	<title>${s.title}</title>
	<link rel="alternate" hreflang="zh-CN" href="https://zangli.org/"><link rel="alternate" hreflang="zh-TW" href="https://zangli.org/tw/"><link rel="alternate" hreflang="en" href="https://zangli.org/en/"><link rel="alternate" hreflang="x-default" href="https://zangli.org/en/">
	${locale === 'zh-cn' ? `<script type="application/ld+json">${JSON.stringify({
		'@context': 'https://schema.org', '@type': 'WebSite', url: 'https://zangli.org/',
		name: s.name, alternateName: [siteNames.en, siteNames.tw, 'zangli.org']
	})}</script>
	` : ''}<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebApplication","name":"${s.name}","url":"https://zangli.org${prefix}","description":"${s.description}","applicationCategory":"Calendar","operatingSystem":"All","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},"inLanguage":"${s.lang}"}</script>
	<link rel="stylesheet" href="/css/style.css?v=${ASSET_VERSION}">
	<script src="/js/langDetect.js?v=${ASSET_VERSION}"></script>
	<script defer src="/js/analytics.js?v=${ASSET_VERSION}"></script>
	<script defer src="/js/i18n-data.js?v=${ASSET_VERSION}"></script><script defer src="/js/i18n.js?v=${ASSET_VERSION}"></script><script defer src="/zangli.js?v=${ASSET_VERSION}"></script><script defer src="/eclipse.js?v=${ASSET_VERSION}"></script><script defer src="/js/app.js?v=${ASSET_VERSION}"></script>
</head>
<body>
	<a class="skip-link" href="#calendarWorkspace">${a.skip}</a>
	<div class="site-shell">
		<header class="site-header">${renderBrand(prefix, s.name, s.boBeta)}<div class="header-actions"><label class="sr-only" for="languageSelect">${a.language}</label><select id="languageSelect" class="quiet-select">${languageOptions}</select><button id="themeButton" class="icon-button" type="button" aria-label="${a.theme}">${icons.theme}</button></div></header>
		<main>
			<section class="hero" aria-labelledby="pageTitle"><h1 id="pageTitle" class="sr-only">${s.title}</h1><div id="selectedDay" class="today-card"><p class="today-line"><span class="section-kicker">${s.today}</span><span id="todayGregorian">—</span><button id="basisLabel" class="basis-trigger" type="button" aria-haspopup="dialog" data-open-settings>—</button></p><div id="selectedDayContent" aria-live="polite"></div></div><article id="nextSpecialDay" class="next-card" aria-live="polite"><p class="section-kicker">${s.next}</p><div class="skeleton-line"></div></article></section>
			<section id="calendarWorkspace" class="calendar-workspace" aria-labelledby="monthTitle"><div class="calendar-toolbar"><div class="calendar-heading"><h2 class="period-heading"><button id="periodButton" class="period-button" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="periodPicker" title="${a.picker}"><span id="monthTitle">—</span>${icons.down}</button></h2><span id="monthSpan" class="month-span"></span></div><select id="year" hidden aria-label="${a.year}"></select><select id="month" hidden aria-label="${a.month}"></select><div class="period-controls"><button id="prevYearButton" class="step-button year-step" type="button" aria-label="${s.prevYear}" title="${s.prevYear}">${icons.doubleLeft}</button><button id="prevMonthButton" class="step-button" type="button" aria-label="${s.prevMonth}" title="${s.prevMonth}">${icons.left}</button><button id="todayButton" class="today-button" type="button">${s.today}</button><button id="nextMonthButton" class="step-button" type="button" aria-label="${s.nextMonth}" title="${s.nextMonth}">${icons.right}</button><button id="nextYearButton" class="step-button year-step" type="button" aria-label="${s.nextYear}" title="${s.nextYear}">${icons.doubleRight}</button></div></div><div class="calendar-scroll"><table class="calendar-table" role="grid" aria-labelledby="monthTitle"><thead><tr>${s.week.map(day => `<th scope="col">${day}</th>`).join('')}</tr></thead><tbody></tbody></table></div><div class="calendar-legend"><p class="legend-keys">${s.legend.map(([kind, label]) => `<span><i class="mark-${kind}"></i>${label}</span>`).join('')}<span><i class="legend-anomaly">${s.anomaly[0]}</i>${s.anomaly[1]}</span></p><button id="haircutToggle" class="haircut-toggle" type="button" aria-pressed="false"><i class="haircut-marker"></i>${s.haircut}</button></div></section>
			<section class="tools" aria-label="${a.tools}">
				<div class="tool-item"><button class="tool-tab" id="annualTab" type="button" aria-expanded="false" aria-controls="annualPanel" data-panel="annualPanel">${s.annual}</button><div id="annualPanel" class="tool-panel" role="region" aria-labelledby="annualTab" hidden><div class="panel-toolbar"><div class="year-stepper"><button id="annualPrevYear" class="step-button" type="button" aria-label="${s.prevYear}" title="${s.prevYear}">${icons.left}</button><strong id="annualYear" aria-live="polite">—</strong><button id="annualNextYear" class="step-button" type="button" aria-label="${s.nextYear}" title="${s.nextYear}">${icons.right}</button></div><label class="check-field"><input id="annualRoutine" type="checkbox"><span>${s.includeRoutine}</span></label><details class="calendar-menu"><summary class="secondary-button">${s.addToCalendar}</summary><div class="calendar-menu-items"><a href="webcal://zangli.org/calendar/zangli-special-days.ics">${s.subscribe}</a><button id="exportYearButton" type="button">${s.export}</button></div></details></div><ol id="annualList" class="event-list"></ol>${locale === 'bo' ? '' : `<p class="annual-table-link"><a id="annualTableLink" href="${prefix}${RELEASE_YEAR}/">${yearTableLabels[locale](RELEASE_YEAR)}</a></p>`}</div></div>
				<div class="tool-item"><button class="tool-tab" id="reverseTab" type="button" aria-expanded="false" aria-controls="reversePanel" data-panel="reversePanel">${s.reverse}</button><div id="reversePanel" class="tool-panel" role="region" aria-labelledby="reverseTab" hidden><form id="reverseForm" class="reverse-form"><label>${s.lunarMonth}<select id="reverseMonth">${monthOptions}</select></label><label>${s.lunarDay}<select id="reverseDay">${dayOptions}</select></label></form><ol id="reverseResults" class="event-list reverse-results" aria-live="polite"></ol></div></div>
				<div class="tool-item"><button class="tool-tab" id="aboutTab" type="button" aria-expanded="false" aria-controls="aboutPanel" data-panel="aboutPanel">${s.about}</button><div id="aboutPanel" class="tool-panel" role="region" aria-labelledby="aboutTab" hidden><h2>${s.sourceTitle}</h2><dl class="about-list">${s.aboutItems.map(([term, text], index) => `<div><dt>${term}</dt><dd>${text}${index === 1 ? ` <button class="link-button" type="button" data-open-settings>${s.changeBasis}</button>` : ''}</dd></div>`).join('')}</dl><p class="source-links"><a href="https://github.com/zxsun2022/zangli" target="_blank" rel="noopener noreferrer">GitHub</a> (${locale === 'zh-cn' || locale === 'tw' ? '源自 ' : 'forked from '}<a href="https://github.com/stonelf/zangli" target="_blank" rel="noopener noreferrer">stonelf/zangli</a>) · <a href="https://eclipse.gsfc.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA Eclipse Web Site</a></p></div></div>
			</section>
			<noscript><p class="noscript">${s.noscript}${locale === 'bo' ? '' : ` <a href="${prefix}${RELEASE_YEAR}/">${yearTableLabels[locale](RELEASE_YEAR)}</a> · <a href="/data/index.json">JSON</a>`}</p></noscript>
		</main><footer><p>© ${RELEASE_YEAR} ${s.name} · 1951–2051</p><p class="footer-links">${locale === 'bo' ? '' : `<a id="footerTableLink" href="${prefix}${RELEASE_YEAR}/">${yearTableLabels[locale](RELEASE_YEAR)}</a>`}<button id="installButton" class="link-button" type="button" hidden>${s.installButton}</button><a href="mailto:${CONTACT_EMAIL}" title="${CONTACT_EMAIL}">${s.contact}</a></p>${analyticsNote(locale)}</footer>
	</div>
	<dialog id="detailDialog" aria-labelledby="detailTitle"><div class="dialog-header"><button id="shareButton" class="icon-button" type="button" aria-label="${s.share}" title="${s.share}">${icons.share}</button><button id="closeDetailButton" class="icon-button" type="button" aria-label="${s.close}" title="${s.close}">${icons.close}</button></div><div id="detailContent"></div><div class="dialog-footer"><button id="copyButton" class="secondary-button" type="button">${s.copy}</button><button id="reminderButton" class="primary-button" type="button">${s.reminder}</button></div></dialog>
	<dialog id="periodPicker" class="period-picker" aria-labelledby="pickerTitle"><h2 id="pickerTitle" class="sr-only">${a.picker}</h2><div class="picker-head"><button id="pickerPrev" class="step-button" type="button" aria-label="${a.prevYears}" title="${a.prevYears}">${icons.left}</button><span id="pickerRange"></span><button id="pickerNext" class="step-button" type="button" aria-label="${a.nextYears}" title="${a.nextYears}">${icons.right}</button></div><div id="pickerYears" class="picker-grid" role="group" aria-label="${a.year}"></div><div class="picker-divider"></div><div id="pickerMonths" class="picker-grid" role="group" aria-label="${a.month}"></div></dialog>
	<dialog id="settingsDialog" class="settings-dialog"><form method="dialog"><div class="dialog-title-row"><h2>${s.basis}</h2><button class="icon-button" value="cancel" aria-label="${s.close}">${icons.close}</button></div><div id="dateDiscrepancy" class="settings-date-notice" role="status" hidden></div><fieldset><label class="choice-card"><input type="radio" name="dateBasis" value="local"><span><strong>${s.localBasis}</strong><small>${s.localHelp}</small></span></label><label class="choice-card"><input type="radio" name="dateBasis" value="beijing"><span><strong>${s.beijingBasis}</strong><small>${s.beijingHelp}</small></span></label></fieldset><button class="primary-button dialog-done" value="default">${s.close}</button></form></dialog>
	<dialog id="installDialog" class="settings-dialog install-dialog" aria-labelledby="installTitle"><form method="dialog"><div class="dialog-title-row"><h2 id="installTitle">${s.installButton}</h2><button class="icon-button" value="cancel" aria-label="${s.close}">${icons.close}</button></div><p class="install-lead">${s.installLead}</p><ol id="installSteps" class="install-steps"></ol><button class="primary-button dialog-done" value="default">${s.close}</button></form></dialog>
</body></html>`;
}

for (const [locale, strings] of Object.entries(locales)) {
	const targetDir = path.join(outputRoot, strings.dir);
	fs.mkdirSync(targetDir, { recursive: true });
	fs.writeFileSync(path.join(targetDir, 'index.html'), render(locale, strings));
	fs.writeFileSync(path.join(targetDir, '404.html'), renderNotFound(locale, strings));
}

// sitemap 只列公开语言入口；首页跟发布版本日期，静态年份表跟历法/模板修订日期。
const releaseDate = `${ASSET_VERSION.slice(0, 4)}-${ASSET_VERSION.slice(4, 6)}-${ASSET_VERSION.slice(6, 8)}`;
const sitemapEntries = [
	['/', releaseDate, '1.0'],
	['/tw/', releaseDate, '0.9'],
	['/en/', releaseDate, '0.9'],
	...['', 'tw/', 'en/'].flatMap(dir => Array.from({ length: 101 }, (_, index) => [`/${dir}${1951 + index}/`, YEAR_PAGES_LASTMOD, '0.6']))
];
fs.writeFileSync(path.join(outputRoot, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries.map(([route, lastmod, priority]) => `  <url><loc>https://zangli.org${route}</loc><lastmod>${lastmod}</lastmod><priority>${priority}</priority></url>`).join('\n')}
</urlset>
`);

for (const relativePath of ['widget/index.html', 'sw.js']) {
	const sourceFile = path.join(sourceRoot, relativePath);
	const targetFile = path.join(outputRoot, relativePath);
	let source = fs.readFileSync(sourceFile, 'utf8').replace(/\?v=\d{8}-\d+/g, `?v=${ASSET_VERSION}`);
	if (relativePath === 'sw.js') source = source.replace(/const CACHE_NAME = '[^']+';/, `const CACHE_NAME = 'zangli-${ASSET_VERSION}';`);
	fs.mkdirSync(path.dirname(targetFile), { recursive: true });
	fs.writeFileSync(targetFile, source);
}
