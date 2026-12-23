// Karty vzorečků (src/data/vzorce.ts): každý vzorec, jeho podoby i jednotky musí uvádět
// sama stránka (výklad nebo zápis) a podoby musí být početně týž vztah.
// Vlastní podvrhy dokazují obě strany brány. Spuštění: node testy/vzorce.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { parseFragment } from 'parse5';
import { nactiData, vsechnaPodtemata } from './data.mjs';
import { spustenoPrimo } from './spusteno-primo.mjs';

const koren = fileURLToPath(new URL('../', import.meta.url));

async function nactiVzorce() {
	const slozka = mkdtempSync(join(tmpdir(), 'vzorce-'));
	try {
		const outfile = join(slozka, 'vzorce.mjs');
		await build({
			stdin: { contents: "export * from './src/data/vzorce.ts'; export * from './src/components/skola2/vzorec-karta.ts';", resolveDir: koren, loader: 'ts' },
			bundle: true, format: 'esm', platform: 'node', logLevel: 'silent', outfile,
		});
		return await import(pathToFileURL(outfile).href);
	} finally {
		rmSync(slozka, { recursive: true, force: true });
	}
}

const { vzorce, rozeber, znakyVeVzorci, bezMocniny, obrazVzorce } = await nactiVzorce();
export { vzorce, nactiVzorce };

// Jen skutečný text HTML; blokové značky oddělují, <sub>/<strong> a spol. ne (F<sub>g</sub> = Fg).
const BLOKY = new Set(['p', 'li', 'ul', 'ol', 'h2', 'h3', 'h4', 'div', 'figure', 'figcaption', 'table', 'tr', 'td', 'th', 'br', 'summary', 'details']);
function textHtml(html) {
	let t = '';
	const projdi = (n) => {
		if (n.nodeName === '#text') t += n.value;
		const blok = BLOKY.has(n.tagName);
		if (blok) t += '\n';
		for (const d of n.childNodes ?? []) projdi(d);
		if (blok) t += '\n';
	};
	projdi(parseFragment(html));
	return t;
}
export const textStranky = (p) =>
	[textHtml(p.obsah ?? ''), ...(p.zapis ? [p.zapis.vzorec, p.zapis.zakon, p.zapis.vzorecSlovy, ...(p.zapis.jednotky ?? []), ...p.zapis.body] : [])]
		.filter(Boolean).join('\n');

// Sjednocení zápisu: indexy ₁ ₚ i ² na běžné znaky, mezery kolem znamének pryč.
// Dvojtečka jako dělení má mezery z obou stran; „kladka: F" dělením není.
export const norm = (s) =>
	s.normalize('NFKC').replace(/_/g, '').replace(/[ \t]+/g, ' ').replace(/ : /g, '÷').replace(/ ?([·/=+−]) ?/g, '$1').replace(/\( /g, '(').replace(/ \)/g, ')');

/** Je vzorec na stránce celý — ne jen jako výsek delšího výrazu? */
export function jeNaStrance(vzorec, text) {
	const [v, t] = [norm(vzorec), norm(text)];
	for (let i = t.indexOf(v); i >= 0; i = t.indexOf(v, i + 1)) {
		const [pred, po] = [t[i - 1] ?? '\n', t[i + v.length] ?? '\n'];
		if (!/[\p{L}\d·÷/=+−(]/u.test(pred) && !/[\p{L}\d·÷/+−(²³′]/u.test(po)) return true;
	}
	return false;
}
// Stránka smí jednotku uvést i slovem („proud v ampérech“).
const SLOVEM = { A: /ampér(?:y|ů|ech)?(?!\p{L})/u };
const jeJednotkaNaStrance = (j, text) => {
	if (SLOVEM[j]?.test(text)) return true;
	const [a, t] = [norm(j), norm(text)];
	for (let i = t.indexOf(a); i >= 0; i = t.indexOf(a, i + 1))
		if ((a === '°' || !/[\p{L}/·]/u.test(t[i - 1] ?? ' ')) && !/[\p{L}\d/·]/u.test(t[i + a.length] ?? ' ')) return true;
	return false;
};

const hodnota = (u, h) => {
	if (u.druh === 'cislo') return Number(u.text);
	if (u.druh === 'znak') return h[bezMocniny(u.text)] ** (u.text.endsWith('²') ? 2 : u.text.endsWith('³') ? 3 : 1);
	if (u.druh === 'zavorka') return hodnota(u.uvnitr, h);
	if (u.druh === 'zlomek') return hodnota(u.nahore, h) / hodnota(u.dole, h);
	return u.cleny.slice(1).reduce((s, c, i) => {
		const x = hodnota(c, h);
		return u.znamenka[i] === '·' ? s * x : u.znamenka[i] === '+' ? s + x : s - x;
	}, hodnota(u.cleny[0], h));
};
/** Dosadí náhodná čísla do podoby a zkusí, že pak platí i (některá rovnost) základního vzorce. */
export function jeTyzVztah(zaklad, tvar) {
	const [leva, ...prava] = rozeber(tvar);
	if (leva.druh !== 'znak' || !prava.length) return false;
	return [1, 2, 3].every((k) => {
		const h = Object.fromEntries([...znakyVeVzorci(zaklad), ...znakyVeVzorci(tvar)].map((z, i) => [z, 1.37 + k * 0.71 + i * 1.13 + ((i * i * k) % 5) * 0.29]));
		h[leva.text] = hodnota(prava[0], h);
		const strany = rozeber(zaklad).map((s) => hodnota(s, h));
		return strany.some((a, i) => strany.some((b, j) => i < j && Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a))));
	});
}

export function zkontrolujVzorce(data, podtemata) {
	const stranky = new Map(podtemata.map((p) => [p.klic, p]));
	const nalezy = [];
	for (const [klic, karty] of Object.entries(data)) {
		const p = stranky.get(klic);
		if (!p) { nalezy.push(`${klic}: taková stránka není v temata.ts`); continue; }
		if (!karty.length) nalezy.push(`${klic}: prázdný seznam`);
		if (new Set(karty.map((k) => k.nazev)).size < karty.length) nalezy.push(`${klic}: dvě karty mají stejný název`);
		const text = textStranky(p);
		for (const k of karty) {
			const chyba = (t) => nalezy.push(`${klic}, „${k.vzorec}": ${t}`);
			let vlastni = [];
			try { vlastni = znakyVeVzorci(k.vzorec); } catch { /* hlášeno níž */ }
			for (const v of [k.vzorec, ...(k.tvary ?? [])]) {
				let znaky;
				try { znaky = znakyVeVzorci(v); } catch (e) { chyba(e.message); continue; }
				if (!jeNaStrance(v, text)) chyba(`stránka neuvádí „${v}"`);
				for (const z of znaky) if (!k.znacky.some(([a]) => a === z)) chyba(`chybí význam značky ${z}`);
				if (v !== k.vzorec && vlastni.length && !jeTyzVztah(k.vzorec, v)) chyba(`„${v}" není týž vztah`);
			}
			for (const [z, vyznam, jednotky] of k.znacky) {
				if (!vlastni.includes(z)) chyba(`značka ${z} ve vzorci není`);
				if (!vyznam?.trim()) chyba(`značka ${z} nemá význam`);
				for (const j of jednotky?.split(', ') ?? []) if (!jeJednotkaNaStrance(j, text)) chyba(`jednotku „${j}" (${z}) stránka neuvádí`);
			}
			if (vlastni.length && !/<svg[\s\S]*<\/svg>/.test(obrazVzorce(k).svg)) chyba('karta se nenakreslila');
			if (vlastni.length && /NaN|undefined/.test(obrazVzorce(k).svg)) chyba('vadné souřadnice v kresbě');
		}
	}
	return nalezy;
}

if (spustenoPrimo(import.meta.url)) {
	// ——— podvrhy: každá vada se musí najít ———
	const stranka = {
		klic: 'fyzika/x/y/z',
		obsah: '<p>Platí <strong>F<sub>g</sub> = m · g</strong>, tedy m = F<sub>g</sub> : g. Celkem Q = m · c · t.</p>',
		zapis: { body: ['volná kladka: F = FG : 2'], jednotky: ['Fg (N), m (kg), g = 10 N/kg'] },
	};
	const zdrava = { nazev: 'Síla', vzorec: 'F_g = m · g', tvary: ['m = F_g : g'], znacky: [['F_g', 'síla', 'N'], ['m', 'hmotnost', 'kg'], ['g', 'číslo', 'N/kg']] };
	const zkus = (zmena, klic = stranka.klic) => zkontrolujVzorce({ [klic]: [{ ...zdrava, ...zmena }] }, [stranka]);
	assert.deepEqual(zkus({}), [], 'zdravá karta musí mlčet');
	assert.deepEqual(zkus({ vzorec: 'F = F_G : 2', tvary: undefined, znacky: [['F', 'síla', 'N'], ['F_G', 'tíha', 'N']] }), [], 'vzorec za dvojtečkou v zápisu');
	const najde = (nalezy, vzor) => assert.ok(nalezy.some((n) => vzor.test(n)), `podvrh ${vzor} nenalezen: ${nalezy.join(' | ')}`);
	najde(zkus({}, 'fyzika/x/y/neni'), /není v temata/);
	najde(zkus({ tvary: ['g = F_g : m'] }), /stránka neuvádí „g = F_g : m"/);
	najde(zkus({ tvary: ['m = g : F_g'] }), /není týž vztah/);
	najde(zkus({ vzorec: 'Q = m · c' }), /stránka neuvádí „Q = m · c"/); // jen výsek delšího vzorce
	najde(zkus({ znacky: zdrava.znacky.slice(1) }), /chybí význam značky F_g/);
	najde(zkus({ znacky: [...zdrava.znacky, ['x', 'nic']] }), /značka x ve vzorci není/);
	najde(zkus({ znacky: [['F_g', 'síla', 'kN'], ...zdrava.znacky.slice(1)] }), /jednotku „kN"/);
	najde(zkus({ vzorec: 'F_g = m · ' }), /chybí veličina/);
	assert.ok(jeTyzVztah('U_2 : U_1 = N_2 : N_1', 'U_1 = U_2 · N_1 : N_2'));
	assert.ok(!jeTyzVztah('U_2 : U_1 = N_2 : N_1', 'U_1 = U_2 · N_2 : N_1'));

	// ——— skutečná data ———
	const { temata } = await nactiData();
	const nalezy = zkontrolujVzorce(vzorce, vsechnaPodtemata(temata));
	const karet = Object.values(vzorce).flat();
	const podob = karet.reduce((s, k) => s + (k.tvary?.length ?? 0), 0);
	for (const n of nalezy) console.log(`❌ ${n}`);
	assert.ok(karet.length >= 50, 'falešná nula: karet je podezřele málo');
	console.log(`Vzorečky: ${Object.keys(vzorce).length} stránek, ${karet.length} karet, ${podob} dalších podob, ${nalezy.length} nálezů.`);
	process.exit(nalezy.length ? 1 : 0);
}
