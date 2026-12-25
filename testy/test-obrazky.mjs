// Obrázkové otázky v tisknutelném testu: skutečný skript stránky nad VŠEMI podtématy.
// Počty otázek, zamíchání skupin A a B, klíč proti vytištěným obrázkům a žádná nápověda v HTML lístků.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { transform } from 'esbuild';
import { nactiData } from './data.mjs';

const zdroj = readFileSync(new URL('../src/pages/skola2/[predmet]/[rocnik]/[tema]/[podtema]/test/index.astro', import.meta.url), 'utf8');
const skript = zdroj.match(/define:vars=\{\{ otazky, POCET_V_TESTU, nazevTestu: podtema.nazev \}\}>([\s\S]*?)<\/script>/)[1];
const { kvizy, proTisk } = await nactiData();
const LOSOVANI = 20;
// Tiskne se černobíle: tyhle otázky bez barvy nejdou rozlišit a žádné zadání nesmí jmenovat barvu, která v šedi zmizí.
const NETISKNOUT = /\/(kam-pojedou-sane|elektroskop-po-dotyku)-[abc]\.svg$/;
const BARVA = /barev|barv|červen|rud[ýáéo]|modr|zelen|žlut|oranžov|fialov|růžov|hněd|tyrkys/i;

const ZNAKY = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const text = (html) => html.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, (z) => ZNAKY[z] ?? z).replace(/\s+/g, ' ').trim();
const najdi = (html, vzor) => [...html.matchAll(vzor)].map((m) => m[1]);
const orez = (s) => s.replace(/\s+/g, ' ').trim();

function spust(kod, otazky, seminko) {
	const prvky = new Map();
	const document = {
		getElementById(id) {
			if (!prvky.has(id)) prvky.set(id, { innerHTML: '', textContent: '', value: '1', addEventListener() {} });
			return prvky.get(id);
		},
		body: { classList: { toggle() {} } },
	};
	const math = Object.create(Math);
	math.random = () => ((seminko = (Math.imul(seminko, 1664525) + 1013904223) >>> 0) / 4294967296);
	const ctx = vm.createContext({ Math: math, otazky, POCET_V_TESTU: 7, nazevTestu: 'Test', document, window: {} });
	vm.runInContext(kod, ctx);
	return { run: (js) => vm.runInContext(js, ctx), html: (id) => document.getElementById(id).innerHTML };
}

// Přečte jen to, co je opravdu na papíře: otázky lístků v pořadí a klíč.
function precti(t) {
	const listky = ['arch-predni', 'arch-zadni'].map((id) => t.html(id).split('<div class="listek">').slice(1));
	const kopie = [0, 1, 2, 3].map((i) => listky.flatMap((l) => l[i].split('<div class="otazka">').slice(1)).map((o) => ({
		zadani: text(o.match(/<p class="zneni">([\s\S]*?)<button/)[1]).replace(/^\d+\) /, ''),
		moznosti: najdi(o, /<span>([\s\S]*?)<\/span>/g).map(text),
		obrazky: najdi(o, /<img ([^>]*?)\/?>/g).map((a) => Object.fromEntries([...a.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], text(m[2])]))),
	})));
	const klic = najdi(t.html('arch-klic'), /<ol>([\s\S]*?)<\/ol>/g).map((ol) => najdi(ol, /<li>([\s\S]*?)<\/li>/g).map(text));
	return { kopie, klic };
}

// Celá nabídka pro tisk, ne jen to, co se zrovna vylosovalo.
function overNabidku(vyber) {
	let prepsanych = 0;
	for (const klic of Object.keys(kvizy)) {
		const original = kvizy[klic].filter((o) => o.obrazkyOdpovedi && !NETISKNOUT.test(o.obrazkyOdpovedi[0]));
		const tisk = vyber(kvizy[klic]).filter((o) => o.obrazkyOdpovedi);
		for (const o of tisk) {
			assert.ok(!NETISKNOUT.test(o.obrazkyOdpovedi[0]), `${klic}: otázka závislá na barvě se netiskne`);
			assert.doesNotMatch(o.text, BARVA, `${klic}: zadání pro tisk nejmenuje barvu`);
			assert.doesNotMatch(o.odpovedi[0], BARVA, `${klic}: popis v klíči nejmenuje barvu`);
		}
		assert.deepEqual(tisk.map((o) => o.obrazkyOdpovedi), original.map((o) => o.obrazkyOdpovedi), `${klic}: jiná otázka nevypadla a obrázky jsou stejné`);
		// Přepisuje se jen zadání, které na webu barvu jmenuje; ostatní se tisknou beze změny.
		for (const [i, o] of tisk.entries()) {
			const barevna = BARVA.test(original[i].text + original[i].odpovedi[0]);
			if (barevna) prepsanych++;
			else assert.deepEqual(o, original[i], `${klic}: otázka bez barvy se tiskne ve znění z webu`);
		}
	}
	return prepsanych;
}

function over(t, otazky, co) {
	const obrazkovych = otazky.filter((o) => o.obrazkyOdpovedi).length;
	const { kopie, klic } = precti(t);
	assert.deepEqual(kopie[0], kopie[1], `${co}: obě kopie skupiny A jsou stejné`);
	assert.deepEqual(kopie[2], kopie[3], `${co}: obě kopie skupiny B jsou stejné`);
	const pismena = [];
	for (const [skupina, test] of [kopie[0], kopie[2]].entries()) {
		assert.equal(test.length, 7, `${co}: sedm otázek`);
		assert.equal(new Set(test.map((o) => o.zadani)).size, 7, `${co}: otázky se neopakují`);
		const sObrazky = test.filter((o) => o.obrazky.length);
		assert.equal(sObrazky.length, Math.min(obrazkovych, 1), `${co}: počet obrázkových otázek`);
		assert.ok(test.slice(0, 4).every((o) => !o.obrazky.length), `${co}: obrázky jen na zadní straně`);
		assert.equal(klic[skupina].length, 7, `${co}: klíč má sedm položek`);
		pismena.push(new Map());
		for (const [i, o] of test.entries()) {
			const vzor = otazky.find((x) => orez(x.text) === o.zadani);
			assert.ok(vzor, `${co}: otázka je z kvízu`);
			const pismeno = klic[skupina][i][0];
			const n = 'abc'.indexOf(pismeno);
			let popis = '';
			if (vzor.obrazkyOdpovedi) {
				assert.deepEqual(o.moznosti, ['a)', 'b)', 'c)'], `${co}: u obrázků jsou jen písmena`);
				assert.deepEqual(o.obrazky.map((x) => x.src).sort(), [...vzor.obrazkyOdpovedi].sort(), `${co}: všechny tři obrázky otázky`);
				assert.equal(o.obrazky[n].src, vzor.obrazkyOdpovedi[0], `${co}: klíč ukazuje na správný obrázek`);
				// Jediné, co obrázek o sobě říká, je jeho písmeno; popis ani jiný atribut nic neprozradí.
				for (const [j, x] of o.obrazky.entries()) assert.deepEqual({ ...x, src: '' }, { src: '', alt: `Obrázek ${'abc'[j]}` }, `${co}: obrázek nenapovídá`);
				popis = ` (${vzor.odpovedi[0]})`;
				pismena[skupina].set(o.zadani, pismeno);
			} else {
				assert.equal(o.obrazky.length, 0);
				assert.equal(o.moznosti[n], orez(`${pismeno}) ${vzor.odpovedi[0]}`), `${co}: klíč ukazuje na správnou odpověď`);
			}
			assert.equal(klic[skupina][i], orez(`${pismeno}) — ${vzor.text}${popis}`), `${co}: položka klíče`);
		}
	}
	if (!obrazkovych) return null;
	assert.notDeepEqual(kopie[0].map((o) => o.zadani), kopie[2].map((o) => o.zadani), `${co}: A a B mají jiné pořadí otázek`);
	for (const [zadani, pismeno] of pismena[0]) assert.notEqual(pismeno, pismena[1].get(zadani), `${co}: správný obrázek má v A a B jiné písmeno`);
	return [...pismena[0].values(), ...pismena[1].values()];
}

function projdi(kod, klice) {
	const cetnost = { a: 0, b: 0, c: 0 };
	let sObrazky = 0;
	for (const klic of klice) {
		const otazky = proTisk(kvizy[klic]);
		if (otazky.some((o) => o.obrazkyOdpovedi)) sObrazky++;
		for (let s = 1; s <= LOSOVANI; s++) {
			const t = spust(kod, otazky, s * 7919);
			const pismena = over(t, otazky, `${klic}, losování ${s}`);
			for (const p of pismena ?? []) cetnost[p]++;
			if (!pismena || s > 3) continue;
			// Výměna drží počet obrázkových otázek i shodu s klíčem, dokud je čím vyměňovat.
			for (let v = 0; v < 4; v++) {
				t.run(`vymenOtazku(verzeB[${3 + v}].id)`);
				over(t, otazky, `${klic}, losování ${s}, výměna ${v + 1}`);
			}
		}
	}
	const celkem = cetnost.a + cetnost.b + cetnost.c;
	for (const p of 'abc') assert.ok(Math.abs(cetnost[p] / celkem - 1 / 3) < 0.1, `správný obrázek není nápadně často pod ${p}`);
	return sObrazky;
}

const vsechna = Object.keys(kvizy);
const sObrazky = vsechna.filter((k) => kvizy[k].some((o) => o.obrazkyOdpovedi));
const seZavorkami = vsechna.filter((k) => kvizy[k].some((o) => /<[^>]+>/.test(o.text)));
assert.equal(projdi(skript, vsechna), sObrazky.length, 'každé podtéma s nakreslenými odpověďmi má obrázkovou otázku i v testu');

const bezBarev = overNabidku(proTisk);

// Podvrhy ve skutečném zdroji dat: návrat vyřazených otázek a zadání, které jmenuje barvu.
const data = readFileSync(new URL('../src/data/kvizy.ts', import.meta.url), 'utf8');
const PODVRHY_DAT = [
	['návrat saní', "['kam-pojedou-sane', ", '[', /závislá na barvě/],
	['návrat elektroskopu', ", 'elektroskop-po-dotyku']", ']', /závislá na barvě/],
	['barva v zadání pro tisk', "text: 'Přístroj s ručičkou je voltmetr.", "text: 'Modrý přístroj s ručičkou je voltmetr.", /zadání pro tisk nejmenuje barvu/],
	['chybějící znění pro tisk', "'castice-v-dratu': {", "'castice-v-dratu-x': {", /zadání pro tisk nejmenuje barvu/],
	['barva v klíči', "klic: 'Rtuť sahá nad čárky.',", '', /popis v klíči nejmenuje barvu/],
];
for (const [nazev, z, na, vzor] of PODVRHY_DAT) {
	assert.equal(data.split(z).length, 2, `${nazev}: podvrh musí zasáhnout skutečný zdroj`);
	const { code } = await transform(data.replace(z, () => na), { loader: 'ts', format: 'esm' });
	const podvrh = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
	assert.throws(() => overNabidku(podvrh.proTisk), vzor, `podvrh musí selhat: ${nazev}`);
}

const PODVRHY = [
	['špatný klíč', 'spravne = pismena[odpovedi.indexOf(otazka.odpovedi[0])];', 'spravne = pismena[(odpovedi.indexOf(otazka.odpovedi[0]) + 1) % 3];', /klíč ukazuje/],
	['obrázky v jiném pořadí než klíč', 'odpovedi.map((o) => otazka.obrazkyOdpovedi[otazka.odpovedi.indexOf(o)])', 'otazka.obrazkyOdpovedi', /klíč ukazuje na správný obrázek/],
	['prozrazující popis obrázku', 'alt="Obrázek ${pismena[j]}"', 'alt="${escapuj(otazky.find((o) => o.obrazkyOdpovedi?.includes(src)).odpovedi[0])}"', /nenapovídá/],
	['prozrazující atribut', ' alt="Obrázek', ' data-ok="${otazky.some((o) => o.obrazkyOdpovedi?.[0] === src)}" alt="Obrázek', /nenapovídá/],
	['klíč bez převodu znaků', '— ${escapuj(otazka.text)}', '— ${otazka.text}', /položka klíče/],
	['test bez obrázkové otázky', 'POCET_OBRAZKOVYCH = 1', 'POCET_OBRAZKOVYCH = 0', /počet obrázkových/],
	['dvě obrázkové otázky, které se na lístek nevejdou', 'POCET_OBRAZKOVYCH = 1', 'POCET_OBRAZKOVYCH = 2', /počet obrázkových/],
	['stejné písmeno v A i B', 'while (vzor && spravne === vzor.spravne)', 'while (false)', /jiné písmeno/],
	['nezamíchané obrázky', 'odpovedi = zamichej(otazka.odpovedi);', "odpovedi = zamichej(otazka.odpovedi); if (vzor === undefined || !vzor) odpovedi = [...otazka.odpovedi];", /nápadně často/],
	['výměna obrázkové za textovou', 'zbytekPoolu.filter((z) => jeObrazkova(z) === jeObrazkova(id))', 'zbytekPoolu.filter(() => true)', /počet obrázkových/],
];
for (const [nazev, z, na, vzor] of PODVRHY) {
	assert.ok(skript.includes(z), `${nazev}: podvrh musí zasáhnout skutečný zdroj`);
	assert.throws(() => projdi(skript.replace(z, () => na), [...seZavorkami, ...sObrazky]), vzor, `podvrh musí selhat: ${nazev}`);
}
console.log(`Obrázkové otázky v testu: ${vsechna.length} podtémat (${sObrazky.length} s obrázky) × ${LOSOVANI} losování, ${bezBarev} zadání přepsaných bez barvy a ${PODVRHY.length + PODVRHY_DAT.length} podvrhů v pořádku.`);
