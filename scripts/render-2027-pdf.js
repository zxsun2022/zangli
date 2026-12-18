// 独立制版，先 npm run build，再在 macOS 手动运行并复核。
const { chromium } = require('playwright');
const fs = require('fs');
const { siteNames } = require('./brand');
const data = require('../dist/data/2027.json');
const path = require('path');
const root = path.join(__dirname, '..');
const seal = fs.readFileSync(path.join(root, 'icons', 'seal.svg'), 'utf8');
const ink = '#302820', red = '#942f27';
const mountain=`<svg width="100%" height="100%" viewBox="0 0 390 80" fill="none" stroke-linejoin="round" stroke-linecap="round">
<circle cx="242" cy="29" r="17" fill="#c36244"/>
<path d="M2 69L46 56 51 57 78 43 92 50 123 35 128 38 161 25 194 49 219 41 234 46 260 34 287 51 310 43 351 61 386 70V80H2" fill="#f3ebdb"/>
<g stroke="#bc9c67" stroke-width=".8">
<path d="M2 69L46 56 51 57 78 43 92 50 123 35 128 38 161 25 194 49 219 41 234 46 260 34 287 51 310 43 351 61 386 70"/>
<path fill="#fffdf8" d="M5 75L62 63 81 66 114 47 128 51 156 31 165 33 190 8 210 28 216 27 238 49 253 43 282 59 309 52 330 64 341 63 387 76V82H5" stroke="none"/>
<path d="M5 75L62 63 81 66 114 47 128 51 156 31 165 33 190 8 210 28 216 27 238 49 253 43 282 59 309 52 330 64 341 63 387 76"/>
<path d="M190 8L182 30 174 33 164 46 153 48 140 58M186 21L191 28 189 32 198 42 199 49 223 62M193 13L199 29 214 42 226 47 239 57M216 27L215 37 225 43M156 31L150 43 123 59M114 47L109 57 93 64M253 43L267 58 279 60 295 69M309 52L317 62 336 68"/>
<path d="M57 75L109 64 125 67 159 53 167 54 181 43 203 59 212 57 227 66 253 57 285 72 320 66 354 75M111 76L146 67 160 68 178 59 199 69 214 68 234 74 256 68 270 74"/>
<path d="M57 32H104C115 32 114 25 108 25Q104 25 103 28H84M272 23H309Q318 23 318 18C318 12 308 12 308 18H299M316 29H341" />
</g></svg>`
let dates=['初','十','廿'],nums='一二三四五六七八九'
let lunar=n=>n===30?'三十':n===20?'二十':n===10?'初十':dates[Math.floor(n/10)]+nums[n%10-1]
const names={'saka-dawa':'萨嘎达瓦节','buddha-birth':'佛陀诞辰','chokhor':'初转法轮日','buddha-conception':'佛陀入胎日','lhabab':'天降日',shakyamuni:'释迦牟尼佛节日',chenrezig:'观音菩萨节日',kshitigarbha:'地藏王菩萨节日'}
let html=`<!DOCTYPE html><meta charset=utf-8><title>2027 年藏历月历 · ${siteNames.zh}</title><style>
@page{size:A4 landscape;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact}body{margin:0}section{break-after:page;width:297mm;height:209.8mm;padding:9mm 12mm 7mm;color:${ink};font:10pt 'PingFang SC';background:#fffefa}header{display:flex;align-items:center;height:28mm;position:relative;justify-content:space-between;padding-bottom:4mm}
.art{position:absolute;width:116mm;height:24mm;bottom:0;left:86mm;overflow:hidden}
h1{font: bold 25pt 'Songti SC';margin:0 0 4pt;line-height:1.2}h1 b{font:30pt Georgia;color:${red}}h1 i{font:24pt Georgia}small{font:10pt 'PingFang SC';color:#64564a}
.brand{display:flex;gap:9pt;align-items:center;font:bold 16pt Georgia,'Songti SC',serif;letter-spacing:.2pt;white-space:nowrap;color:${red};text-decoration:none}
.brand svg{width:33pt;height:33pt}
.brand span{display:block;font:10pt Georgia;letter-spacing:1pt;color:#625341;margin-top:3pt}
main{display:grid;grid-template-columns:repeat(7,1fr);border-top:1.2pt solid ${red};border-bottom:1pt solid #a88d65}
.week{background:#f6f0e5;display:grid;place-items:center;font:500 10pt 'PingFang SC';letter-spacing:2pt}
.cell{display:block;position:relative;border-top:.6pt solid #d2c6b4;padding:10pt 8pt;color:inherit;text-decoration:none}
.cell:not(:nth-child(7n+1)){border-left:.6pt solid #d2c6b4}
.cell:empty{background:#f9f7f0}
.cell.special{background:#fcf0e8;box-shadow:inset 0 2pt ${red}}
.top{display:flex;align-items:baseline;justify-content:space-between;font:23pt Georgia;line-height:1.1}
.tib{font:11pt 'PingFang SC';color:#544c42}
.week:nth-child(7),.week:nth-child(6),.cell:nth-child(7n) .top,.cell:nth-child(7n+6) .top,.special .tib{color:${red}}
.event{font:600 11pt 'Songti SC';color:${red};margin-top:8pt;white-space:nowrap}
.special .event{font-size:14pt}
.bottom{position:absolute;bottom:10pt;left:8pt;right:8pt;display:flex;align-items:center;gap:5pt;color:#305565;font-size:10pt}
.marks{margin-left:auto;display:flex;gap:4pt;align-items:center}
.hair,.flag{display:inline-block;width:8pt;height:8pt;vertical-align:middle}
.hair{border-radius:50%;border:1.2pt solid #316962}
.flag{background:#94601c;transform:rotate(45deg) scale(.8)}footer{height:15mm;display:flex;align-items:center;justify-content:space-between;font-size:10pt;color:#615749}footer i{margin-right:5pt}footer span{margin-right:14pt}
.skip{font-size:9pt;color:#8c531b}
section:last-child{break-after:auto}
main{grid-template-rows:9mm repeat(var(--rows),1fr);height:149mm}
.dense .cell{padding:6pt 7pt}
.dense .top{font-size:19pt}
.dense .event{font-size:10pt;margin-top:4pt;line-height:1.18}
.dense .special .event{font-size:12pt}
.dense .bottom{bottom:6pt;left:7pt;right:7pt;font-size:9pt}
.six .cell{padding:4pt 7pt}
.six .top{font-size:17pt}
.six .event{margin-top:3pt}
.six .bottom{bottom:4pt}
.six .special .event{font-size:11pt}
.tib.long{font-size:9pt}
.cover{text-align:center;padding:17mm 0 0;overflow:hidden}
.cover .brand{justify-content:center;text-align:left}
.year{font:78pt Georgia;color:${red};letter-spacing:5pt;margin:14mm 0 6mm}
.cover h1{font:bold 36pt 'Songti SC';letter-spacing:10pt;padding-left:10pt}
.cover p{letter-spacing:3pt;color:#77634d;margin:7mm 0 12mm}
.panorama{width:100%;height:61mm}
.cover aside{border-top:1pt solid #bc9c67;padding-top:7mm;letter-spacing:2pt}
.summary{display:grid;grid-template-columns:1.18fr 1fr;gap:11mm;height:149mm;border-block:1pt solid #b49361;padding-top:6mm}
h2{font:bold 16pt 'Songti SC';color:${red};margin:0 0 4mm}
.row{display:grid;grid-template-columns:22mm 14mm 1fr auto;padding:4mm 0;border-top:.5pt solid #ded3c0;font-size:11pt}
.row strong{font:600 11pt 'Songti SC'}
.row span{color:#73634f;font-size:10pt}
.note{line-height:1.9;color:#625341;margin-top:6mm;font-size:10pt}
</style>`;

const brand = `<a class="brand" href="https://zangli.org/2027/">${seal}<div>${siteNames.zh}<span>zangli.org</span></div></a>`;
const header = (title, subtitle) => `<header><div><h1>${title}</h1><small>${subtitle}</small></div><div class="art">${mountain}</div>${brand}</header>`;
const monthName = t => (t.leapMonth ? '闰' : '') + '正 二 三 四 五 六 七 八 九 十 十一 十二'.split(' ')[t.month - 1] + '月';
const annual = r => r.observances?.find(id => data.observances[id].annual);
const label = id => names[id] || data.observances[id].name['zh-CN'];

html += `<section class="cover">${brand}<div class="year">2027</div><h1>藏历月历</h1>
<p>火马年　·　火羊年</p><div class="panorama">${mountain}</div>
<aside>公历藏历对照　 /　 年度殊胜日与日月食</aside></section>`;

function cell(r, first) {
	const t = r.tibetan;
	const date = (first || t.day === 1 ? monthName(t) : '') + lunar(t.day);
	const events = (r.observances || []).map(label).join('<br>');
	const notes = [
		t.repeatedDay && '重日', t.skippedBefore && '缺' + t.skippedBefore.map(lunar).join('、'),
		r.observedEarly && (r.observances.length > 1 ? "禅定胜王佛节日提前" : "缺日提前")
	].filter(Boolean).join(' · ');
	return `<a class="cell ${annual(r) ? 'special' : ''}" href="https://zangli.org/date/${r.date}">
		<div class="top">${Number(r.date.slice(-2))}<span class="tib ${date.length > 4 ? 'long' : ''}">${date}</span></div>
		<div class="event">${events}</div>
		<div class="bottom">${r.eclipse?.name['zh-CN'] || ''}<span class="skip">${notes}</span>
		<div class="marks">${r.haircut ? '<i class="hair"></i>' : ''}${r.noPrayerFlags ? '<i class="flag"></i>' : ''}</div></div></a>`;
}

for (let m = 1; m <= 12; m++) {
	const days = data.days.filter(r => Number(r.date.slice(5, 7)) === m);
	const offset = (new Date(Date.UTC(2027, m - 1, 1)).getUTCDay() + 6) % 7;
	const rows = Math.ceil((offset + days.length) / 7);
	const months = [...new Set(days.map(r => monthName(r.tibetan)))];
	const year = data.tibetanYears[days[0].tibetan.year]['zh-CN'];
	const sub = m === 2 ? '火马年十二月　·　火羊年正月（神变月）' : year + '年　' + months.join(' · ');
	const blank = '<div class="cell"></div>';
	html += `<section class="${rows > 4 ? 'dense' : ''} ${rows === 6 ? 'six' : ''}">
		${header(`<i>2027</i> 年 <b>${m}</b> 月`, sub)}
		<main style="--rows:${rows}">`;
	for (const w of '一二三四五六日') html += '<div class="week">周' + w + '</div>';
	html += blank.repeat(offset) + days.map((r, i) => cell(r, i === 0)).join('') + blank.repeat(rows * 7 - offset - days.length);
	html += `</main><footer><div><span><i class="hair"></i>理发吉日</span><span><i class="flag"></i>飞幡日（不宜悬挂经幡）</span></div>
		<div>点击日期查看详情　 ·　 日月食按北京时间标注</div></footer></section>`;
}

function summaryRow(r, eclipse) {
	const [year, m, day] = r.date.split('-').map(Number);
	const weekday = '日一二三四五六'[new Date(Date.UTC(year, m - 1, day)).getUTCDay()];
	const title = eclipse ? r.eclipse.name['zh-CN'] : label(annual(r));
	const detail = eclipse ? new Date(Date.parse(r.eclipse.maximumUTC) + 28800000).toISOString().slice(11, 19)
		: monthName(r.tibetan) + lunar(r.tibetan.day);
	return `<div class="row">${m}月${day}日<span>周${weekday}</span><strong>${title}</strong><span>${detail}</span></div>`;
}

html += `<section>${header('<i>2027</i> 年度一览', '火马年 · 火羊年')}
<div class="summary"><div><h2>年度殊胜日</h2>${data.days.filter(annual).map(r => summaryRow(r, false)).join('')}</div>
<div><h2>日月食</h2>${data.days.filter(r => r.eclipse).map(r => summaryRow(r, true)).join('')}
<div class="note">食甚时刻采用北京时间（UTC+8），各地可见情况不同。<br>月历中的“重日”指同一藏历日的第二天。“缺”后列出跳过的藏历日，遇缺日的节日提前一天标注。</div></div></div>
<footer>历法依据《藏历、公历、农历对照百年历书（1951–2050）》<div>日月食数据源自 NASA</div></footer></section>`;

async function render() {
	const browser = await chromium.launch();
	try {
		const page = await browser.newPage();
		await page.setContent(html);
		await page.evaluate(async () => {
			await document.fonts.ready;
			for (const event of document.querySelectorAll('.event')) {
				const bottom = event.nextElementSibling;
				if (event.scrollWidth > event.clientWidth + 1 || event.getBoundingClientRect().bottom > bottom.getBoundingClientRect().top + 1) {
					throw new Error('日期格内容重叠 ' + event.parentElement.href);
				}
			}
		});
		const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
		// 保持元数据等长，保留交叉引用表偏移量。
		const stamp = data.version.slice(0, 8) + '000000';
		const content = pdf.toString('latin1').replace(/(\/(?:CreationDate|ModDate) \(D:)\d{14}/g, (_, prefix) => prefix + stamp);
		fs.writeFileSync(path.join(root, 'downloads', 'zangli-2027.pdf'), content, 'latin1');
	} finally {
		await browser.close();
	}
}
render();
