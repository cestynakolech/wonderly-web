// Rozvržení tisknutelného testu: skutečný skript stránky nad VŠEMI podtématy. Žádná strana lístku nesmí
// přetéct přes střih, otázky jdou od 1 do 7 a klíč odpovídá tomu, co je vytištěné (i u textu ve špičatých závorkách).
// Bez prohlížeče: výšku textu odhaduje jednoduchý model, který zastupuje měření v prvku #mira.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { nactiData } from './data.mjs';

const zdroj = readFileSync(new URL('../src/pages/skola2/[predmet]/[rocnik]/[tema]/[podtema]/test/index.astro', import.meta.url), 'utf8');
const skript = zdroj.match(/define:vars=\{\{ otazky, POCET_V_TESTU, nazevTestu: podtema.nazev \}\}>([\s\S]*?)<\/script>/)[1];
const { kvizy } = await nactiData();
const LOSOVANI = 20;
const VYSKA = 148.5;

const ZNAKY = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const text = (html) => html.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, (z) => ZNAKY[z] ?? z).replace(/\s+/g, ' ').trim();
const najdi = (html, vzor) => [...html.matchAll(vzor)].map((m) => m[1]);
const pismo = (listek) => Number({ 9: 9, 85: 8.5, 8: 8 }[listek.match(/pismo-(\d+)/)?.[1]] ?? 9.5);

// Odhad výšky lístku v mm: počet řádků podle délky textu, velikosti písma a šířky lístku.
function vyska(listek) {
	const tesny = /class="listek[^"]* tesny/.test(listek);
	const mm = pismo(listek) * 0.3528;
	const radku = (s) => Math.ceil((text(s).length * mm * 0.49) / (tesny ? 91 : 87));
	const radek = mm * (tesny ? 1.25 : 1.35);
	let v = tesny ? 12 + 9 + 2 : 16 + 19 + 3;
	for (const zneni of najdi(listek, /<p class="zneni">([\s\S]*?)<button/g)) v += radku(zneni) * radek + (tesny ? 2.5 : 4);
	for (const moznost of najdi(listek, /<span>([\s\S]*?)<\/span>/g)) v += radku(moznost) * radek + (tesny ? 0.3 : 0.6);
	return v;
}

function spust(kod, otazky, seminko) {
	const prvky = new Map();
	const document = {
		getElementById(id) {
			if (!prvky.has(id)) prvky.set(id, { innerHTML: '', textContent: '', value: '1', addEventListener() {} });
			return prvky.get(id);
		},
		body: { classList: { toggle() {} } },
	};
	const mira = document.getElementById('mira');
	mira.offsetHeight = VYSKA;
	Object.defineProperty(mira, 'firstElementChild', { get: () => ({ offsetHeight: vyska(mira.innerHTML) }) });
	const math = Object.create(Math);
	math.random = () => ((seminko = (Math.imul(seminko, 1664525) + 1013904223) >>> 0) / 4294967296);
	const ctx = vm.createContext({ Math: math, otazky, POCET_V_TESTU: 7, nazevTestu: 'Test', document, window: {} });
	vm.runInContext(kod, ctx);
	return { run: (js) => vm.runInContext(js, ctx), html: (id) => document.getElementById(id).innerHTML };
}

function over(t, otazky, co) {
	const strany = ['arch-predni', 'arch-zadni'].map((id) => t.html(id).split(/(?=<div class="listek)/));
	const klic = najdi(t.html('arch-klic'), /<ol>([\s\S]*?)<\/ol>/g).map((ol) => najdi(ol, /<li>([\s\S]*?)<\/li>/g).map(text));
	let upraveny = false;
	for (const strana of strany) {
		assert.equal(strana.length, 4, `${co}: čtyři lístky na straně`);
		assert.ok(strana[0] === strana[1] && strana[2] === strana[3], `${co}: obě kopie skupiny jsou stejné`);
		for (const listek of strana) {
			assert.ok(vyska(listek) <= VYSKA, `${co}: lístek přetéká přes střih`);
			assert.ok(pismo(listek) >= 8, `${co}: písmo nejméně 8 pt`);
		}
	}
	for (const [skupina, i] of [0, 2].entries()) {
		const vytistene = strany.flatMap((s) => najdi(s[i], /<p class="zneni">([\s\S]*?)<button/g).map(text));
		assert.deepEqual(vytistene.map((o) => parseInt(o)), [1, 2, 3, 4, 5, 6, 7], `${co}: otázky 1 až 7 po sobě`);
		if (najdi(strany[0][i], /(<div class="otazka">)/g).length !== 4 || strany[0][i].includes('tesny')) upraveny = true;
		const zadani = vytistene.map((o) => o.replace(/^\d+\) /, ''));
		// U obrázkové otázky smí za zadáním v klíči následovat popis obrázku.
		for (const [j, z] of zadani.entries()) assert.ok(klic[skupina][j].slice(5).startsWith(z), `${co}: klíč má celé zadání vytištěné otázky ${j + 1}`);
		assert.ok(zadani.every((z) => otazky.some((o) => o.text.replace(/\s+/g, ' ').trim() === z)), `${co}: zadání je celé`);
	}
	return upraveny;
}

function projdi(kod, klice, losovani = LOSOVANI) {
	const upravena = new Set();
	for (const klic of klice) {
		const otazky = kvizy[klic].filter((o) => !o.obrazkyOdpovedi);
		for (let s = 1; s <= losovani; s++) {
			const t = spust(kod, otazky, s * 7919);
			if (over(t, otazky, `${klic}, losování ${s}`)) upravena.add(klic);
			if (s > 3) continue;
			for (let v = 0; v < 4; v++) {
				t.run(`vymenOtazku(verzeB[${v}].id)`);
				over(t, otazky, `${klic}, losování ${s}, výměna ${v + 1}`);
			}
		}
	}
	return upravena;
}

const vsechna = Object.keys(kvizy);
const upravena = projdi(skript, vsechna);
assert.ok(upravena.size > 0 && upravena.size < vsechna.length, 'model odliší dlouhé otázky od běžných');

// Hranice, podle kterých se stříhá, a měřicí prvek musí mít přesně čtvrtinu A4.
const styl = zdroj.match(/<style is:global>([\s\S]*?)<\/style>/)[1];
const overStrih = (css) => {
	assert.match(css, /\.arch \{[^}]*width: 210mm;[^}]*height: 297mm;[^}]*grid-template-columns: 105mm 105mm;[^}]*grid-template-rows: 148\.5mm 148\.5mm;/, 'střih zůstává ve čtvrtinách A4');
	assert.match(css, /#mira \{[^}]*width: 105mm;[^}]*height: 148\.5mm;/, 'měří se na čtvrtině A4');
};
overStrih(styl);
assert.throws(() => overStrih(styl.replace('grid-template-rows: 148.5mm 148.5mm', 'grid-template-rows: auto auto')), /střih/, 'podvrh musí selhat: posunutý střih');

const PODVRHY = [
	['rozvržení bez měření', '!(mira.firstElementChild?.offsetHeight > mira.offsetHeight)', 'true', /přetéká/],
	['neměří se zadní strana', 'vejdeSe(predni) && vejdeSe(zadni)', 'vejdeSe(predni)', /přetéká/],
	['klíč v původním pořadí', 'verzeB = b.poradi;', '', /klíč má celé zadání/],
	['číslování zadní strany vždy od pěti', 'otazkaHtml(otazka, i + prvni)', 'otazkaHtml(otazka, i + 4)', /1 až 7 po sobě/],
];
for (const [nazev, z, na, vzor] of PODVRHY) {
	assert.ok(skript.includes(z), `${nazev}: podvrh musí zasáhnout skutečný zdroj`);
	assert.throws(() => projdi(skript.replace(z, () => na), upravena), vzor, `podvrh musí selhat: ${nazev}`);
}
// Klíč bez převodu znaků ztratí text ve špičatých závorkách.
const KLIC = /(<\/strong> — \$\{)escapuj\(otazka\.text\)/g;
assert.ok(KLIC.test(skript), 'podvrh musí zasáhnout skutečný zdroj');
const seZavorkami = vsechna.filter((k) => kvizy[k].some((o) => /<[^>]+>/.test(o.text)));
assert.throws(() => projdi(skript.replace(KLIC, '$1otazka.text'), seZavorkami), /klíč má celé zadání/, 'podvrh musí selhat: klíč bez převodu znaků');
console.log(`Rozvržení testu: ${vsechna.length} podtémat × ${LOSOVANI} losování (${upravena.size} s jiným rozdělením než 4 + 3) a ${PODVRHY.length + 2} podvrhů v pořádku.`);
