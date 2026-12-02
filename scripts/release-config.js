const ASSET_VERSION = '20261201-1';

// 订阅 .ics 的 SEQUENCE 必须随发布单调递增（RFC 5545），不能只取版本末尾的修订号：
// 按“自 2000-01-01 起的天数 × 100 + 当日修订号”换算，每天最多 99 次发布。
function icsSequence(version = ASSET_VERSION) {
	const match = /^(\d{4})(\d{2})(\d{2})-(\d+)$/.exec(version);
	if (!match) throw new Error(`Invalid ASSET_VERSION: ${version}`);
	const [, year, month, day, revision] = match.map(Number);
	if (revision < 1 || revision > 99) throw new Error(`ASSET_VERSION revision must be 1–99: ${version}`);
	const days = (Date.UTC(year, month - 1, day) - Date.UTC(2000, 0, 1)) / 86400000;
	return days * 100 + revision;
}

module.exports = {
	ASSET_VERSION,
	YEAR_PAGES_LASTMOD: '2026-12-01',
	icsSequence
};
