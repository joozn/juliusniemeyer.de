// Holt den veröffentlichten Website-Stand (website/1) aus SPINE und schreibt ihn in die Form, die build.js kennt:
//   .spine/content/*.json  und  .spine/images/*.webp
// Danach bauen:  CONTENT_DIR=.spine/content IMG_ROOT=.spine node build.js
// Umgebung: SPINE_URL (Pflicht, z. B. http://127.0.0.1:3002), SPINE_CHANNEL (Standard juliusniemeyer),
//           SPINE_MIN_VERSION (nur Ereignis spine-publish: so lange neu holen, bis die Version mindestens so hoch ist, höchstens ~90 s),
//           SPINE_PREVIEW (Vorschau-Token für den Entwurf, optional), SPINE_IMAGE_SIZE (sm|md|lg, Standard lg).
// Rechtstexte und Shop-Beispieldaten bleiben in content/ (siehe docs/spine/website-format.md).
const fs = require('fs');
const path = require('path');

const SPINE_URL = (process.env.SPINE_URL || '').replace(/\/$/, '');
const CHANNEL = process.env.SPINE_CHANNEL || 'juliusniemeyer';
const SIZE = process.env.SPINE_IMAGE_SIZE || 'lg';
const OUT = path.join(__dirname, '..', '.spine');

const die = (m) => {
	console.error(`fetch-spine: ${m}`);
	process.exit(1);
};
if (!SPINE_URL) die('SPINE_URL fehlt');

// {en, de} -> key + key_de (so liest build.js seine Felder)
const flat = (o, key, l = {}) => {
	if (l.en != null) o[key] = l.en;
	if (l.de) o[key + '_de'] = l.de;
};
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function main() {
	const url = `${SPINE_URL}/api/public/site/${CHANNEL}` + (process.env.SPINE_PREVIEW ? `?preview=${encodeURIComponent(process.env.SPINE_PREVIEW)}` : '');
	// Der Endpunkt hat max-age=60: direkt nach dem Veröffentlichen kann noch die alte Fassung kommen.
	const min = Number(process.env.SPINE_MIN_VERSION) || 0;
	let d;
	for (let i = 0; ; i++) {
		const res = await fetch(url, { cache: 'no-store' });
		if (!res.ok) die(`${url} -> ${res.status}`);
		d = await res.json();
		if (!min || d.version >= min) break;
		if (i >= 9) die(`Version ${d.version} < erwartet ${min} nach ~90 s, Abbruch`);
		console.log(`Version ${d.version} < ${min}, warte 10 s …`);
		await new Promise((r) => setTimeout(r, 10000));
	}
	if (d.format !== 'website/1') die(`unbekanntes Format: ${d.format}`);
	console.log(`SPINE ${CHANNEL}: version ${d.version}${d.preview ? ' (Vorschau)' : ''}`);

	fs.rmSync(OUT, { recursive: true, force: true });
	fs.mkdirSync(path.join(OUT, 'content', 'works'), { recursive: true });
	fs.mkdirSync(path.join(OUT, 'images'), { recursive: true });
	const write = (f, o) => fs.writeFileSync(path.join(OUT, 'content', f), JSON.stringify(o, null, '\t') + '\n');

	const s = d.site || {};
	const site = {
		aktuell: s.announcement?.text?.en || '',
		aktuell_bis: s.announcement?.until || '',
		footer_credit: s.footerCredit,
		email: s.email,
	};
	if (d.publishedAt) site.stand = d.publishedAt; // Datum oben rechts
	flat(site, 'footer_quote', s.footerQuote);
	flat(site, 'description', s.description);
	if (s.announcement?.text?.de) site.aktuell_de = s.announcement.text.de;
	write('site.json', site);

	const st = d.texts?.statement || {};
	const statement = {};
	flat(statement, 'title', st.title);
	(st.columns || []).forEach((c, i) => flat(statement, `column_${i + 1}`, c));
	write('statement.json', statement);

	const cv = {};
	(d.texts?.cv?.columns || []).forEach((c, i) => flat(cv, `column_${i + 1}`, c));
	write('cv.json', cv);

	const jobs = [];
	for (const g of d.groups || []) {
		const group = {};
		flat(group, 'title', g.title);
		flat(group, 'intro', g.intro);
		group.images = g.items.map((it) => {
			const name = `${slug(g.key)}-${slug(it.fig)}.webp`;
			const src = it.image?.urls?.[SIZE];
			if (!src) die(`Bild ohne URL (${SIZE}): ${it.fig}`);
			jobs.push({ name, url: new URL(src, SPINE_URL).href });
			const o = { image: `/images/${name}`, fig: it.fig };
			flat(o, 'caption', it.caption);
			if (it.work) o.work = it.work;
			return o;
		});
		write(`works/${g.key}.json`, group);
	}

	let n = 0;
	const worker = async () => {
		while (jobs.length) {
			const j = jobs.shift();
			const r = await fetch(j.url);
			if (!r.ok) die(`${j.url} -> ${r.status}`);
			fs.writeFileSync(path.join(OUT, 'images', j.name), Buffer.from(await r.arrayBuffer()));
			n++;
		}
	};
	await Promise.all(Array.from({ length: 6 }, worker));
	console.log(`geschrieben: ${OUT} (${d.groups.length} Gruppen, ${n} Bilder)`);
}

main().catch((e) => die(e.message));
