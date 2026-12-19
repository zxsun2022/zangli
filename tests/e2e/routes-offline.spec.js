// 路由（D018）、本地存储被禁用和离线 PWA。服务器按 dist/_redirects 提供页面，见 tests/e2e/server.js。
const { test, expect } = require('@playwright/test');
const { NOW, watchErrors, openHome, cell } = require('./helpers');

const LANGUAGES = [{ base: '/', lang: 'zh-CN' }, { base: '/tw/', lang: 'zh-TW' }, { base: '/en/', lang: 'en' }, { base: '/bo/', lang: 'bo' }];

for (const { base, lang } of LANGUAGES) {
	test(`${base}date/ deep link opens the detail in the same language`, async ({ page }) => {
		const errors = watchErrors(page);
		await page.clock.setFixedTime(NOW);
		const response = await page.goto(`${base}date/2027-02-07`);
		expect(response.status()).toBe(200);
		await expect(page.locator('html')).toHaveAttribute('lang', lang);
		await expect(page.locator('#detailDialog')).toHaveAttribute('open');
		await expect(cell(page, '2027-02-07')).toHaveAttribute('aria-selected', 'true');
		expect(errors).toEqual([]);
	});

	test(`${base} unknown paths return a real 404 in the same language`, async ({ page }) => {
		const response = await page.goto(`${base}no-such-page`);
		expect(response.status()).toBe(404);
		await expect(page.locator('html')).toHaveAttribute('lang', lang);
		await expect(page.locator('.calendar-table')).toHaveCount(0);
	});
}

test('out-of-range date link falls back to the entry page with a notice', async ({ page }) => {
	await openHome(page, '/date/2060-01-01');
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByText('日期超出支持范围')).toBeVisible();
	await expect(page.locator('#detailDialog')).not.toHaveAttribute('open');
	await expect(cell(page, '2027-02-06'), 'shows today, not the 2051 boundary month').toHaveClass(/today/);
});

test('/zh-tw/ redirects to /tw/', async ({ page }) => {
	const response = await page.goto('/zh-tw/');
	expect(new URL(response.url()).pathname).toBe('/tw/');
	expect(response.request().redirectedFrom()).not.toBeNull();
});

test('Google-InspectionTool with en-US locale stays on root home page and sees WebSite schema', async ({ browser }) => {
	const context = await browser.newContext({
		locale: 'en-US',
		userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Google-InspectionTool/1.0;)'
	});
	const page = await context.newPage();
	const errors = watchErrors(page);
	await openHome(page, '/');
	expect(new URL(page.url()).pathname).toBe('/');
	await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
	await expect(page).toHaveTitle(/藏历 Zangli$/);
	const webSiteName = await page.evaluate(() => {
		const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
		const schemas = scripts.map(node => JSON.parse(node.textContent));
		return schemas.find(item => item['@type'] === 'WebSite')?.name || null;
	});
	expect(webSiteName).toBe('藏历 Zangli');
	expect(errors).toEqual([]);
	await context.close();
});

test('works when local storage is blocked', async ({ page }) => {
	const errors = watchErrors(page);
	await page.addInitScript(() => {
		Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
	});
	await openHome(page);
	const theme = await page.locator('html').getAttribute('data-theme');
	await page.click('#themeButton');
	await expect(page.locator('html')).not.toHaveAttribute('data-theme', theme);
	await cell(page, '2027-02-10').click();
	await expect(page.locator('#detailDialog')).toHaveAttribute('open');
	expect(errors).toEqual([]);
});

test('offline: entry pages and date links still load; 404s are never cached', async ({ page, context }) => {
	await openHome(page);
	await page.evaluate(async () => { await navigator.serviceWorker.ready; });
	await page.reload();
	await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
	// 在线访问一个 404，确认它不会进入缓存。
	expect((await page.request.get('/no-such-page')).status()).toBe(404);
	await page.goto('/tw/');
	await page.goto('/no-such-page');
	await page.goto('/');

	await context.setOffline(true);
	await page.reload();
	await expect(page.locator('.calendar-table td[data-date]').first()).toBeVisible();
	for (const { base, lang } of LANGUAGES.slice(0, 2)) {
		await page.goto(`${base}date/2027-02-07`);
		await expect(page.locator('html')).toHaveAttribute('lang', lang);
		await expect(page.locator('#detailDialog')).toHaveAttribute('open');
	}
	const cached = await page.evaluate(async () => {
		const keys = [];
		for (const name of await caches.keys()) for (const request of await (await caches.open(name)).keys()) keys.push(new URL(request.url).pathname);
		return keys;
	});
	expect(cached).toContain('/');
	expect(cached).toContain('/tw/');
	expect(cached, '404 responses are not cached').not.toContain('/no-such-page');
	expect(cached.filter(path => path.includes('/date/')), 'date links are not cached one by one').toEqual([]);
	await context.setOffline(false);
});
