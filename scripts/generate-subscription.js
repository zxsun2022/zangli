const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ASSET_VERSION } = require('./release-config');

const sourceRoot = path.resolve(__dirname, '..');
const outputRoot = process.argv[2] ? path.resolve(process.argv[2]) : sourceRoot;
const context = vm.createContext({ console, trans: value => value, Map, Date, Math, String, Number, Object, Array, RegExp, Boolean });
vm.runInContext(fs.readFileSync(path.join(sourceRoot, 'zangli.js'), 'utf8'), context);
vm.runInContext(fs.readFileSync(path.join(sourceRoot, 'eclipse.js'), 'utf8'), context);

const events = vm.runInContext(`(function () {
	const clean = value => String(value || '').replace(/<br\\s*\\/?>/g, '').replace(/&nbsp;/g, '').trim();
	const output = [];
	for (let date = new Date(2026, 0, 1, 12); date <= new Date(2030, 11, 31, 12); date = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 12)) {
		const zangli = getZangli(date);
		const eclipse = getEclipse(date);
		const festival = clean(zangli.extraInfo);
		if (festival || eclipse.value) {
			const repeated = zangli.dayLeap ? '（重日）' : '';
			const leap = zangli.monthLeap ? '闰' : '';
			output.push({
				year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(),
				title: [festival, eclipse.value].filter(Boolean).join(' · '),
				detail: [clean(zangli.extraInfo2), eclipse.value].filter(Boolean).join(' · '),
				tibetan: zangli.year + '年 · ' + leap + getZangliMonthOrdinal(zangli.monthNumber) + '月（' + getZangliTraditionalMonth(zangli.monthNumber) + '月）' + getZangliDayName(zangli.dayNumber) + repeated
			});
		}
	}
	return output;
})()`, context);

const [versionDate, versionRevision = '1'] = ASSET_VERSION.split('-');
const dtstamp = `${versionDate}T000000Z`;
const sequence = Math.max(0, Number(versionRevision) || 0);

const pad = value => String(value).padStart(2, '0');
const dateKey = event => `${event.year}${pad(event.month)}${pad(event.day)}`;
const nextKey = event => {
	const next = new Date(Date.UTC(event.year, event.month - 1, event.day + 1));
	return `${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}`;
};
const escapeIcs = value => String(value || '').replaceAll('\\', '\\\\').replaceAll(';', '\\;').replaceAll(',', '\\,').replaceAll('\n', '\\n');
const foldIcsLine = line => {
	const chunks = [];
	let chunk = '';
	for (const character of line) {
		if (Buffer.byteLength(chunk + character, 'utf8') > 70) {
			const hadTrailingSpace = chunk.endsWith(' ');
			chunks.push(chunk.trimEnd());
			chunk = `${hadTrailingSpace ? ' ' : ''}${character}`;
		}
		else chunk += character;
	}
	chunks.push(chunk);
	return chunks.join('\r\n ');
};
const lines = [
	'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//zangli.org//Tibetan Calendar//ZH-CN',
	'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:百年藏历殊胜日 2026–2030',
	'X-WR-CALDESC:来自 zangli.org 的藏历节日与日月食；按公历全天事件订阅。'
];
for (const event of events) {
	const iso = `${event.year}-${pad(event.month)}-${pad(event.day)}`;
	const description = event.detail ? `藏历：${event.tibetan}。${event.detail}` : `藏历：${event.tibetan}。`;
	lines.push(
		'BEGIN:VEVENT', `UID:${iso}@zangli.org`, `DTSTAMP:${dtstamp}`, `SEQUENCE:${sequence}`,
		`DTSTART;VALUE=DATE:${dateKey(event)}`, `DTEND;VALUE=DATE:${nextKey(event)}`,
		`SUMMARY:${escapeIcs(event.title)}`, `DESCRIPTION:${escapeIcs(description)}`,
		`URL:https://zangli.org/date/${iso}`, 'TRANSP:TRANSPARENT',
		'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P1D', `DESCRIPTION:${escapeIcs(event.title)}`, 'END:VALARM',
		'END:VEVENT'
	);
}
lines.push('END:VCALENDAR');
fs.mkdirSync(path.join(outputRoot, 'calendar'), { recursive: true });
fs.writeFileSync(path.join(outputRoot, 'calendar', 'zangli-special-days.ics'), `${lines.map(foldIcsLine).join('\r\n')}\r\n`);
console.log(`Generated ${events.length} subscription events.`);
