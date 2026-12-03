const { expect } = require('@playwright/test');

// 固定“今天”为北京时间 2027-02-06 上午（这天有日环食）；配置里的时区是 Asia/Shanghai。
const TODAY = '2027-02-06';
const NOW = new Date('2027-02-06T10:00:00+08:00');

// 记录控制台错误和未捕获异常；测试结束时用 expectNoErrors 断言为空。
function watchErrors(page) {
	const errors = [];
	page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
	page.on('pageerror', error => errors.push(String(error)));
	return errors;
}

async function openHome(page, path = '/') {
	await page.clock.setFixedTime(NOW);
	await page.goto(path);
	await expect(page.locator('.calendar-table td[data-date]').first()).toBeVisible();
}

const cell = (page, date) => page.locator(`.calendar-table td[data-date="${date}"]`);
const focusedDate = page => page.evaluate(() => document.activeElement?.closest?.('td[data-date]')?.dataset.date || null);

module.exports = { TODAY, NOW, watchErrors, openHome, cell, focusedDate };
