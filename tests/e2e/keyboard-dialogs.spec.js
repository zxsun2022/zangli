// 月历键盘导航、日期详情与年月面板的焦点行为（D015、D020）。
const { test, expect } = require('@playwright/test');
const { TODAY, watchErrors, openHome, cell, focusedDate } = require('./helpers');

test.use({ viewport: { width: 1440, height: 900 } });

async function tabIntoCalendar(page) {
	await page.locator('#todayButton').focus();
	// 今天按钮之后依次是下一月、下一年，再下一个停靠点就是月历。
	for (let i = 0; i < 6 && !(await focusedDate(page)); i++) await page.keyboard.press('Tab');
	expect(await focusedDate(page), 'calendar is reachable with Tab').not.toBeNull();
}

test('calendar is one Tab stop and arrow keys move focus without selecting', async ({ page }) => {
	const errors = watchErrors(page);
	await openHome(page);
	await expect(page.locator('.calendar-table td[tabindex="0"]')).toHaveCount(1);
	await tabIntoCalendar(page);
	expect(await focusedDate(page)).toBe(TODAY);

	const moves = [['ArrowRight', '2027-02-07'], ['ArrowDown', '2027-02-14'], ['ArrowLeft', '2027-02-13'], ['ArrowUp', '2027-02-06'],
		['Home', '2027-01-31'], ['End', '2027-02-06'], ['PageDown', '2027-03-06'], ['PageUp', '2027-02-06'], ['Shift+PageDown', '2028-02-06'], ['Shift+PageUp', '2027-02-06']];
	for (const [key, expected] of moves) {
		await page.keyboard.press(key);
		expect(await focusedDate(page), `${key} → ${expected}`).toBe(expected);
	}
	await expect(page.locator('.calendar-table td[aria-selected="true"]'), 'moving focus does not select').toHaveCount(0);
	await expect(page.locator('#detailDialog')).not.toHaveAttribute('open');
	await page.keyboard.press('Tab');
	expect(await focusedDate(page), 'Tab leaves the grid after one stop').toBeNull();
	expect(errors).toEqual([]);
});

test('date detail: Enter opens, Tab stays inside, Escape closes and restores focus', async ({ page }) => {
	await openHome(page);
	await tabIntoCalendar(page);
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('Enter');
	const dialog = page.locator('#detailDialog');
	await expect(dialog).toHaveAttribute('open');
	await expect(page.locator('#closeDetailButton')).toBeFocused();
	await expect(page).toHaveURL(/\/date\/2027-02-07$/);

	for (let i = 0; i < 8; i++) {
		await page.keyboard.press('Tab');
		const inside = await page.evaluate(() => document.getElementById('detailDialog').contains(document.activeElement) || document.activeElement === document.body);
		expect(inside, `Tab ${i + 1} keeps focus inside the dialog`).toBe(true);
	}
	await page.keyboard.press('Escape');
	await expect(dialog).not.toHaveAttribute('open');
	await expect.poll(() => focusedDate(page), 'focus returns to the opened date').toBe('2027-02-07');
	await expect(cell(page, '2027-02-07')).toHaveAttribute('aria-selected', 'true');
	await expect(cell(page, '2027-02-07')).toHaveClass(/selected/);
	await expect(page).toHaveURL(/\/#2027\/2\/7$/);
});

test('browser Back closes the detail and puts focus back on the date', async ({ page }) => {
	await openHome(page);
	await cell(page, '2027-02-10').click();
	await expect(page.locator('#detailDialog')).toHaveAttribute('open');
	await page.goBack();
	await expect(page.locator('#detailDialog')).not.toHaveAttribute('open');
	await expect.poll(() => focusedDate(page)).toBe('2027-02-10');
});

test('period picker: keyboard, Escape and the 1951 / 2051 limits', async ({ page }) => {
	await openHome(page);
	const button = page.locator('#periodButton');
	const picker = page.locator('#periodPicker');
	await button.focus();
	await page.keyboard.press('Enter');
	await expect(picker).toHaveAttribute('open');
	await expect(button).toHaveAttribute('aria-expanded', 'true');
	const yearCells = page.locator('#pickerYears .picker-cell');
	await expect(yearCells).toHaveCount(12);
	await expect(page.locator('#pickerYears [aria-pressed="true"]')).toHaveText('2027');
	const focusedYear = () => page.evaluate(() => document.activeElement.closest('#pickerYears') ? document.activeElement.textContent : null);
	expect(await focusedYear(), 'focus starts on the shown year').toBe('2027');
	await page.keyboard.press('ArrowRight');
	expect(await focusedYear()).toBe('2028');
	const range = await page.locator('#pickerRange').textContent();
	await page.keyboard.press('PageDown');
	await expect(page.locator('#pickerRange'), 'PageDown turns 12 years').toHaveText(range.replace(/\d{4}/g, year => String(Number(year) + 12)));
	await page.keyboard.press('PageUp');
	await expect(page.locator('#pickerRange')).toHaveText(range);
	await page.keyboard.press('Escape');
	await expect(picker).not.toHaveAttribute('open');
	await expect(button).toBeFocused();
	await expect(button).toHaveAttribute('aria-expanded', 'false');

	await button.click();
	while (await page.locator('#pickerPrev').isEnabled()) await page.click('#pickerPrev');
	await expect(page.locator('#pickerYears .picker-cell:not([disabled])').first()).toHaveText('1951');
	await expect(page.locator('#pickerPrev')).toBeDisabled();
	await page.locator('#pickerYears .picker-cell', { hasText: '1951' }).click();
	await expect(page.locator('#pickerMonths .picker-cell').first(), 'January 1951 is partly supported').toBeEnabled();
	await page.locator('#pickerMonths .picker-cell').first().click();
	await expect(picker).not.toHaveAttribute('open');
	await expect(cell(page, '1951-01-07')).toHaveCount(0);
	await expect(cell(page, '1951-01-08')).toBeVisible();

	await button.click();
	while (await page.locator('#pickerNext').isEnabled()) await page.click('#pickerNext');
	await expect(page.locator('#pickerYears .picker-cell:not([disabled])').last()).toHaveText('2051');
	await expect(page.locator('#pickerNext')).toBeDisabled();
	await page.locator('#pickerYears .picker-cell', { hasText: '2051' }).click();
	await expect(page.locator('#pickerMonths .picker-cell').nth(2), 'March 2051 is outside the range').toBeDisabled();
	await page.keyboard.press('Escape');
});

test('midnight refresh keeps keyboard focus in the calendar', async ({ page }) => {
	await page.clock.install({ time: new Date('2027-02-06T23:59:00+08:00') });
	await page.goto('/');
	await expect(cell(page, TODAY)).toHaveClass(/today/);
	await tabIntoCalendar(page);
	expect(await focusedDate(page)).toBe(TODAY);
	await page.clock.runFor(2 * 60 * 1000);
	await expect(cell(page, '2027-02-07')).toHaveClass(/today/);
	expect(await focusedDate(page), 'focus survives the re-render').toBe(TODAY);
	await page.keyboard.press('ArrowRight');
	expect(await focusedDate(page)).toBe('2027-02-07');
});

test.describe('short window', () => {
	test.use({ viewport: { width: 1024, height: 480 } });
	test('period picker stays inside the viewport', async ({ page }) => {
		await openHome(page);
		await page.click('#periodButton');
		const box = await page.locator('#periodPicker').boundingBox();
		expect(box.y).toBeGreaterThanOrEqual(0);
		expect(box.y + box.height).toBeLessThanOrEqual(480);
		await expect(page.locator('#pickerMonths .picker-cell').last()).toBeInViewport();
	});
});
