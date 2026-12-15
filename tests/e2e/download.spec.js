const { test, expect } = require('@playwright/test');
const { watchErrors } = require('./helpers');
const fs = require('node:fs');

test('2027 年各语言页面可下载同一份简体月历', async ({ page }, testInfo) => {
	const errors = watchErrors(page);
	const source = fs.readFileSync('downloads/zangli-2027.pdf');
	expect(source.subarray(0, 5).toString()).toBe('%PDF-');
	for (const prefix of ['/', '/tw/', '/en/']) {
		await page.goto(prefix + '2027/');
		const link = page.locator('.year-actions a[download]');
		for (const [width, height] of [[1440, 900], [390, 844]]) {
			await page.setViewportSize({ width, height });
			await expect(link).toBeVisible();
			if (prefix === '/') await page.screenshot({ path: testInfo.outputPath(`year-${width}.png`) });
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
		}
		const ready = page.waitForEvent('download');
		await link.click();
		const download = await ready;
		expect(download.suggestedFilename()).toBe('zangli-2027.pdf');
		expect(fs.readFileSync(await download.path()).equals(source)).toBe(true);
	}
	await page.goto('/2028/');
	await expect(page.locator('.year-actions a[download]')).toHaveCount(0);
	expect(errors).toEqual([]);
});
