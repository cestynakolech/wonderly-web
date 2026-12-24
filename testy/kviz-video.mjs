// Po odpovědi v kvízu je vidět a hraje právě jedno video profesora, a to správné.
// Panel s videem, výsledkem, vysvětlením a tlačítkem leží hned za odpověďmi, a když se video
// nevejde do okna, stránka se posune přesně tak, aby byl celý panel vidět (jinak se nehýbe).
// Spouští skutečný skript a styl z Kviz.astro bez prohlížeče (náhradní DOM + CSS kaskáda).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import postcss from 'postcss';

const zdroj = readFileSync(new URL('../src/components/skola2/Kviz.astro', import.meta.url), 'utf8');

class Prvek {
	constructor(tag, id = '', tridy = [], hidden = false) {
		Object.assign(this, { tag, id, hidden, children: [], dataset: {}, udalosti: {}, text: '', paused: true, currentTime: 0, tridy: new Set(tridy) });
		this.classList = {
			add: (t) => this.tridy.add(t),
			remove: (t) => this.tridy.delete(t),
			contains: (t) => this.tridy.has(t),
			toggle: (t, ano) => (ano ? this.tridy.add(t) : this.tridy.delete(t)),
		};
	}
	set className(t) { this.tridy = new Set(t.split(' ')); }
	set innerHTML(_) { this.children = []; }
	set textContent(t) { this.text = String(t); this.children = []; }
	get textContent() { return this.text + this.children.map((d) => d.textContent).join(''); }
	insertAdjacentText(_, t) { this.text += t; }
	appendChild(d) { this.children.push(d); }
	append(...d) { this.children.push(...d); }
	removeAttribute() {}
	addEventListener(typ, fn) { this.udalosti[typ] = fn; }
	click() { this.udalosti.click(); }
	play() { this.paused = false; return Promise.resolve(); }
	pause() { this.paused = true; }
	getBoundingClientRect() { return this.poloha; }
}

// Výsledná hodnota display: pravidla stránky přebíjejí výchozí skrytí atributem hidden.
function display(prvek, css) {
	let vysledek = prvek.hidden ? 'none' : 'block';
	let nejvyssi = -1;
	let poradi = 0;
	postcss.parse(css).walkRules((pravidlo) => {
		for (const selektor of pravidlo.selectors) {
			const cast = selektor.trim().split(/[\s>+~]+/).at(-1);
			if (cast.replace(/#[\w-]+|\.[\w-]+|\[hidden\]|^[a-z]+|^\*/gi, '') !== '') continue;
			const tag = cast.match(/^[a-z]+/i)?.[0];
			const id = cast.match(/#([\w-]+)/)?.[1];
			const tridy = [...cast.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
			const skryty = cast.includes('[hidden]');
			if ((tag && tag !== prvek.tag) || (id && id !== prvek.id) || !tridy.every((t) => prvek.tridy.has(t)) || (skryty && !prvek.hidden)) continue;
			const specificita = (id ? 10000 : 0) + (tridy.length + (skryty ? 1 : 0)) * 100 + (tag ? 1 : 0);
			pravidlo.walkDecls('display', (d) => {
				const vaha = (d.important ? 1e12 : 0) + specificita * 1e6 + poradi++;
				if (vaha > nejvyssi) { nejvyssi = vaha; vysledek = d.value; }
			});
		}
	});
	return vysledek;
}

const OKNO = 700;
// [popis, horní okraj panelu v okně, výška panelu, očekávaný posun]; video je horních 160 px panelu
const POLOHY = [
	['video i panel celé vidět', 300, 300, 0],
	['video pod oknem', 900, 300, 510],
	['video zčásti pod oknem', 600, 200, 110],
	['video nad oknem', -100, 300, -490],
	['panel vyšší než okno', 800, 900, 790],
];

function dokaz(kod = zdroj) {
	const panel = kod.match(/<div class="kviz-odpovedi" id="kviz-odpovedi"><\/div>\s*<div class="kviz-vedec" id="kviz-vedec" hidden>([\s\S]*?)<\/div>/);
	assert.ok(panel, 'panel s videem leží hned za odpověďmi');
	for (const id of ['kviz-video-tanci', 'kviz-video-lomi', 'kviz-verdikt', 'kviz-vysvetleni', 'kviz-dalsi']) assert.ok(panel[1].includes(`id="${id}"`), `${id} je v panelu u videa`);
	const skript = kod.match(/<script is:inline define:vars=\{\{ otazky \}\}>([\s\S]*?)<\/script>/)[1];
	const css = kod.match(/<style is:global>([\s\S]*?)<\/style>/)[1];
	const prvky = new Map();
	for (const [, tag, atributy] of kod.split('<script')[0].matchAll(/<([a-z]+\d?)\s([^>]*\bid="[^>]*)>/g)) {
		const id = atributy.match(/\bid="([^"]+)"/)[1];
		prvky.set(id, new Prvek(tag, id, atributy.match(/\bclass="([^"]+)"/)?.[1].split(' '), /\shidden\b/.test(atributy)));
	}
	const el = (id) => prvky.get(id);
	const otazky = [1, 2, 3, 4].map((i) => ({ text: `Otázka ${i}`, odpovedi: ['ano', 'ne', 'nevím'], vysvetleni: 'Proto.' }));
	const videa = ['kviz-video-tanci', 'kviz-video-lomi'];
	const posuny = [];
	let omezenyPohyb = false;
	const umisti = (top, vyska) => {
		el('kviz-vedec').poloha = { top, bottom: top + vyska };
		for (const id of videa) el(id).poloha = { top, bottom: top + 160 };
		el('kviz-cislo').poloha = { top: 50, bottom: 80 };
	};
	vm.runInNewContext(skript, {
		otazky,
		document: { getElementById: el, createElement: (tag) => new Prvek(tag) },
		location: { pathname: '/' },
		localStorage: { getItem: () => null, setItem() {} },
		window: { innerHeight: OKNO, scrollBy: (p) => posuny.push(p), matchMedia: () => ({ matches: omezenyPohyb }) },
	});
	const viditelna = () => videa.filter((id) => display(el('kviz-vedec'), css) !== 'none' && display(el(id), css) !== 'none');
	const hrajici = () => videa.filter((id) => !el(id).paused);
	umisti(300, 300);
	el('kviz-start').click();
	for (const spravne of [true, false, false, true]) {
		assert.deepEqual(viditelna(), [], 'před odpovědí není vidět žádné video');
		assert.deepEqual(hrajici(), [], 'před odpovědí žádné video nehraje');
		el('kviz-odpovedi').children.find((t) => (t.textContent === 'ano') === spravne).click();
		const ocekavane = [spravne ? 'kviz-video-tanci' : 'kviz-video-lomi'];
		const popis = spravne ? 'po správné odpovědi' : 'po špatné odpovědi';
		assert.deepEqual(viditelna(), ocekavane, `${popis} je vidět právě jedno správné video`);
		assert.deepEqual(hrajici(), ocekavane, `${popis} hraje právě jedno správné video`);
		assert.equal(el('kviz-verdikt').textContent, spravne ? '✔ Správně!' : '✘ Špatně', `${popis} je u videa výsledek`);
		el('kviz-dalsi').click();
	}
	for (const [popis, top, vyska, posun] of POLOHY) for (omezenyPohyb of [false, true]) {
		el('kviz-ukoncit').click();
		el('kviz-start').click();
		posuny.length = 0;
		umisti(top, vyska);
		el('kviz-odpovedi').children[0].click();
		// objekt vznikl v jiném kontextu VM, proto porovnání přes JSON
		assert.equal(JSON.stringify(posuny), JSON.stringify(posun ? [{ top: posun, behavior: omezenyPohyb ? 'instant' : 'smooth' }] : []), `posun stránky: ${popis}`);
		for (const [zadani, zpet] of [[50, 0], [-120, -130]]) {
			posuny.length = 0;
			el('kviz-cislo').poloha = { top: zadani, bottom: zadani + 30 };
			el('kviz-dalsi').click();
			assert.equal(JSON.stringify(posuny.map((p) => p.top)), JSON.stringify(zpet ? [zpet] : []), 'zadání další otázky je v okně');
			el('kviz-odpovedi').children[0].click();
		}
	}
}

dokaz();
const podvrhy = [
	['.kviz-video[hidden] { display: none; }', ''],
	['const ukaz = jeSpravne ? vidTanci : vidLomi;', 'const ukaz = jeSpravne ? vidLomi : vidTanci;'],
	['ukaz.play()', 'skryj.play()'],
	['skryj.hidden = true;', 'skryj.hidden = false;'],
	["textContent = jeSpravne ? '✔ Správně!' : '✘ Špatně'", "textContent = jeSpravne ? '✘ Špatně' : '✔ Správně!'"],
	['				ukazVOkne();\n', ''],
	['if (video.top >= 0 && video.bottom <= window.innerHeight) return;', ''],
	['if (zadani.top < 0) posunStranku(zadani.top - OKRAJ);', ''],
	["? 'instant' : 'smooth'", "? 'smooth' : 'smooth'"],
	['<div class="kviz-odpovedi" id="kviz-odpovedi"></div>', '<div class="kviz-odpovedi" id="kviz-odpovedi"></div><p>vložený obsah</p>'],
];
for (const [z, na] of podvrhy) {
	assert.ok(zdroj.includes(z), 'podvrh musí zasáhnout skutečný zdroj: ' + z);
	assert.throws(() => dokaz(zdroj.replace(z, na)), assert.AssertionError, 'podvrh musí selhat: ' + z);
}
console.log(`Videa profesora: po správné i špatné odpovědi je vidět a hraje právě jedno správné video, v okně hned za odpověďmi; ${podvrhy.length} podvrhů odmítnuto.`);
