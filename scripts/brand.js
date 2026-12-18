const { ASSET_VERSION } = require('./release-config');

const siteNames = { zh: '藏历 Zangli', tw: '藏曆 Zangli', en: 'Zangli' };

function renderBrand(prefix, name, badge = '') {
	return `<a class="brand" href="${prefix}"><img class="brand-mark" src="/icons/seal.svg?v=${ASSET_VERSION}" alt="" width="30" height="30"><span class="brand-text"><strong>${name}</strong><span class="brand-domain" lang="en" aria-hidden="true">zangli.org</span></span>${badge}</a>`;
}

function renderFavicons() {
	return `<link rel="icon" href="/favicon.ico?v=${ASSET_VERSION}" sizes="32x32"><link rel="icon" href="/icons/seal.svg?v=${ASSET_VERSION}" type="image/svg+xml">`;
}

module.exports = { siteNames, renderBrand, renderFavicons };
