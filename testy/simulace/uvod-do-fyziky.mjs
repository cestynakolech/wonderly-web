#!/usr/bin/env node
// Ověření UvodDoFyzikySimulace.astro: Galileův pokus s kuličkami na nakloněné rovině.
//
// Nejtišeji by tu lhal pohyb. Kdyby jedna kulička jela rychleji nebo prkno mělo jiný sklon,
// než jaký patří k naměřenému času, scéna by dál vypadala hezky. Proto se sklon čte
// z NAKRESLENÉHO prkna a poloha kuličky se porovnává s vlastním výpočtem testu
// (plná koule, která se valí: a = 5/7 · g · sin sklonu), ne s funkcí komponenty.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const zdroj = readFileSync(process.argv[2] ?? 'src/components/skola2/UvodDoFyzikySimulace.astro', 'utf8');
const skript = zdroj.match(/<script>([\s\S]*?)<\/script>/)[1];

let chyb = 0;
const ok = (podminka, popis) => {
	console.log(`${podminka ? '✅' : '❌'} ${popis}`);
	if (!podminka) chyb++;
};
const blizko = (a, b, o) => Math.abs(a - b) <= o;

// Každé spuštění má vlastní hodiny; snímky animace pouští test po 20 ms.
function spust(omezitPohyb = false) {
	const prvky = new Map();
	let cas = 1000;
	let fronta = [];
	const prvek = (id) => {
		if (!prvky.has(id)) {
			if (!zdroj.includes(`id="${id}"`)) throw new Error(`Skript sahá na id, které v komponentě není: ${id}`);
			prvky.set(id, {
				id, atributy: {}, textContent: '', posluchaci: {},
				value: (zdroj.match(new RegExp(`id="${id}"[^>]*value="([^"]*)"`)) || [])[1] ?? '',
				setAttribute(k, v) { this.atributy[k] = String(v); },
				addEventListener(e, f) { (this.posluchaci[e] ||= []).push(f); },
			});
		}
		return prvky.get(id);
	};
	const sandbox = {
		document: { getElementById: prvek }, console, Math,
		performance: { now: () => cas },
		requestAnimationFrame: (f) => { fronta.push(f); },
		matchMedia: (dotaz) => ({ matches: omezitPohyb && dotaz.includes('reduce') }),
	};
	vm.createContext(sandbox);
	vm.runInContext(skript, sandbox);
	const klik = (id) => prvek(id).posluchaci.click.forEach((f) => f());
	return {
		prvek, klik,
		text: (id) => prvek(id).textContent,
		atr: (id, k) => prvek(id).atributy[k],
		sklon(i) { prvek('udf-sklon').value = String(i); prvek('udf-sklon').posluchaci.input.forEach((f) => f()); },
		posun(ms) {
			for (let t = 0; t < ms; t += 20) {
				cas += 20;
				const ted = fronta;
				fronta = [];
				ted.forEach((f) => f());
			}
		},
		body: (id) => prvek(id).atributy.points.split(' ').map((b) => b.split(',').map(Number)),
		kulicka(k) {
			const [, x, y, uhel] = prvek('udf-' + k).atributy.transform.match(/^translate\((\S+) (\S+)\) rotate\((\S+)\)$/).map(Number);
			return { x, y, uhel };
		},
	};
}

const G = 9.81, DRAHA_M = 4, R = 16;
const CASY = [4, 3, 2];
const NAZVY = ['mírný', 'střední', 'strmý'];

console.log('— výchozí stav a tip ——');
{
	const s = spust();
	ok(s.prvek('udf-sklon').value === '1' && s.text('udf-sklon-popis') === 'střední', 'začíná se středním sklonem');
	ok(s.text('udf-stopky') === '0 s' && s.atr('udf-pravitko', 'display') === 'inline', 'stopky ukazují 0 s a pravítko drží kuličky');
	const pred = s.atr('udf-tezka', 'transform');
	s.klik('udf-start');
	s.posun(5000);
	ok(s.atr('udf-tezka', 'transform') === pred && s.text('udf-t1') === '?' && s.text('udf-napis') === 'na startu', 'bez tipu se pokus nespustí a nic se nezměří');
	ok(s.text('udf-stav').startsWith('Nejdřív si tipni'), 'stránka řekne, že chybí tip');
	for (const [k, veta] of [['tezka', 'první bude těžká'], ['lehka', 'první bude lehká'], ['zaroven', 'obě budou dole zároveň']]) {
		s.klik('udf-tip-' + k);
		const stisknute = ['tezka', 'lehka', 'zaroven'].filter((t) => s.atr('udf-tip-' + t, 'aria-pressed') === 'true');
		ok(stisknute.length === 1 && stisknute[0] === k && s.text('udf-stav').includes(veta), `tip „${k}“: stisknuté je jen jeho tlačítko a domněnka je napsaná`);
		ok(!/dole byly|potvrdil|vyvrátil/.test(s.text('udf-stav')), `tip „${k}“: výsledek se před pokusem neprozradí`);
	}
}

console.log('\n— kresba a pohyb při každém sklonu ——');
let predchoziSin = 0;
for (let i = 0; i < 3; i++) {
	const T = CASY[i];
	const s = spust();
	s.klik('udf-tip-tezka');
	s.sklon(i);
	ok(s.text('udf-sklon-popis') === NAZVY[i] && s.atr('udf-sklon', 'aria-valuetext') === NAZVY[i], `${NAZVY[i]}: popis posuvníku i hodnota pro čtečku`);

	// prkno: rohy vpředu nahoře, vpředu dole, vzadu dole, vzadu nahoře
	const [A, B, C, D] = s.body('udf-plocha');
	const delka = Math.hypot(B[0] - A[0], B[1] - A[1]);
	const u = [(B[0] - A[0]) / delka, (B[1] - A[1]) / delka];
	const sin = u[1];
	ok(sin > predchoziSin, `${NAZVY[i]}: prkno klesá doprava a je strmější než předchozí`);
	predchoziSin = sin;
	ok(blizko(delka, 424, 0.1) && B[0] === 440 && B[1] === 262, `${NAZVY[i]}: prkno má stejnou délku a leží dolním koncem na místě`);
	ok(blizko(C[0] - B[0], 50, 0.02) && blizko(C[1] - B[1], -80, 0.02) && blizko(D[0] - A[0], 50, 0.02) && blizko(D[1] - A[1], -80, 0.02), `${NAZVY[i]}: prkno je všude stejně široké`);

	// zrychlení plné koule ze sklonu, který je nakreslený
	const a = (5 / 7) * G * sin;
	ok(blizko(Math.sqrt((2 * DRAHA_M) / a), T, 0.003), `${NAZVY[i]}: z nakresleného sklonu vychází 4 m za ${T} s`);

	// hrana, čelo, zarážka, pravítko, stojan, nápisy
	const hrana = s.body('udf-hrana'), celo = s.body('udf-celo');
	ok(hrana[0].join() === A.join() && hrana[1].join() === B.join() && blizko(hrana[2][1], B[1] + 10, 0.02) && blizko(hrana[3][1], A[1] + 10, 0.02) && hrana[2][0] === B[0] && hrana[3][0] === A[0], `${NAZVY[i]}: přední hrana navazuje na plochu`);
	ok(celo[0].join() === B.join() && celo[1].join() === C.join() && blizko(celo[2][1], C[1] + 10, 0.02) && blizko(celo[3][1], B[1] + 10, 0.02), `${NAZVY[i]}: čelo navazuje na plochu`);
	const podel = (p, q = A) => (p[0] - q[0]) * u[0] + (p[1] - q[1]) * u[1];
	const vys = (p, q = A) => (p[0] - q[0]) * u[1] - (p[1] - q[1]) * u[0];
	const zar = s.body('udf-zarazka');
	ok(blizko(podel(zar[0]), 416, 0.05) && blizko(vys(zar[0]), 0, 0.05) && zar[1].join() === B.join() && zar[2].join() === C.join() && blizko(vys(zar[5]), 14, 0.05) && blizko(vys(zar[3], D), 14, 0.05) && blizko(vys(zar[4], D), 14, 0.05) && blizko(podel(zar[4], D), 416, 0.05), `${NAZVY[i]}: zarážka stojí na prkně u dolního konce`);
	const prav = s.body('udf-pravitko');
	ok(blizko(podel(prav[0]), 36, 0.05) && blizko(vys(prav[0]), 0, 0.05) && blizko(podel(prav[1], D), 36, 0.05) && blizko(podel(prav[2], D), 36, 0.05) && blizko(podel(prav[3]), 36, 0.05) &&blizko(vys(prav[2], D), 20, 0.05) && blizko(vys(prav[3]), 20, 0.05), `${NAZVY[i]}: pravítko stojí napříč těsně před kuličkami`);
	const nohy = s.atr('udf-stojan', 'd').match(/^M(\S+) (\S+)V(\S+)M(\S+) (\S+)V(\S+)$/).slice(1).map(Number);
	ok(nohy[2] === 192 && nohy[5] === 272 && blizko(podel([nohy[3], nohy[4]]), 14, 0.05) && blizko(vys([nohy[3], nohy[4]]), -14, 0.05) && blizko(podel([nohy[0], nohy[1]], D), 14, 0.05) && nohy[1] < nohy[2] && nohy[4] < nohy[5], `${NAZVY[i]}: stojan podpírá horní konec a stojí na podlaze`);
	const del = ['x1', 'y1', 'x2', 'y2'].map((k) => +s.atr('udf-delici', k));
	const vHloubce = (p, h) => [p[0] - 50 * h, p[1] + 80 * h];
	ok(blizko(vys(vHloubce(del, 0.52)), 0, 0.05) && blizko(podel(vHloubce(del, 0.52)), 0, 0.05) && blizko(podel(vHloubce(del.slice(2), 0.52)), 416, 0.05) && blizko(vys(vHloubce(del.slice(2), 0.52)), 0, 0.05), `${NAZVY[i]}: dělicí čára vede mezi drahami až k zarážce`);
	for (const [k, h] of [['tezka', 0.77], ['lehka', 0.27]]) {
		const m = s.atr('udf-napis-' + k, 'transform').match(/^translate\((\S+) (\S+)\) rotate\((\S+)\)$/).slice(1).map(Number);
		const p = vHloubce(m, h);
		ok(blizko(podel(p), 230, 0.05) && blizko(vys(p), -6, 0.05) && blizko(Math.sin((m[2] * Math.PI) / 180), sin, 0.0005), `${NAZVY[i]}: nápis „${k}“ leží v dráze své kuličky a kopíruje sklon`);
	}

	// pohyb
	const start = { tezka: s.kulicka('tezka'), lehka: s.kulicka('lehka') };
	s.klik('udf-start');
	ok(s.atr('udf-pravitko', 'display') === 'none' && s.text('udf-napis') === 'kuličky jedou' && s.text('udf-start').includes('na start'), `${NAZVY[i]}: po kliknutí hned zmizí pravítko a změní se nápisy`);
	let nejvetsi = 0, nejSkok = 0, stopkySedi = true, dotyk = true, naraz = true, valeni = true, zpet = false, predtim = 0;
	for (let ms = 20; ms < T * 1000; ms += 20) {
		s.posun(20);
		const t = ms / 1000;
		const cekam = 95 * 0.5 * a * t * t;
		const ujete = {};
		for (const [k, h] of [['tezka', 0.77], ['lehka', 0.27]]) {
			const q = s.kulicka(k);
			const p = vHloubce([q.x, q.y], h);
			ujete[k] = podel(p) - 20;
			nejvetsi = Math.max(nejvetsi, Math.abs(ujete[k] - cekam));
			if (!blizko(vys(p), R, 0.05)) dotyk = false;
			if (!blizko((q.uhel * Math.PI) / 180 * R, ujete[k], 0.1)) valeni = false;
		}
		if (!blizko(ujete.tezka, ujete.lehka, 0.05)) naraz = false;
		nejSkok = Math.max(nejSkok, ujete.tezka - predtim);
		if (ujete.tezka < predtim - 0.05) zpet = true;
		predtim = ujete.tezka;
		if (s.text('udf-stopky') !== Math.floor(t) + ' s') stopkySedi = false;
	}
	ok(nejvetsi < 0.6, `${NAZVY[i]}: poloha odpovídá ½·a·t² (největší odchylka ${nejvetsi.toFixed(2)} z 380 jednotek)`);
	ok(dotyk && valeni, `${NAZVY[i]}: kuličky se celou cestu dotýkají prkna a valí se bez klouzání`);
	ok(naraz && !zpet && nejSkok < 9, `${NAZVY[i]}: obě jedou stejně, plynule a jen dolů`);
	ok(stopkySedi, `${NAZVY[i]}: stopky ukazují celé sekundy`);
	ok(s.text(`udf-t${i}`) === '?' && s.text('udf-napis') === 'kuličky jedou', `${NAZVY[i]}: těsně před cílem ještě není nic zapsané`);
	s.posun(20);
	ok(s.text(`udf-t${i}`) === `${T} s` && s.text(`udf-l${i}`) === `${T} s` && s.text('udf-stopky') === `${T} s`, `${NAZVY[i]}: v čase ${T} s se zapíše ${T} s oběma kuličkám`);
	const konec = s.kulicka('lehka');
	ok(blizko(podel(vHloubce([konec.x, konec.y], 0.27)) + R, 416, 0.05), `${NAZVY[i]}: kulička se zastaví právě o zarážku`);
	ok([0, 1, 2].filter((k) => s.text('udf-t' + k) !== '?').length === 1, `${NAZVY[i]}: ostatní řádky tabulky zůstaly prázdné`);
	ok(s.text('udf-napis') === 'dole zároveň' && s.text('udf-stav').includes(`${T} s, dole byly zároveň`), `${NAZVY[i]}: výsledek je napsaný ve scéně i pod ní`);
	const pak = s.atr('udf-tezka', 'transform');
	s.posun(3000);
	ok(s.atr('udf-tezka', 'transform') === pak, `${NAZVY[i]}: po dojezdu kuličky stojí`);
	s.klik('udf-tip-lehka');
	ok(s.kulicka('tezka').x === start.tezka.x && s.kulicka('lehka').y === start.lehka.y && s.text('udf-stopky') === '0 s', `${NAZVY[i]}: nový tip vrátí kuličky na start`);
}

console.log('\n— funkce ujeto ——');
{
	const f = spust().prvek('udf-svg').__ujeto;
	ok([0, 1, 2].every((i) => f(i, 0) === 0 && blizko(f(i, CASY[i]), 4, 1e-9) && f(i, 99) === 4 && blizko(f(i, CASY[i] / 2), 1, 1e-9)), 'v polovině času ujede čtvrtinu dráhy a za zarážku nejede');
}

console.log('\n— závěr podle tipu ——');
{
	const s = spust();
	const pokus = (i) => { s.sklon(i); s.klik('udf-start'); s.posun(4200); };
	s.klik('udf-tip-tezka');
	pokus(1);
	ok(s.text('udf-stav').includes('vyvrátil') && !s.text('udf-stav').includes('potvrdil') && s.text('udf-stav').includes('mění se domněnka'), 'tip „těžká“: pokus domněnku vyvrátil');
	ok(!s.text('udf-stav').includes('Galileo') && s.text('udf-stav').includes('jiném sklonu'), 'po jednom měření závěr ještě nepadne, stránka vybídne k dalšímu');
	s.klik('udf-tip-lehka');
	pokus(0);
	ok(s.text('udf-stav').includes('vyvrátil') && !s.text('udf-stav').includes('Galileo'), 'tip „lehká“: vyvrátil, dvě měření ještě nestačí');
	s.klik('udf-tip-zaroven');
	pokus(2);
	ok(s.text('udf-stav').includes('potvrdil') && !s.text('udf-stav').includes('vyvrátil'), 'tip „obě zároveň“: pokus domněnku potvrdil');
	ok(s.text('udf-stav').includes('když tělesům nepřekáží vzduch, padají všechna stejně rychle') && s.text('udf-stav').includes('Rozhoduje pokus'), 'po třech sklonech přijde závěr z výkladu');
	ok([0, 1, 2].every((i) => s.text('udf-t' + i) === CASY[i] + ' s' && s.text('udf-l' + i) === CASY[i] + ' s'), 'tabulka drží všechna tři měření');
}

console.log('\n— přerušení a omezený pohyb ——');
{
	const s = spust();
	s.klik('udf-tip-tezka');
	const pred = s.atr('udf-tezka', 'transform');
	s.klik('udf-start');
	s.posun(1000);
	ok(s.atr('udf-tezka', 'transform') !== pred, 'kulička je v půlce cesty');
	s.klik('udf-start');
	s.posun(4000);
	ok(s.atr('udf-tezka', 'transform') === pred && s.text('udf-t1') === '?', 'druhý klik vrátí kuličky na start a nic nezapíše');
	s.klik('udf-start');
	s.posun(1000);
	s.sklon(2);
	s.posun(4000);
	ok([0, 1, 2].every((i) => s.text('udf-t' + i) === '?') && s.text('udf-napis') === 'na startu', 'změna sklonu za jízdy pokus zruší');
	s.klik('udf-start');
	s.posun(2100);
	s.klik('udf-start');
	ok(s.text('udf-napis') === 'kuličky jedou' && s.text('udf-stopky') === '0 s', 'po dojezdu jde pokus tlačítkem hned zopakovat');

	const k = spust(true);
	k.klik('udf-tip-zaroven');
	k.klik('udf-start');
	ok(k.text('udf-stopky') === '3 s' && k.text('udf-napis') === 'dole zároveň' && k.text('udf-t1') === '3 s', 'při omezeném pohybu je výsledek vidět hned, bez animace');
}

console.log(chyb ? `\n❌ ${chyb} chyb` : '\n✅ Vše v pořádku');
process.exit(chyb ? 1 : 0);
