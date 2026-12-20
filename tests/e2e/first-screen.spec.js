// 首屏版式（D015）：今天 → 下一殊胜日 → 完整月历，三个低频工具默认收起且互斥展开。
const { test, expect } = require('@playwright/test');
const { TODAY, watchErrors, openHome, cell } = require('./helpers');

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
	test.describe(`${viewport.width}×${viewport.height}`, () => {
		test.use({ viewport });

		test('today card and the whole calendar fit in the first screen', async ({ page }) => {
			const errors = watchErrors(page);
			await openHome(page);
			await expect(page.locator('.brand')).toHaveAccessibleName('藏历 Zangli');
			await expect(page.locator('#selectedDay')).toContainText('2027');
			await expect(cell(page, TODAY)).toHaveClass(/today/);
			const box = await page.locator('.calendar-table').boundingBox();
			expect(box.y).toBeGreaterThanOrEqual(0);
			expect(box.y + box.height, 'calendar bottom inside the first screen').toBeLessThanOrEqual(viewport.height);
			expect(await page.evaluate(() => document.documentElement.scrollWidth), 'no horizontal scroll').toBeLessThanOrEqual(viewport.width);
			if (viewport.width >= 1000) {
				const main = await page.locator('main').boundingBox();
				expect(main.width, 'max content width 1000px (D003)').toBeLessThanOrEqual(1000);
			}
			expect(errors).toEqual([]);
		});

		test('tools start collapsed and open one at a time', async ({ page }) => {
			await openHome(page);
			const tabs = ['#annualTab', '#reverseTab', '#aboutTab'];
			const panels = ['#annualPanel', '#reversePanel', '#aboutPanel'];
			for (const tab of tabs) await expect(page.locator(tab)).toHaveAttribute('aria-expanded', 'false');
			for (const panel of panels) await expect(page.locator(panel)).toBeHidden();
			await expect(page.locator('#annualList li'), 'annual list is built lazily').toHaveCount(0);

			for (let index = 0; index < tabs.length; index++) {
				await page.click(tabs[index]);
				for (let other = 0; other < tabs.length; other++) {
					await expect(page.locator(tabs[other])).toHaveAttribute('aria-expanded', String(other === index));
					if (other === index) await expect(page.locator(panels[other])).toBeVisible();
					else await expect(page.locator(panels[other])).toBeHidden();
				}
			}
			await expect(page.locator('#annualList li').first()).toBeAttached();
			await page.click('#aboutTab');
			for (const panel of panels) await expect(page.locator(panel)).toBeHidden();
		});

		test('changing month keeps the today card, scroll position and history', async ({ page }) => {
			await openHome(page);
			const todayCard = await page.locator('#selectedDayContent').textContent();
			const before = await page.evaluate(() => ({ scrollY, length: history.length, href: location.href }));
			const title = await page.locator('#monthTitle').innerText();
			// 用键盘按：鼠标点击在机器繁忙时可能因 toast 等遮挡被 Playwright 自动滚动，测到的就不是页面自己的行为。
			await page.locator('#nextMonthButton').focus();
			await page.keyboard.press('Enter');
			await expect(page.locator('#monthTitle')).not.toHaveText(title);
			await expect(cell(page, '2027-03-01')).toBeVisible();
			await expect(page.locator('#selectedDayContent')).toHaveText(todayCard);
			const after = await page.evaluate(() => ({ scrollY, length: history.length, href: location.href }));
			expect(after.scrollY).toBe(before.scrollY);
			expect(after.length, 'month changes do not add history entries (D020)').toBe(before.length);
			await page.click('#todayButton');
			await expect(cell(page, TODAY)).toHaveClass(/today/);
		});

		// D032：桌面端印记与事件名同一行（最多两行），手机端只留印记圆点。
		test('event names in cells follow the viewport rule', async ({ page }) => {
			await openHome(page);
			const eventCell = cell(page, TODAY);
			const names = eventCell.locator('.cell-event');
			if (viewport.width < 768) {
				await expect(names.first(), 'no long event names on mobile').toBeHidden();
				await expect(eventCell.locator('.cell-markers')).toBeVisible();
			} else {
				await expect(names, 'the observance and the eclipse each get a line').toHaveCount(2);
				for (const line of await names.all()) {
					const mark = await line.locator('i').boundingBox();
					const text = await line.locator('span').boundingBox();
					expect(mark.x + mark.width, 'mark sits before its name').toBeLessThanOrEqual(text.x);
					expect(Math.abs(mark.y + mark.height / 2 - (text.y + text.height / 2)), 'mark and name share a line').toBeLessThan(3);
				}
				await expect(eventCell.locator('.cell-markers')).toBeHidden();
			}
			const box = await eventCell.boundingBox();
			const lastLine = await eventCell.locator(viewport.width < 768 ? '.cell-markers' : '.cell-event').last().boundingBox();
			expect(lastLine.y + lastLine.height, 'cell content stays inside the cell').toBeLessThanOrEqual(box.y + box.height);
		});

		test('hair-cutting days stay hidden until the legend toggle turns them on', async ({ page }) => {
			await openHome(page);
			const ring = viewport.width < 768 ? '.cell-markers .haircut-marker' : '.cell-haircut';
			const marks = page.locator(`.calendar-table ${ring}`);
			expect(await marks.count()).toBeGreaterThan(0);
			await expect(marks.first()).toBeHidden();
			await page.click('#haircutToggle');
			await expect(page.locator('#haircutToggle')).toHaveAttribute('aria-pressed', 'true');
			await expect(marks.first()).toBeVisible();
			await page.reload();
			await expect(page.locator('#haircutToggle'), 'the choice is remembered').toHaveAttribute('aria-pressed', 'true');
			await expect(marks.first()).toBeVisible();
		});
	});
}
