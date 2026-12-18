// 年份对照表页（D022）：为简体、繁体、英文各生成 1951–2051 年的静态页面，内容直接写在 HTML 里，
// 搜索引擎和不执行 JavaScript 的读者都能读到。只在 `npm run build` 时生成到发布目录，不提交进仓库。
// 与其他生成器一样不读系统时钟：结果只取决于源码和 ASSET_VERSION。
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { siteNames, renderBrand, renderFavicons } = require('./brand');
const { ASSET_VERSION } = require('./release-config');
const { analyticsNote } = require('./analytics-note');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const RELEASE_YEAR = ASSET_VERSION.slice(0, 4);
const FIRST_YEAR = 1951;
const LAST_YEAR = 2051;
// 常见问题里回答日期的节日，按一年中的先后。
const FAQ_IDS = ['losar', 'chotrul', 'saka-dawa', 'chokhor', 'lhabab', 'ganden-ngamcho'];
const ANNUAL_IDS = new Set(['losar', 'chotrul', 'buddha-birth', 'saka-dawa', 'chokhor', 'buddha-conception', 'lhabab', 'ganden-ngamcho']);

const DATA_LICENSE = 'https://creativecommons.org/licenses/by/4.0/';
const CONTACT_EMAIL = 'hello@zangli.org';
const locales = {
	'zh-cn': {
		dir: '', lang: 'zh-CN', intl: 'zh-CN', ogLocale: 'zh_CN', name: siteNames.zh, languageLabel: '语言',
		title: year => `${year} 藏历对照表｜公历藏历逐日对照、殊胜日与节日 - ${siteNames.zh}`,
		heading: year => `${year} 藏历对照表`,
		description: (year, losar, saka) => `${year} 年公历与藏历逐日对照表${losar ? `，藏历新年 ${losar}` : ''}${saka ? `，萨嘎达瓦 ${saka}` : ''}。含每月殊胜日、日月食、理发吉日与飞幡日，可打印或存为 PDF。`,
		lead: (year, tibetanYears, losar) => `${year} 年对应藏历${tibetanYears.join('、')}${losar ? `，藏历新年是 ${losar}` : ''}。`,
		tibetanYear: label => `${label}年`,
		highlights: '年度节日与日月食', days: '全年月历', source: '资料来源与口径', otherYears: '其他年份',
		week: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'], monthDays: '当月殊胜日', prev: '上一年', next: '下一年', openCalendar: '在月历中查看',
		download: '下载 2027 年月历 PDF', print: '打印或存为 PDF', skip: '跳到全年月历', months: '月份',
		legend: { festival: '节日', multiplier: '功德增广日', eclipse: '日月食', haircut: '理发吉日', flagAvoid: '飞幡日', repeated: ['重', '重日'], skipped: ['缺', '前一日缺'] },
		monthCaption: (year, month) => `${year} 年 ${month} 月`,
		monthParts: (year, month) => [`${year} 年`, `${month} 月`],
		repeated: '重日', skipped: day => `缺${day}`, shifted: '缺日提前',
		tibetanMonths: list => `藏历 ${list.join(' · ')}`,
		noHighlights: '这一年在支持范围内没有年度节日或日月食。',
		faq: '常见问题', faqAlias: { 'saka-dawa': '萨嘎达瓦节' }, sourceBook: '藏历、公历、农历对照百年历书（1951–2050）',
		faqYear: year => `${year} 年是藏历什么年？`,
		faqYearAnswer: (before, after, start, losar) => losar === start ? `${start}藏历新年之前是藏历${before}，从藏历新年起是${after}。` : `${start}之前是藏历${before}，从${start}（正月初二）起是${after}。这一年正月初一是缺日，藏历新年按缺日规则提前一天，在${losar}（十二月三十）。`,
		faqYearSingle: (year, label) => `${year} 年在支持范围内都属于藏历${label}。`,
		faqDate: (year, name) => `${year} 年${name}是哪一天？`,
		faqDateAnswer: item => `${item.gregorian}（${item.weekday}），藏历${item.tibetan}${item.shifted ? '（原日为缺日，提前一天）' : ''}。`,
		datasetName: year => `${year} 年公历藏历逐日对照数据`,
		datasetDescription: year => `${year} 年每一天的公历与藏历对照（藏历年、月、日，闰月、重日与缺日），以及殊胜日、年度节日、日月食、理发吉日与飞幡日，JSON 格式。依据《藏历、公历、农历对照百年历书（1951–2050）》。`,
		partial: { 1951: '对照从 1951 年 1 月 8 日开始。', 2051: '对照到 2051 年 2 月 11 日为止。' },
		licenseText: `逐日数据（<a href="/data/index.json">JSON</a>）按 <a href="${DATA_LICENSE}" rel="license">CC BY 4.0</a> 许可提供，转载请注明来自 zangli.org。`,
		contactText: `发现日期与你手上的历书不同，或有其他建议，欢迎来信：<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>。`,
		sourceText: '藏历对照来自《藏历、公历、农历对照百年历书（1951–2050）》。不同寺院、传承或历书的日期可能不同。节日按藏历真实月日标注：年度节日不落在闰月，重日只在第一天标注，缺日的节日提前一天。理发吉日与飞幡日按藏历日期推算，缺日不提前。日月食按北京时间日期归档。'
	},
	tw: {
		dir: 'tw', lang: 'zh-TW', intl: 'zh-TW', ogLocale: 'zh_TW', name: siteNames.tw, languageLabel: '語言',
		title: year => `${year} 藏曆對照表｜公曆藏曆逐日對照、殊勝日與節日 - ${siteNames.tw}`,
		heading: year => `${year} 藏曆對照表`,
		description: (year, losar, saka) => `${year} 年公曆與藏曆逐日對照表${losar ? `，藏曆新年 ${losar}` : ''}${saka ? `，薩嘎達瓦 ${saka}` : ''}。含每月殊勝日、日月食、理髮吉日與飛幡日，可列印或存成 PDF。`,
		lead: (year, tibetanYears, losar) => `${year} 年對應藏曆${tibetanYears.join('、')}${losar ? `，藏曆新年是 ${losar}` : ''}。`,
		tibetanYear: label => `${label}年`,
		highlights: '年度節日與日月食', days: '全年月曆', source: '資料來源與口徑', otherYears: '其他年份',
		week: ['週日', '週一', '週二', '週三', '週四', '週五', '週六'], monthDays: '當月殊勝日', prev: '上一年', next: '下一年', openCalendar: '在月曆中查看',
		download: '下載 2027 年月曆 PDF（簡體）', print: '列印或存成 PDF', skip: '跳到全年月曆', months: '月份',
		legend: { festival: '節日', multiplier: '功德增廣日', eclipse: '日月食', haircut: '理髮吉日', flagAvoid: '飛幡日', repeated: ['重', '重日'], skipped: ['缺', '前一日缺'] },
		monthCaption: (year, month) => `${year} 年 ${month} 月`,
		monthParts: (year, month) => [`${year} 年`, `${month} 月`],
		repeated: '重日', skipped: day => `缺${day}`, shifted: '缺日提前',
		tibetanMonths: list => `藏曆 ${list.join(' · ')}`,
		noHighlights: '這一年在支援範圍內沒有年度節日或日月食。',
		faq: '常見問題', faqAlias: { 'saka-dawa': '薩嘎達瓦節' }, sourceBook: '藏曆、公曆、農曆對照百年曆書（1951–2050）',
		faqYear: year => `${year} 年是藏曆什麼年？`,
		faqYearAnswer: (before, after, start, losar) => losar === start ? `${start}藏曆新年之前是藏曆${before}，從藏曆新年起是${after}。` : `${start}之前是藏曆${before}，從${start}（正月初二）起是${after}。這一年正月初一是缺日，藏曆新年按缺日規則提前一天，在${losar}（十二月三十）。`,
		faqYearSingle: (year, label) => `${year} 年在支援範圍內都屬於藏曆${label}。`,
		faqDate: (year, name) => `${year} 年${name}是哪一天？`,
		faqDateAnswer: item => `${item.gregorian}（${item.weekday}），藏曆${item.tibetan}${item.shifted ? '（原日為缺日，提前一天）' : ''}。`,
		datasetName: year => `${year} 年公曆藏曆逐日對照資料`,
		datasetDescription: year => `${year} 年每一天的公曆與藏曆對照（藏曆年、月、日，閏月、重日與缺日），以及殊勝日、年度節日、日月食、理髮吉日與飛幡日，JSON 格式。依據《藏曆、公曆、農曆對照百年曆書（1951–2050）》。`,
		partial: { 1951: '對照從 1951 年 1 月 8 日開始。', 2051: '對照到 2051 年 2 月 11 日為止。' },
		licenseText: `逐日資料（<a href="/data/index.json">JSON</a>）按 <a href="${DATA_LICENSE}" rel="license">CC BY 4.0</a> 授權提供，轉載請註明來自 zangli.org。`,
		contactText: `發現日期與你手上的曆書不同，或有其他建議，歡迎來信：<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>。`,
		sourceText: '藏曆對照來自《藏曆、公曆、農曆對照百年曆書（1951–2050）》。不同寺院、傳承或曆書的日期可能不同。節日按藏曆真實月日標註：年度節日不落在閏月，重日只在第一天標註，缺日的節日提前一天。理髮吉日與飛幡日按藏曆日期推算，缺日不提前。日月食按北京時間日期歸檔。'
	},
	en: {
		dir: 'en', lang: 'en', intl: 'en-CA', ogLocale: 'en_US', name: siteNames.en, languageLabel: 'Language',
		title: year => `Tibetan Calendar ${year}: Gregorian–Tibetan dates, Losar and holy days`,
		heading: year => `Tibetan Calendar ${year}`,
		description: (year, losar, saka) => `Day-by-day Gregorian–Tibetan calendar for ${year}${losar ? `: Losar on ${losar}` : ''}${saka ? `, Saka Dawa on ${saka}` : ''}. Monthly holy days, eclipses, hair-cutting days and prayer-flag days. Printable.`,
		lead: (year, tibetanYears, losar) => `${year} spans the Tibetan ${tibetanYears.join(' and ')} years${losar ? `; Losar (Tibetan New Year) falls on ${losar}` : ''}.`,
		tibetanYear: label => label,
		highlights: 'Major observances and eclipses', days: 'Month by month', source: 'Source and method', otherYears: 'Other years',
		week: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], monthDays: 'Holy days this month', prev: 'Previous year', next: 'Next year', openCalendar: 'Open in calendar',
		download: 'Download 2027 PDF (Simplified Chinese)', print: 'Print or save as PDF', skip: 'Skip to the monthly calendars', months: 'Months',
		legend: { festival: 'Observances', multiplier: 'Multiplier days', eclipse: 'Eclipses', haircut: 'Hair-cutting day', flagAvoid: 'No prayer flags', repeated: ['+', 'repeated day'], skipped: ['−', 'previous day skipped'] },
		monthCaption: (year, month) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1))),
		monthParts: (year, month) => [String(year), new Intl.DateTimeFormat('en-CA', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)))],
		repeated: 'repeated day', skipped: day => `day ${day} skipped`, shifted: 'moved for a skipped day',
		tibetanMonths: list => `Tibetan ${list.join(' · ')}`,
		noHighlights: 'No major observances or eclipses fall in the supported range this year.',
		faq: 'Questions', faqAlias: {}, sourceBook: 'Tibetan, Gregorian and Chinese Lunar Calendar Comparison (1951–2050)',
		faqYear: year => `Which Tibetan year is ${year}?`,
		faqYearAnswer: (before, after, start, losar) => losar === start ? `Until Losar on ${start} it is the Tibetan ${before} year; from Losar it is the ${after} year.` : `Until ${start} it is the Tibetan ${before} year; from ${start} (day 2 of month 1) it is the ${after} year. Day 1 of month 1 is skipped that year, so Losar is observed one day early, on ${losar} (day 30 of month 12).`,
		faqYearSingle: (year, label) => `The supported part of ${year} falls in the Tibetan ${label} year.`,
		faqDate: (year, name) => `When is ${name} in ${year}?`,
		faqDateAnswer: item => `${item.weekday}, ${item.gregorian} (Tibetan ${item.tibetan.replace(' · ', ', ').toLowerCase()}${item.shifted ? '; observed one day early because its own day is skipped' : ''}).`,
		datasetName: year => `Gregorian–Tibetan calendar data for ${year}`,
		datasetDescription: year => `Every day of ${year} with its Tibetan year, month and day (including leap months, repeated and skipped days), holy days, annual festivals, eclipses, hair-cutting days and no-prayer-flag days, as JSON. Based on the published Tibetan, Gregorian and Chinese Lunar Calendar Comparison (1951–2050).`,
		partial: { 1951: 'The crosswalk starts on 8 January 1951.', 2051: 'The crosswalk ends on 11 February 2051.' },
		licenseText: `The day-by-day data (<a href="/data/index.json">JSON</a>) is available under <a href="${DATA_LICENSE}" rel="license">CC BY 4.0</a>; please credit zangli.org.`,
		contactText: `If a date differs from your own calendar, or you have other feedback, write to <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.`,
		sourceText: 'Dates follow the published Tibetan, Gregorian and Chinese Lunar Calendar Comparison (1951–2050). Dates can differ across monasteries, traditions and published calendars. Observances follow the actual Tibetan month and day: annual observances never fall in a leap month, a repeated day carries its observance on the first occurrence, and an observance on a skipped day moves one day earlier. Hair-cutting and prayer-flag days follow the Tibetan date and are not moved for skipped days. Eclipses are filed by Beijing date.'
	}
};

const ELEMENTS_EN = ['Iron', 'Water', 'Wood', 'Fire', 'Earth'];
const ANIMALS_EN = ['Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Sheep', 'Monkey', 'Bird', 'Dog', 'Pig', 'Mouse', 'Ox'];

function escapeHTML(value) {
	return String(value).replace(/[&<>'"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
}

const clean = value => String(value || '').replace(/<br\s*\/?>/g, '').replace(/&nbsp;/g, '').trim();
// 中文日月食名称带“有”字（“有日环食”），在表格里去掉。
const eclipseName = value => clean(value).replace(/^有/, '');
const pad = value => String(value).padStart(2, '0');
const iso = (year, month, day) => `${year}-${pad(month)}-${pad(day)}`;

// 与浏览器相同的脚本顺序，在 VM 中按语言加载历法与翻译。
function runtime(locale) {
	const window = {};
	const pathname = locale === 'zh-cn' ? '/' : `/${locale}/`;
	const context = vm.createContext({ window, location: { pathname }, console: { error() {} }, Map, Set, Date, Math, String, Number, Object, Array, RegExp, Boolean });
	vm.runInContext(read('js/i18n-data.js'), context);
	Object.assign(context, window);
	vm.runInContext(read('js/i18n.js'), context);
	context.trans = context.window.trans;
	vm.runInContext(read('zangli.js'), context);
	vm.runInContext(read('eclipse.js'), context);
	return context;
}

function yearLabel(locale, zangli) {
	if (locale === 'en') return `${ELEMENTS_EN[zangli.elementIndex]} ${ANIMALS_EN[zangli.animalIndex]}`;
	return zangli.year;
}

function tibetanDate(locale, ctx, zangli) {
	if (locale === 'en') return `${zangli.monthLeap ? 'Leap ' : ''}Month ${zangli.monthNumber} · Day ${zangli.dayNumber}`;
	return `${zangli.monthLeap ? ctx.trans('闰') : ''}${ctx.getZangliMonthOrdinal(zangli.monthNumber)}${ctx.trans('月')}${ctx.getZangliDayName(zangli.dayNumber)}`;
}

function tibetanDayName(locale, ctx, day) {
	return locale === 'en' ? String(day) : ctx.getZangliDayName(day);
}

// 月历格子里的短藏历：月初写月份，其他日子只写日（与首页月历相同）。
function shortTibetan(locale, ctx, zangli) {
	if (isMonthStart(zangli)) return locale === 'en'
		? `${zangli.monthLeap ? 'Leap ' : ''}Month ${zangli.monthNumber}`
		: `${zangli.monthLeap ? ctx.trans('闰') : ''}${ctx.getZangliMonthOrdinal(zangli.monthNumber)}${ctx.trans('月')}`;
	return locale === 'en' ? `Day ${zangli.dayNumber}` : ctx.getZangliDayName(zangli.dayNumber);
}

const isMonthStart = zangli => zangli.dayNumber === 1 || (zangli.dayNumber === 2 && zangli.dayMiss);
const joinNote = (locale, label, value) => value ? (locale === 'en' ? `${label}: ${value}` : `${label}：${value}`) : label;

function collectYear(locale, ctx, year) {
	const s = locales[locale];
	const longDate = new Intl.DateTimeFormat(s.intl, { month: 'long', day: 'numeric', timeZone: 'UTC' });
	const shortDate = new Intl.DateTimeFormat(s.intl, { month: 'short', day: 'numeric', timeZone: 'UTC' });
	const weekday = new Intl.DateTimeFormat(s.intl, { weekday: 'short', timeZone: 'UTC' });
	const weekdayLong = new Intl.DateTimeFormat(s.intl, { weekday: 'long', timeZone: 'UTC' });
	const months = [];
	const highlights = [];
	const annualDates = {};
	const tibetanYears = [];
	let losar = '', saka = '', yearStart = '';
	for (let month = 1; month <= 12; month++) {
		const cells = [];
		const specials = [];
		const tibetanMonths = [];
		const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
		for (let day = 1; day <= daysInMonth; day++) {
			const instant = new Date(Date.UTC(year, month - 1, day));
			const weekdayIndex = instant.getUTCDay();
			const zangli = ctx.getZangli({ year, month, day });
			if (zangli.value === 'error') { cells.push({ day, weekdayIndex, outOfRange: true }); continue; }
			const eclipse = ctx.getEclipse({ year, month, day });
			const label = s.tibetanYear(yearLabel(locale, zangli));
			if (!tibetanYears.includes(label)) {
				// 藏历年在正月初一切换；初一缺日时从初二起算，而藏历新年按缺日规则提前到上一年十二月三十（如 1977 年），两者不是同一天。
				if (tibetanYears.length) yearStart ||= longDate.format(instant);
				tibetanYears.push(label);
			}
			const events = zangli.events.map(event => `${clean(event.title)}${event.shifted ? (locale === 'en' ? ` (${s.shifted})` : `（${s.shifted}）`) : ''}`);
			if (eclipse.value) events.push(eclipseName(eclipse.value));
			// 年度节日与日月食摘要：同一天的合并为一行。
			const annual = zangli.events.filter(event => ANNUAL_IDS.has(event.id));
			for (const event of annual) {
				annualDates[event.id] ||= { name: clean(event.title), gregorian: locale === 'en' ? `${longDate.format(instant)}, ${year}` : `${year}年${longDate.format(instant)}`, weekday: weekdayLong.format(instant), tibetan: tibetanDate(locale, ctx, zangli), shifted: event.shifted, date: iso(year, month, day) };
				if (event.id === 'losar' && !losar) losar = longDate.format(instant);
				if (event.id === 'saka-dawa' && !saka) saka = longDate.format(instant);
			}
			const titles = [...annual.map(event => clean(event.title)), ...(eclipse.value ? [eclipseName(eclipse.value)] : [])];
			const tibetan = tibetanDate(locale, ctx, zangli);
			if (titles.length) highlights.push({ date: iso(year, month, day), gregorian: longDate.format(instant), weekday: weekday.format(instant), tibetan, title: titles.join(' · '), eclipse: !annual.length });
			const types = [];
			if (clean(zangli.extraInfo)) types.push('festival');
			if (clean(zangli.extraInfo2)) types.push('multiplier');
			if (eclipse.value) types.push('eclipse');
			const status = [];
			if (zangli.dayLeap) status.push(s.repeated);
			if (zangli.dayMiss) status.push(...zangli.omittedDaysBefore.map(omitted => s.skipped(tibetanDayName(locale, ctx, omitted))));
			const notes = [];
			if (zangli.haircut) notes.push(joinNote(locale, s.legend.haircut, zangli.haircut));
			if (zangli.flagAvoid) notes.push(s.legend.flagAvoid);
			const date = iso(year, month, day);
			const monthLabel = locale === 'en' ? `${zangli.monthLeap ? 'Leap ' : ''}Month ${zangli.monthNumber}` : `${zangli.monthLeap ? ctx.trans('闰') : ''}${ctx.getZangliMonthOrdinal(zangli.monthNumber)}${ctx.trans('月')}`;
			if (!tibetanMonths.includes(monthLabel)) tibetanMonths.push(monthLabel);
			const tibetanWithStatus = status.length ? (locale === 'en' ? `${tibetan} (${status.join(', ')})` : [tibetan, ...status].join(' ')) : tibetan;
			// 格子的完整说明：同时作为悬停提示和读屏名称。
			const fullLabel = [`${longDate.format(instant)} ${weekday.format(instant)}`, tibetanWithStatus, ...events, ...notes].join(' · ');
			const festivalText = clean(zangli.extraInfo);
			const eclipseText = eclipseName(eclipse.value);
			const eventName = !eclipseText ? festivalText : !festivalText ? eclipseText : annual.length ? `${festivalText} · ${eclipseText}` : `${eclipseText} · ${festivalText}`;
			cells.push({ date, day, weekdayIndex, lunar: shortTibetan(locale, ctx, zangli), monthStart: isMonthStart(zangli), types, eventName, repeated: zangli.dayLeap, skipped: zangli.dayMiss, haircut: Boolean(zangli.haircut), flagAvoid: zangli.flagAvoid, label: fullLabel });
			if (events.length) specials.push({ date, gregorian: shortDate.format(instant), weekday: weekday.format(instant), tibetan: tibetanWithStatus, events, type: types[0] || 'festival' });
		}
		if (cells.some(cell => !cell.outOfRange)) months.push({ month, cells, specials, tibetanMonths });
	}
	return { months, highlights, tibetanYears, losar, saka, yearStart, annualDates };
}

function renderCell(s, prefix, cell) {
	if (cell.outOfRange) return `<td class="out-of-range"><span class="day-number">${cell.day}</span></td>`;
	const classes = [...cell.types.map(type => `has-${type}`), ...(cell.monthStart ? ['month-start'] : [])];
	const tags = `${cell.repeated ? `<b class="cell-tag">${s.legend.repeated[0]}</b>` : ''}${cell.skipped ? `<b class="cell-tag">${s.legend.skipped[0]}</b>` : ''}`;
	const markers = `${cell.types.map(type => `<i class="${type}-marker"></i>`).join('')}${cell.haircut ? '<i class="haircut-marker"></i>' : ''}${cell.flagAvoid ? '<i class="flag-marker"></i>' : ''}`;
	return `<td data-date="${cell.date}"${classes.length ? ` class="${classes.join(' ')}"` : ''}><a href="${prefix}date/${cell.date}" title="${escapeHTML(cell.label)}"><span class="year-cell" aria-hidden="true"><span class="day-number">${cell.day}</span><span class="lunar-date">${escapeHTML(cell.lunar)}${tags}</span>${markers ? `<span class="cell-meta">${cell.eventName ? `<span class="cell-event">${escapeHTML(cell.eventName)}</span>` : ''}<span class="cell-markers">${markers}</span></span>` : ''}</span></a></td>`;
}

function renderMonthGrid(s, prefix, month, cells) {
	const rows = [];
	let row = Array.from({ length: cells[0].weekdayIndex }, () => '<td class="empty-cell"></td>');
	for (const cell of cells) {
		if (cell.weekdayIndex === 0 && row.length) { rows.push(row); row = []; }
		row.push(renderCell(s, prefix, cell));
	}
	while (row.length < 7) row.push('<td class="empty-cell"></td>');
	rows.push(row);
	return `<table class="calendar-table year-grid" aria-labelledby="m${month}-title"><thead><tr>${s.week.map(day => `<th scope="col">${day}</th>`).join('')}</tr></thead><tbody>${rows.map(cellsInRow => `<tr>${cellsInRow.join('')}</tr>`).join('')}</tbody></table>`;
}

function renderSpecials(s, month, specials) {
	if (!specials.length) return '';
	return `<div class="year-month-days"><h4 id="m${month}-days">${s.monthDays}</h4><ol class="year-specials" aria-labelledby="m${month}-days">${specials.map(item => `<li data-date="${item.date}" class="is-${item.type}"><time datetime="${item.date}">${escapeHTML(item.gregorian)} <small>${escapeHTML(item.weekday)}</small></time><div><strong>${escapeHTML(item.events.join(' · '))}</strong><span>${escapeHTML(item.tibetan)}</span></div></li>`).join('')}</ol></div>`;
}

function yearHref(locale, year) {
	const dir = locales[locale].dir;
	return `${dir ? `/${dir}` : ''}/${year}/`;
}

function render(locale, ctx, year) {
	const s = locales[locale];
	const data = collectYear(locale, ctx, year);
	const prefix = s.dir ? `/${s.dir}/` : '/';
	const canonical = `https://zangli.org${yearHref(locale, year)}`;
	const description = s.description(year, data.losar, data.saka);
	const languageLinks = [['zh-cn', '简体'], ['tw', '繁體'], ['en', 'English']]
		.map(([value, label]) => value === locale ? `<span aria-current="page">${label}</span>` : `<a href="${yearHref(value, year)}" hreflang="${locales[value].lang}" data-language="${value}">${label}</a>`).join('');
	const pager = [
		year > FIRST_YEAR ? `<a rel="prev" href="${yearHref(locale, year - 1)}">← ${year - 1}<span class="sr-only"> ${s.prev}</span></a>` : '<span></span>',
		`<a href="${prefix}#${year}/1/1">${s.openCalendar}</a>`,
		year < LAST_YEAR ? `<a rel="next" href="${yearHref(locale, year + 1)}">${year + 1} →<span class="sr-only"> ${s.next}</span></a>` : '<span></span>'
	].join('');
	const highlights = data.highlights.length
		? `<ol class="year-highlights">${data.highlights.map(item => `<li${item.eclipse ? ' class="is-eclipse"' : ''}><time datetime="${item.date}">${escapeHTML(item.gregorian)} <small>${escapeHTML(item.weekday)}</small></time><span class="year-highlight-tibetan">${escapeHTML(item.tibetan)}</span><strong>${escapeHTML(item.title)}</strong></li>`).join('')}</ol>`
		: `<p>${s.noHighlights}</p>`;
	const monthJump = `<nav class="year-month-jump" aria-label="${s.months}">${data.months.map(({ month }) => `<a href="#m${month}">${locale === 'en' ? s.monthCaption(year, month).replace(` ${year}`, '').slice(0, 3) : `${month} 月`}</a>`).join('')}</nav>`;
	const tables = data.months.map(({ month, cells, specials, tibetanMonths }) => {
		const [yearPart, monthPart] = s.monthParts(year, month);
		return `<section class="year-month" id="m${month}" aria-labelledby="m${month}-title"><header class="year-month-head"><h3 id="m${month}-title"><span class="year-month-year">${escapeHTML(yearPart)}</span> <span class="year-month-name">${escapeHTML(monthPart)}</span></h3><p class="year-month-tibetan">${escapeHTML(s.tibetanMonths(tibetanMonths))}</p><a class="year-month-open" href="${prefix}#${year}/${month}/1">${s.openCalendar}</a></header>${renderMonthGrid(s, prefix, month, cells)}${renderSpecials(s, month, specials)}</section>`;
	}).join('');
	const legend = `<p class="calendar-legend year-legend"><span><i class="legend-dot festival-dot"></i>${s.legend.festival}</span><span><i class="legend-dot multiplier-dot"></i>${s.legend.multiplier}</span><span><i class="legend-dot eclipse-dot"></i>${s.legend.eclipse}</span><span><i class="legend-dot haircut-marker"></i>${s.legend.haircut}</span><span><i class="legend-dot flag-marker"></i>${s.legend.flagAvoid}</span><span><b class="cell-tag">${s.legend.repeated[0]}</b>${s.legend.repeated[1]}</span><span><b class="cell-tag">${s.legend.skipped[0]}</b>${s.legend.skipped[1]}</span></p>`;
	const yearIndex = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, index) => FIRST_YEAR + index)
		.map(value => value === year ? `<span aria-current="page">${value}</span>` : `<a href="${yearHref(locale, value)}">${value}</a>`).join('');
	const partial = s.partial[year] ? `<p class="year-partial">${s.partial[year]}</p>` : '';
	// 常见问题：页面上可见，同样写进 JSON-LD（FAQPage），便于搜索引擎和 AI 直接引用答案（D023）。
	const faq = [];
	const fullDate = value => locale === 'en' ? `${value}, ${year}` : `${year}年${value}`;
	if (data.tibetanYears.length > 1 && data.yearStart) faq.push([s.faqYear(year), s.faqYearAnswer(data.tibetanYears[0], data.tibetanYears[1], fullDate(data.yearStart), data.losar ? fullDate(data.losar) : '')]);
	else if (data.tibetanYears.length === 1) faq.push([s.faqYear(year), s.faqYearSingle(year, data.tibetanYears[0])]);
	for (const id of FAQ_IDS) if (data.annualDates[id]) faq.push([s.faqDate(year, s.faqAlias[id] ? `${s.faqAlias[id]}（${data.annualDates[id].name}）` : data.annualDates[id].name), s.faqDateAnswer(data.annualDates[id])]);
	const faqSection = faq.length ? `<section class="year-section year-card year-faq" aria-labelledby="faqTitle"><h2 id="faqTitle">${s.faq}</h2><dl>${faq.map(([question, answer]) => `<div><dt>${escapeHTML(question)}</dt><dd>${escapeHTML(answer)}</dd></div>`).join('')}</dl></section>` : '';
	const dataUrl = `https://zangli.org/data/${year}.json`;
	const structured = {
		'@context': 'https://schema.org',
		'@graph': [
			{ '@type': 'Dataset', name: s.datasetName(year), description: s.datasetDescription(year), url: canonical, inLanguage: s.lang, temporalCoverage: String(year), isAccessibleForFree: true, license: DATA_LICENSE, isBasedOn: s.sourceBook, creator: { '@type': 'Organization', name: siteNames.zh, url: 'https://zangli.org/' }, distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: dataUrl }] },
			...(faq.length ? [{ '@type': 'FAQPage', mainEntity: faq.map(([question, answer]) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })) }] : [])
		]
	};
	const jsonLd = JSON.stringify(structured).replace(/</g, '\\u003c');
	const hreflang = ['zh-cn', 'tw', 'en'].map(value => `<link rel="alternate" hreflang="${locales[value].lang}" href="https://zangli.org${yearHref(value, year)}">`).join('')
		+ `<link rel="alternate" hreflang="x-default" href="https://zangli.org${yearHref('en', year)}">`;
	return `<!DOCTYPE html>
<html lang="${s.lang}">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
	<meta name="description" content="${escapeHTML(description)}">
	<meta name="robots" content="index, follow">
	<meta name="theme-color" content="#8f2f2c">
	<link rel="canonical" href="${canonical}">
	<link rel="alternate" type="application/json" href="/data/${year}.json">
	<meta property="og:title" content="${escapeHTML(s.title(year))}"><meta property="og:description" content="${escapeHTML(description)}"><meta property="og:type" content="article"><meta property="og:site_name" content="${s.name}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="https://zangli.org/icons/og-card.png?v=${ASSET_VERSION}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="${s.ogLocale}">
	<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHTML(s.title(year))}"><meta name="twitter:description" content="${escapeHTML(description)}"><meta name="twitter:image" content="https://zangli.org/icons/og-card.png?v=${ASSET_VERSION}">
	${renderFavicons()}<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${ASSET_VERSION}">
	<title>${escapeHTML(s.title(year))}</title>
	<script type="application/ld+json">${jsonLd}</script>
	${hreflang}
	<link rel="stylesheet" href="/css/style.css?v=${ASSET_VERSION}">
	<script src="/js/langDetect.js?v=${ASSET_VERSION}"></script>
	<script defer src="/js/analytics.js?v=${ASSET_VERSION}"></script>
	<script defer src="/js/year.js?v=${ASSET_VERSION}"></script>
</head>
<body class="year-page">
	<a class="skip-link" href="#days">${s.skip}</a>
	<div class="site-shell">
		<header class="site-header">${renderBrand(prefix, s.name)}<nav class="year-languages" aria-label="${s.languageLabel}">${languageLinks}</nav></header>
		<main class="year-main">
			<nav class="year-pager" aria-label="${s.otherYears}">${pager}</nav>
			<div class="year-intro"><div><h1>${escapeHTML(s.heading(year))}</h1>
			<p class="year-lead">${escapeHTML(s.lead(year, data.tibetanYears, data.losar))}</p>
			${partial}</div>
			<p class="year-actions">${year === 2027 ? `<a class="primary-button" href="/downloads/zangli-2027.pdf" download>${s.download}</a>` : ''}
				<button id="printButton" class="secondary-button" type="button" hidden>${s.print}</button></p></div>
			<section class="year-section" id="days" aria-labelledby="daysTitle"><h2 id="daysTitle">${s.days}</h2>${monthJump}${legend}${tables}</section>
			<section class="year-section year-card" aria-labelledby="highlightsTitle"><h2 id="highlightsTitle">${s.highlights}</h2>${highlights}</section>
			${faqSection}
			<section class="year-section year-source" aria-labelledby="sourceTitle"><h2 id="sourceTitle">${s.source}</h2><p>${s.sourceText}</p><p>${s.licenseText}</p><p>${s.contactText}</p></section>
			<nav class="year-section year-index" aria-labelledby="otherYearsTitle"><h2 id="otherYearsTitle">${s.otherYears}</h2><p>${yearIndex}</p></nav>
		</main>
		<footer><p>© ${RELEASE_YEAR} ${s.name} · 1951–2051</p><p class="footer-links"><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p>${analyticsNote(locale)}</footer>
	</div>
</body></html>
`;
}

function generateYearPages(outputRoot) {
	let count = 0;
	for (const locale of Object.keys(locales)) {
		const ctx = runtime(locale);
		for (let year = FIRST_YEAR; year <= LAST_YEAR; year++) {
			const dir = path.join(outputRoot, locales[locale].dir, String(year));
			fs.mkdirSync(dir, { recursive: true });
			fs.writeFileSync(path.join(dir, 'index.html'), render(locale, ctx, year));
			count++;
		}
	}
	return count;
}

module.exports = { generateYearPages, runtime, FIRST_YEAR, LAST_YEAR, yearHref };

if (require.main === module) {
	const output = path.resolve(process.argv[2] || path.join(root, 'dist'));
	console.log(`Generated ${generateYearPages(output)} year pages into ${output}.`);
}
