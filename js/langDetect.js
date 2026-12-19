(function () {
	// 保存过的深浅色在首帧之前生效；这个脚本在 <head> 里同步执行，其余脚本都是 defer。
	try {
		const theme = localStorage.getItem('zangli-theme');
		if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme;
	} catch (error) {}

	const { pathname, search, hash } = location;
	if (/^\/zh-tw(?:\/|$)/i.test(pathname)) {
		window.zangliRedirecting = true;
		location.replace(pathname.replace(/^\/zh-tw/i, '/tw') + search + hash);
		return;
	}

	if (pathname !== '/' && pathname !== '/index.html') return;
	// 搜索引擎爬虫、Search Console 实时检测工具与 AI 检索代理的浏览器语言通常是 en-US。
	// 让它们留在所请求的地址，否则根首页会被客户端重定向到 /en/（丢失根首页标题与 WebSite 声明）。
	if (/bot|crawl|spider|slurp|bingpreview|google-inspectiontool|googleother|google-extended|chatgpt-user|claude-user|perplexity-user/i.test(navigator.userAgent || '')) return;

	let preference = '';
	try { preference = localStorage.getItem('zangli-language') || ''; } catch (error) {}
	if (!preference) {
		const languages = navigator.languages || [navigator.language || ''];
		const first = String(languages[0] || '').toLowerCase();
		if (/^zh-(tw|hk|mo|hant)/.test(first)) preference = 'tw';
		else if (first && !/^zh(?:-|$)/.test(first)) preference = 'en';
	}
	// 手动选过的语言同样适用于根地址；选过简体（zh-cn）时留在这里。
	if (preference === 'tw' || preference === 'en') {
		window.zangliRedirecting = true;
		location.replace(`/${preference}/${search}${hash}`);
	}
})();
