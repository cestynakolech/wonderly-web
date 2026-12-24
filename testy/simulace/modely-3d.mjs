#!/usr/bin/env node
// Zapojení 3D modelů: src/data/modely3d.ts + src/components/skola2/stroje3d/ + Modely3D.astro.
// Jeden test pro všechny modely; nový model se kontroluje sám, nic se sem nepřipisuje.
//
// Co se hlídá:
//  1. mapa: klíč je skutečné podtéma, model má složku s popis.js a model.js, nic není dvakrát,
//  2. popis.js: povinné texty, jedinečné díly, kroky a „odkryj“ ukazují na díly, které existují, obrázek bez WebGL,
//  3. nic z cizích serverů: žádná adresa http ve zdroji, import jen z three a z vlastních souborů,
//  4. styl: každý selektor začíná .m3 a každý @keyframes m3- (model nesmí změnit zbytek stránky),
//  5. three přesnou verzí a s licencí, stránka vykreslí komponentu jen tam, kde model je.
// Pohyb, klepnutí a vzhled měří prohlížeč (over-web.mjs u podkladů modelu), ne tento test.
//
// Podvrhy: test si při každém běhu sám podstrčí vady; neodhalený podvrh = pád.
import { readFileSync, readdirSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import postcss from 'postcss';
import { nactiData } from '../data.mjs';

const koren = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const stroje = join(koren, 'src/components/skola2/stroje3d');
const cti = (...c) => readFileSync(join(koren, ...c), 'utf8');

async function nactiMapu() {
	const docasny = mkdtempSync(join(tmpdir(), 'modely3d-'));
	try {
		await build({ entryPoints: [join(koren, 'src/data/modely3d.ts')], outfile: join(docasny, 'm.mjs'), format: 'esm', logLevel: 'silent' });
		return (await import(pathToFileURL(join(docasny, 'm.mjs')).href)).modely3d;
	} finally {
		rmSync(docasny, { recursive: true, force: true });
	}
}

const zdroje = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? zdroje(join(d, e.name)) : /\.(js|css)$/.test(e.name) ? [join(d, e.name)] : []));

/** Vrátí seznam vad; prázdný = v pořádku. */
function vady({ mapa, podtemata, modely, soubory, styl, balicek, licence, stranka }) {
	const v = [];
	for (const [klic, slugy] of Object.entries(mapa)) {
		if (!podtemata.has(klic)) v.push(`mapa: podtéma ${klic} neexistuje`);
		if (!Array.isArray(slugy) || !slugy.length) { v.push(`mapa: ${klic} nemá žádný model`); continue; }
		if (new Set(slugy).size !== slugy.length) v.push(`mapa: ${klic} má model dvakrát`);
		for (const s of slugy) if (!modely.has(s)) v.push(`mapa: ${klic} chce model ${s}, který nemá složku s popis.js a model.js (nebo takové nastavení)`);
	}
	for (const [slug, p] of modely) {
		const chyba = (t) => v.push(`${slug}: ${t}`);
		if (p?.id !== slug) chyba(`id v popis.js je „${p?.id}“, má být jako složka`);
		for (const k of ['nadpis', 'uvod', 'zjednoduseni', 'popisObrazu']) if (typeof p?.[k] !== 'string' || !p[k].trim()) chyba(`chybí text ${k}`);
		const dily = p?.dily ?? [], id = new Set(dily.map((d) => d.id));
		if (!dily.length || id.size !== dily.length) chyba('díly chybí nebo se opakují');
		for (const d of dily) {
			for (const k of ['nazev', 'pohyb', 'veta']) if (!d[k]?.trim()) chyba(`díl ${d.id} nemá ${k}`);
			if (!/^#[0-9a-f]{6}$/i.test(d.barva)) chyba(`díl ${d.id} nemá barvu #rrggbb`);
			if (d.rozlozeni?.length !== 3 || !d.rozlozeni.every(Number.isFinite)) chyba(`díl ${d.id} nemá rozlozeni [x, y, z]`);
			for (const o of [...(d.odkryj ?? []), ...(d.odkryjVRezu ?? [])]) if (!id.has(o)) chyba(`díl ${d.id} odkrývá neznámý díl ${o}`);
		}
		if (!p?.kroky?.length) chyba('nemá kroky');
		for (const k of p?.kroky ?? []) {
			if (!k.nazev?.trim() || !k.veta?.trim() || !Array.isArray(k.dily)) chyba(`krok „${k.nazev}“ není úplný`);
			for (const o of [...(k.dily ?? []), ...(k.odkryj ?? [])]) if (!id.has(o)) chyba(`krok „${k.nazev}“ ukazuje na neznámý díl ${o}`);
		}
		const varianty = new Set((p?.varianty ?? []).map((x) => x.id));
		if (p?.varianty && (varianty.size < 2 || !p.nazevVariant?.trim() || p.varianty.some((x) => !x.nazev?.trim()))) chyba('varianty nejsou úplné (aspoň dvě různé, názvy, nazevVariant)');
		for (const x of [p?.vychoziVarianta, ...dily.flatMap((d) => d.varianty ?? []), ...(p?.kroky ?? []).map((k) => k.varianta)]) if (x != null && !varianty.has(x)) chyba(`neznámá varianta ${x}`);
		for (const x of p?.varianty ?? []) for (const o of Object.keys(x.dily ?? {})) if (!id.has(o)) chyba(`varianta ${x.id} mění neznámý díl ${o}`);
		for (const k of ['slozeny', 'rozlozeny']) if (p?.pohled?.[k]?.length !== 2) chyba(`chybí pohled ${k}`);
		if (!/^<svg [^>]*viewBox=/.test(p?.nahrada?.() ?? '')) chyba('nahrada() nevrací obrázek SVG');
	}
	for (const [cesta, text] of soubory) {
		if (/\bhttps?:|["'`(]\/\//.test(text.replace(/http:\/\/www\.w3\.org\/\w+(\/\w+)*/g, ''))) v.push(`${cesta}: adresa cizího serveru`);
		for (const m of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)) if (!/^(\.{1,2}\/|three$|three\/addons\/)/.test(m[1])) v.push(`${cesta}: nedovolený import ${m[1]}`);
	}
	if (!/export function spust\(koren, model\b/.test(soubory.get('jadro/ovladani.js') ?? '') || !/\bzrus\(\)/.test(soubory.get('jadro/scena.js') ?? '')) v.push('jádro nemá spust(koren, model) a zrus(), na kterých stojí web/nacteni.js');
	if (!/\bzrus\(\) \{[^\n]*\bmodel\.uklid\?\.\(\)/.test(soubory.get('jadro/scena.js') ?? '')) v.push('jádro při uvolnění nevolá model.uklid()');
	let pravidel = 0;
	// uvnitř @keyframes nejsou selektory, ale místa v čase (from, to, 50%); název platí pro celou stránku, proto začíná m3
	const vPohybu = (r) => r.parent.type === 'atrule' && /keyframes$/i.test(r.parent.name);
	const sheet = postcss.parse(styl);
	sheet.walkAtRules(/keyframes$/i, (r) => { if (!/^m3-/.test(r.params)) v.push(`styl: @keyframes „${r.params}“ nezačíná m3-`); });
	sheet.walkRules((r) => { if (vPohybu(r)) return; pravidel++; for (const s of r.selectors) if (!/^\.m3(?![\w])/.test(s)) v.push(`styl: selektor „${s}“ nezačíná .m3`); });
	if (!pravidel) v.push('styl je prázdný');
	if (!/^\d+\.\d+\.\d+$/.test(balicek.dependencies?.three ?? '')) v.push('three není v package.json přesnou verzí');
	if (!/MIT License[\s\S]*three\.js authors[\s\S]*Permission is hereby granted/.test(licence)) v.push('chybí plné znění licence three.js');
	if (!stranka.includes('{modely && <Modely3D slugy={modely} />}')) v.push('stránka podtématu nevykresluje Modely3D podle mapy');
	return v;
}

const { temata } = await nactiData();
const podtemata = new Set(Object.entries(temata).flatMap(([k, t]) => t.flatMap((x) => (x.podtemata ?? []).map((p) => `${k}/${x.slug}/${p.slug}`))));
const modely = new Map();
for (const slug of readdirSync(join(stroje, 'modely')).filter((s) => !s.startsWith('.'))) {
	const slozka = join(stroje, 'modely', slug);
	if (existsSync(join(slozka, 'popis.js')) && existsSync(join(slozka, 'model.js'))) modely.set(slug, (await import(pathToFileURL(join(slozka, 'popis.js')).href)).popis);
}
const mapa = await nactiMapu();
for (const s of new Set(Object.values(mapa).flat())) { // nastavení „slozka--nastaveni“
	const [slozka, nastaveni] = s.split('--');
	if (!nastaveni || !modely.has(slozka)) continue;
	try { modely.set(s, (await import(pathToFileURL(join(stroje, 'modely', slozka, 'popis.js')).href)).popisPro(nastaveni)); } catch { /* chybějící nastavení ohlásí kontrola mapy */ }
}
const data = {
	mapa, podtemata, modely,
	soubory: new Map(zdroje(stroje).map((c) => [c.slice(stroje.length + 1), readFileSync(c, 'utf8')])),
	styl: zdroje(stroje).filter((c) => c.endsWith('.css')).map((c) => readFileSync(c, 'utf8')).join('\n'),
	balicek: JSON.parse(cti('package.json')),
	licence: cti('src/components/skola2/stroje3d/web/LICENSE-three.txt'),
	stranka: cti('src/pages/skola2/[predmet]/[rocnik]/[tema]/[podtema]/index.astro'),
};

let spatne = 0;
const over = (co, ok, info = '') => { if (!ok) spatne++; console.log(`${ok ? '✅' : '❌'} ${co}${ok || !info ? '' : ': ' + info}`); };

const zapojene = new Set(Object.values(data.mapa).flat());
over(`modelů ${modely.size}, zapojených ${zapojene.size}, stránek ${Object.keys(data.mapa).length}`, modely.size > 0 && zapojene.size > 0);
const nalez = vady(data);
over('skutečné zapojení bez vad', !nalez.length, nalez.join(' | '));
for (const s of modely.keys()) if (!zapojene.has(s)) console.log(`   model ${s} má složku, ale není v src/data/modely3d.ts`);

const pohyb = vady({ ...data, styl: `${data.styl}\n@keyframes m3-tep { from { opacity: 0; } 50% { opacity: .5; } to { opacity: 1; } }` });
over('zdravý styl s @keyframes projde', !pohyb.length, pohyb.join(' | '));

const [klic] = Object.keys(data.mapa), [slug, popis] = [...modely][0];
const sPopisem = (zmena) => ({ ...data, modely: new Map([[slug, { ...popis, ...zmena }]]), mapa: { [klic]: [slug] } });
const seSouborem = (text) => ({ ...data, soubory: new Map([['x.js', text]]) });
for (const [co, podvrh, ceka] of [
	['neznámé podtéma', { ...data, mapa: { 'fyzika/8-rocnik/nic/nic': [slug] } }, 'neexistuje'],
	['model bez složky', { ...data, mapa: { [klic]: ['neni'] } }, 'nemá složku'],
	['model dvakrát', { ...data, mapa: { [klic]: [slug, slug] } }, 'dvakrát'],
	['prázdný seznam', { ...data, mapa: { [klic]: [] } }, 'žádný model'],
	['jiné id', sPopisem({ id: 'jiny' }), 'má být jako složka'],
	['chybí zjednodušení', sPopisem({ zjednoduseni: '' }), 'zjednoduseni'],
	['dva stejné díly', sPopisem({ dily: [popis.dily[0], popis.dily[0]] }), 'opakují'],
	['díl bez věty', sPopisem({ dily: popis.dily.map((d, i) => (i ? d : { ...d, veta: '' })) }), 'nemá veta'],
	['krok na neznámý díl', sPopisem({ kroky: [{ ...popis.kroky[0], dily: ['neni'] }] }), 'neznámý díl'],
	['krok bez seznamu dílů', sPopisem({ kroky: [{ ...popis.kroky[0], dily: undefined }] }), 'není úplný'],
	['neznámá varianta', sPopisem({ varianty: [{ id: 'a', nazev: 'A' }, { id: 'b', nazev: 'B' }], nazevVariant: 'Druh', vychoziVarianta: 'c' }), 'neznámá varianta'],
	['jediná varianta', sPopisem({ varianty: [{ id: 'a', nazev: 'A' }], nazevVariant: 'Druh' }), 'varianty nejsou úplné'],
	['neznámé nastavení', { ...data, mapa: { [klic]: [`${slug}--neni`] } }, 'nemá složku'],
	['bez náhradního obrázku', sPopisem({ nahrada: () => '' }), 'nevrací obrázek'],
	['jádro bez zrus()', { ...data, soubory: new Map([...data.soubory, ['jadro/scena.js', '']]) }, 'jádro nemá'],
	['jádro bez úklidu modelu', { ...data, soubory: new Map([...data.soubory, ['jadro/scena.js', 'zrus() {}']]) }, 'nevolá model.uklid'],
	['cizí server', seSouborem("fetch('https://cdn.priklad.cz/a.js')"), 'cizího serveru'],
	['cizí balíček', seSouborem("import x from 'gsap';"), 'nedovolený import'],
	['styl na celou stránku', { ...data, styl: `${data.styl}\nbutton { color: red; }` }, 'nezačíná .m3'],
	['styl podobného jména', { ...data, styl: '.m3x { color: red; }' }, 'nezačíná .m3'],
	['pohyb s cizím jménem', { ...data, styl: `${data.styl}\n@keyframes tep { to { opacity: 1; } }` }, 'nezačíná m3-'],
	['nepřesná verze', { ...data, balicek: { dependencies: { three: '^0.188.0' } } }, 'přesnou verzí'],
	['bez licence', { ...data, licence: 'MIT' }, 'licence'],
	['nezapojená stránka', { ...data, stranka: '' }, 'nevykresluje'],
]) {
	const n = vady(podvrh);
	over(`podvrh odhalen: ${co}`, n.some((x) => x.includes(ceka)), n.join(' | ') || 'žádný nález');
}
process.exit(spatne ? 1 : 0);
