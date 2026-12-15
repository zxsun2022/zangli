// 端到端测试用的静态服务器：按 Cloudflare Pages 的规则提供 dist/。
// 读取 dist/_redirects（301 跳转与 200 改写），目录补斜杠，找不到文件时返回 404 状态和最近一层的 404.html。
// 只用于本地与 CI 测试，不是部署方案。
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(process.argv[2] || 'dist');
const port = Number(process.argv[3] || 4173);
const types = {
	'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
	'.pdf': 'application/pdf', '.ics': 'text/calendar; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8'
};

const rules = fs.readFileSync(path.join(root, '_redirects'), 'utf8').split('\n')
	.map(line => line.trim()).filter(line => line && !line.startsWith('#'))
	.map(line => { const [from, to, status] = line.split(/\s+/); return { from, to, status: Number(status || 302) }; });

function matchRule(pathname) {
	for (const rule of rules) {
		if (rule.from.endsWith('/*')) {
			const prefix = rule.from.slice(0, -1);
			if (pathname.startsWith(prefix)) return { ...rule, target: rule.to.replace(':splat', pathname.slice(prefix.length)) };
		} else if (pathname === rule.from) return { ...rule, target: rule.to };
	}
	return null;
}

function fileFor(pathname) {
	const file = path.join(root, pathname);
	if (!file.startsWith(root)) return null;
	if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
	const index = path.join(file, 'index.html');
	return fs.existsSync(index) ? index : null;
}

function send(res, status, file) {
	res.writeHead(status, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
	fs.createReadStream(file).pipe(res);
}

http.createServer((req, res) => {
	const url = new URL(req.url, 'http://localhost');
	let pathname = decodeURIComponent(url.pathname);
	const rule = matchRule(pathname);
	if (rule && rule.status >= 300) { res.writeHead(rule.status, { Location: rule.target + url.search }); return res.end(); }
	if (rule) pathname = rule.target;
	const file = fileFor(pathname);
	if (file && file.endsWith('index.html') && !pathname.endsWith('/') && !pathname.endsWith('.html')) {
		res.writeHead(308, { Location: pathname + '/' + url.search }); return res.end();
	}
	if (file) return send(res, 200, file);
	// 与 Pages 相同：从请求所在目录向上找最近的 404.html。
	let dir = path.posix.dirname(pathname.endsWith('/') ? pathname + 'x' : pathname);
	for (;;) {
		const notFound = path.join(root, dir, '404.html');
		if (fs.existsSync(notFound)) return send(res, 404, notFound);
		if (dir === '/') break;
		dir = path.posix.dirname(dir);
	}
	res.writeHead(404); res.end('Not found');
}).listen(port, () => console.log(`Serving ${root} at http://localhost:${port}`));
