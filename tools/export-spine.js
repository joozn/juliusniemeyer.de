// Erzeugt aus content/*.json das Website-JSON-Format v1 (Entwurf, Vertrag mit SPINE).
// Zweck: Ist-Stand der Seite 1:1 an SPINE zum Import geben. Aufruf: node tools/export-spine.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, 'content', f), 'utf8'));
const loc = (o, k) => {
	const v = { en: o[k] ?? '' };
	if (o[k + '_de']) v.de = o[k + '_de'];
	return v;
};

const site = read('site.json');
const groupsSrc = [
	['installation', 'works/installation.json'],
	['flat-works', 'works/flat-works.json'],
	['other', 'works/other.json'],
];
const out = {
	format: 'website/1',
	channel: 'juliusniemeyer',
	locales: ['en', 'de'],
	defaultLocale: 'en',
	site: {
		email: site.email,
		description: loc(site, 'description'),
		footerQuote: loc(site, 'footer_quote'),
		footerCredit: site.footer_credit,
		announcement: site.aktuell ? { text: { en: site.aktuell }, until: site.aktuell_bis || null } : null,
	},
	groups: groupsSrc.map(([key, file]) => {
		const g = read(file);
		return {
			key,
			title: loc(g, 'title'),
			intro: loc(g, 'intro'),
			items: g.images.map((im) => ({
				fig: im.fig,
				image: { file: im.image.replace(/^\/images\//, '') },
				caption: loc(im, 'caption'),
			})),
		};
	}),
	texts: {},
};
const st = read('statement.json');
out.texts.statement = { title: loc(st, 'title'), columns: [loc(st, 'column_1'), loc(st, 'column_2')] };
const cv = read('cv.json');
out.texts.cv = { columns: ['column_1', 'column_2', 'column_3'].filter((k) => cv[k] != null).map((k) => loc(cv, k)) };

const target = path.join(root, 'docs', 'spine', 'website-ist-stand.json');
fs.writeFileSync(target, JSON.stringify(out, null, '\t') + '\n');
console.log('geschrieben:', target, '–', out.groups.map((g) => `${g.key}:${g.items.length}`).join(', '));
