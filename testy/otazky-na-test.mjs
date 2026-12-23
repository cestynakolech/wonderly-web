// Otázky na test (src/data/otazky-na-test.ts, OtazkyNaTest.astro):
//  1) každá stránka učiva fyziky 6.–9. ročníku má právě jednu otázku, otázka bez stránky není,
//  2) každé shrnutí má seznam a odkazuje jen na existující otázky svého ročníku, roční na všechny,
//  3) shrnutí jdou v pořadí čtvrtletní, pololetní, třičtvrtletní, roční a všechna mají kvíz,
//  4) vzorová odpověď je jen uvnitř <details class="ont-odpoved"> a ten se nikdy netiskne.
// Spuštění: node testy/otazky-na-test.mjs. Nejdřív se měřidlo samo ověří na podvrzích.
// S parametrem --dist zkontroluje navíc hotové stránky v dist/ (po npm run build).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';
import { parse as parseHtml } from 'parse5';
import postcss from 'postcss';
import { nactiData, vsechnaPodtemata } from './data.mjs';

const koren = fileURLToPath(new URL('../', import.meta.url));
const cti = (c) => readFileSync(koren + c, 'utf8');
const js = transformSync(cti('src/data/otazky-na-test.ts'), { loader: 'ts', format: 'esm' }).code;
const { otazkyNaTest, otazkyShrnuti } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
const { temata, kvizy } = await nactiData();
const komponenta = cti('src/components/skola2/OtazkyNaTest.astro');

const SHRNUTI = ['ctvrtletni-shrnuti', 'pololetni-shrnuti', 'trictvrtletni-shrnuti', 'rocni-shrnuti'];
const jeRocnik = (k) => /^fyzika\/[6-9]-rocnik\//.test(k);

export function zkontrolujData(otazky, shrnuti, klice, bloky) {
	const nalezy = [], uciva = klice.filter((k) => jeRocnik(k) && !k.includes('/shrnuti/'));
	if (uciva.length < 100) nalezy.push(`měřidlo vidí jen ${uciva.length} stránek učiva`);
	for (const k of uciva) if (!otazky[k]) nalezy.push(`${k}: stránka učiva nemá otázku na test`);
	for (const [k, o] of Object.entries(otazky)) {
		if (!uciva.includes(k)) nalezy.push(`${k}: otázka nepatří k žádné stránce učiva`);
		// Klíč je v objektu jen jednou, „právě jednu“ proto hlídá tvar: řetězec, ne seznam.
		for (const p of ['otazka', 'odpoved', 'musiZaznit']) if (typeof o[p] !== 'string' || !o[p].trim()) nalezy.push(`${k}: chybí ${p}`);
	}
	const zneni = Object.values(otazky).map((o) => o.otazka);
	for (const z of new Set(zneni.filter((x, i) => zneni.indexOf(x) !== i))) nalezy.push(`dvě stránky mají stejnou otázku „${z}“`);
	for (const r of ['6-rocnik', '7-rocnik', '8-rocnik', '9-rocnik']) {
		const naWebu = klice.filter((k) => k.startsWith(`fyzika/${r}/shrnuti/`)).map((k) => k.split('/')[3]).filter((s) => s.endsWith('-shrnuti'));
		if (naWebu.join() !== SHRNUTI.join()) nalezy.push(`${r}: shrnutí nejsou v pořadí ${SHRNUTI.join(', ')}`);
		for (const s of SHRNUTI) {
			const k = `fyzika/${r}/shrnuti/${s}`, seznam = shrnuti[k] ?? [];
			if (!seznam.length) nalezy.push(`${k}: nemá otázky na test`);
			if (!bloky[k]?.length) nalezy.push(`${k}: nemá kvíz`);
			if (new Set(bloky[k]).size !== (bloky[k] ?? []).length) nalezy.push(`${k}: otázka je v kvízu dvakrát`);
			if (new Set(seznam).size !== seznam.length) nalezy.push(`${k}: otázka na test je v seznamu dvakrát`);
			for (const x of seznam) if (!otazky[x] || !x.startsWith(`fyzika/${r}/`)) nalezy.push(`${k}: odkazuje na neexistující klíč ${x}`);
		}
		const rocni = shrnuti[`fyzika/${r}/shrnuti/rocni-shrnuti`] ?? [];
		for (const k of uciva) if (k.startsWith(`fyzika/${r}/`) && !rocni.includes(k)) nalezy.push(`${k}: chybí v ročním shrnutí`);
	}
	for (const k of Object.keys(shrnuti)) if (!klice.includes(k)) nalezy.push(`${k}: seznam otázek pro neexistující stránku`);
	return nalezy;
}

/** Pravidla @media print, která prvku s danou třídou dají display:none !important bez dalších podmínek. */
const netiskneSe = (css, trida) => {
	let ano = false;
	postcss.parse(css).walkAtRules('media', (m) => {
		if (m.params.trim() !== 'print') return;
		m.walkRules((r) => { if (r.selectors.includes(trida)) r.walkDecls('display', (d) => { if (d.value === 'none' && d.important) ano = true; }); });
	});
	return ano;
};
export function zkontrolujTisk(zdroj) {
	const nalezy = [];
	const css = zdroj.match(/<style[^>]*>([\s\S]*)<\/style>/)?.[1] ?? '';
	const html = zdroj.replace(/^---[\s\S]*?\n---/, '').replace(/<script[\s\S]*<\/script>|<style[\s\S]*<\/style>/g, '');
	const skript = zdroj.match(/<script[^>]*>([\s\S]*)<\/script>/)?.[1] ?? '';
	const bezOdpovedi = html.replace(/<details class="ont-odpoved">[\s\S]*?<\/details>/g, '');
	if (bezOdpovedi === html) nalezy.push('šablona nemá <details class="ont-odpoved">');
	if (/\.(odpoved|musiZaznit)\b/.test(bezOdpovedi)) nalezy.push('vzorová odpověď je i mimo <details class="ont-odpoved">');
	if (/<details[^>]*\bopen\b/.test(html)) nalezy.push('odpověď je od začátku rozbalená');
	if (!netiskneSe(css, '.ont-odpoved')) nalezy.push('@media print neskrývá .ont-odpoved');
	if (/ont-odpoved|\.open\b/.test(skript)) nalezy.push('skript sahá na odpovědi');
	return nalezy;
}
/** Hotová stránka: odpovědi jen v .ont-odpoved, počet otázek sedí, odkazy vedou na stránky učiva. */
export function zkontrolujStranku(html, klic) {
	const nalezy = [], text = (n) => n.value ?? (n.childNodes ?? []).map(text).join('');
	const at = (n, a) => n.attrs?.find((x) => x.name === a)?.value ?? '';
	const trida = (n, t) => at(n, 'class').split(/\s+/).includes(t);
	const vse = []; let oddil;
	const projdi = (n, uvnitr) => { if (trida(n, 'ont')) oddil = n; const u = uvnitr || trida(n, 'ont-odpoved'); vse.push([n, u]); (n.childNodes ?? []).forEach((d) => projdi(d, u)); };
	projdi(parseHtml(html), false);
	if (!oddil) return [`${klic}: chybí oddíl Otázky na test`];
	const mimo = vse.filter(([n, u]) => !u && n.nodeName === '#text').map(([n]) => n.value).join('\n');
	const seznam = otazkyShrnuti[klic];
	if (vse.filter(([n]) => trida(n, 'ont-otazka')).length !== seznam.length) nalezy.push(`${klic}: jiný počet otázek než v datech`);
	const odkazy = vse.filter(([n]) => trida(n, 'ont-odkaz')).map(([n]) => new URL(at(n, 'href'), `https://x/${klic}/`).pathname);
	for (const k of seznam) {
		if (!mimo.includes(otazkyNaTest[k].otazka)) nalezy.push(`${klic}: chybí otázka ${k}`);
		if (mimo.includes(otazkyNaTest[k].odpoved) || mimo.includes(otazkyNaTest[k].musiZaznit)) nalezy.push(`${klic}: odpověď ${k} je vidět mimo <details>`);
		if (!odkazy.includes(`/${k}/`)) nalezy.push(`${klic}: chybí odkaz na učivo ${k}`);
	}
	return nalezy;
}

const klice = vsechnaPodtemata(temata).map((p) => p.klic);
// ---- podvrhy: každý musí měřidlo najít ----
const kopie = () => structuredClone({ o: otazkyNaTest, s: otazkyShrnuti });
const prvni = Object.keys(otazkyNaTest)[0], druha = Object.keys(otazkyNaTest)[1], pololeti = 'fyzika/7-rocnik/shrnuti/pololetni-shrnuti';
const podvrhy = {
	'stránka bez otázky': (d) => { delete d.o[prvni]; },
	'otázka bez stránky': (d) => { d.o['fyzika/6-rocnik/sila/neexistuje'] = d.o[prvni]; },
	'dvě otázky u jedné stránky': (d) => { d.o[prvni].otazka = ['A?', 'B?']; },
	'stejná otázka u dvou stránek': (d) => { d.o[druha].otazka = d.o[prvni].otazka; },
	'neexistující klíč ve shrnutí': (d) => { d.s[pololeti].push('fyzika/7-rocnik/sily-kolem-nas/neexistuje'); },
	'klíč cizího ročníku': (d) => { d.s[pololeti].push(prvni); },
	'opakovaný klíč': (d) => { d.s[pololeti].push(d.s[pololeti][0]); },
	'shrnutí bez otázek': (d) => { d.s[pololeti] = []; },
	'neúplné roční shrnutí': (d) => { d.s['fyzika/6-rocnik/shrnuti/rocni-shrnuti'].pop(); },
};
for (const [nazev, zkaz] of Object.entries(podvrhy)) { const d = kopie(); zkaz(d); assert(zkontrolujData(d.o, d.s, klice, kvizy).length > 0, `podvrh neodhalen: ${nazev}`); }
assert(zkontrolujData(otazkyNaTest, otazkyShrnuti, [...klice].reverse(), kvizy).length > 0, 'podvrh neodhalen: pořadí shrnutí');
assert(zkontrolujData(otazkyNaTest, otazkyShrnuti, klice, { ...kvizy, [pololeti]: [] }).length > 0, 'podvrh neodhalen: shrnutí bez kvízu');
const mutace = {
	'odpověď mimo details': ['<span>{o.otazka}</span>', '<span>{o.otazka}</span><b>{o.odpoved}</b>'],
	'rozbalená odpověď': ['<details class="ont-odpoved">', '<details class="ont-odpoved" open>'],
	'odpověď se tiskne': ['.ont-odpoved,\n\t\t.ont-ovladani', '.ont-ovladani'],
	'tisk bez !important': ['.ont-vyber {\n\t\t\tdisplay: none !important', '.ont-vyber {\n\t\t\tdisplay: none'],
};
for (const [nazev, [z, na]] of Object.entries(mutace)) {
	assert(komponenta.includes(z), `mutace „${nazev}“ nemá v komponentě co změnit`);
	assert(zkontrolujTisk(komponenta.replace(z, na)).length > 0, `podvrh neodhalen: ${nazev}`);
}

// ---- skutečná data ----
const nalezy = [...zkontrolujData(otazkyNaTest, otazkyShrnuti, klice, kvizy), ...zkontrolujTisk(komponenta)];
let stranek = 0;
if (process.argv.includes('--dist')) for (const k of Object.keys(otazkyShrnuti)) {
	const html = cti(`dist/skola2/${k}/index.html`);
	const o = otazkyNaTest[otazkyShrnuti[k][0]];
	assert(zkontrolujStranku(html.replace('</h1>', `</h1><p>${o.odpoved}</p>`), k).length > 0, 'podvrh neodhalen: odpověď ve stránce');
	nalezy.push(...zkontrolujStranku(html, k));
	stranek++;
}
if (nalezy.length) { console.error(`❌ Otázky na test: ${nalezy.length} nálezů\n- ${nalezy.join('\n- ')}`); process.exit(1); }
console.log(`✅ Otázky na test: ${Object.keys(otazkyNaTest).length} otázek, ${Object.keys(otazkyShrnuti).length} shrnutí, ${Object.keys(podvrhy).length + 2 + Object.keys(mutace).length} podvrhů odhaleno${stranek ? `, ${stranek} hotových stránek` : ''}.`);
