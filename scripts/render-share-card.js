// 在 macOS 上手动制版，与 PDF 一样随源码提交。可在任意目录运行。
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const { siteNames } = require('./brand');

const iconsDir = path.join(__dirname, '..', 'icons');

async function render() {
	const browser = await chromium.launch();
	try {
		const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
		await page.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
			<style>
				body { margin: 36px; height: 554px; border: 2px solid #e4dccf; background: #f5f1ea;
					display: flex; flex-direction: column; justify-content: center; align-items: center; color: #302820 }
				svg { width: 142px; height: 142px }
				h1 { font: bold 78px Georgia, "Songti SC", serif; margin: 25px 0 14px }
				strong { font: bold 32px Georgia, serif; color: #8f2f2c }
				p { font: 24px "PingFang SC", sans-serif; margin: 24px 0 0 }
			</style>
			${fs.readFileSync(path.join(iconsDir, 'seal.svg'), 'utf8')}
			<h1>${siteNames.zh}</h1><strong>zangli.org</strong>
			<p>1951–2051 公历藏历对照 · 殊胜日 · 日月食</p></html>`);
		await page.screenshot({ path: path.join(iconsDir, 'og-card.png') });
	} finally {
		await browser.close();
	}
}

render().catch(error => {
	console.error(error);
	process.exitCode = 1;
});
