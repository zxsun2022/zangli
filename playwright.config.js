// 浏览器端到端测试（npm run test:e2e）。先由 npm run build 生成 dist/，再用 tests/e2e/server.js 按 Cloudflare Pages 规则提供。
const { defineConfig } = require('@playwright/test');

const port = 4173;
module.exports = defineConfig({
	testDir: 'tests/e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
	use: {
		baseURL: `http://localhost:${port}`,
		browserName: 'chromium',
		// 固定语言与时区：根地址会按浏览器语言跳转，“今天”按时区计算。
		locale: 'zh-CN',
		timezoneId: 'Asia/Shanghai',
		trace: 'retain-on-failure'
	},
	webServer: {
		command: `node tests/e2e/server.js dist ${port}`,
		url: `http://localhost:${port}/`,
		reuseExistingServer: !process.env.CI
	}
});
