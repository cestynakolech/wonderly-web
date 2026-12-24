#!/usr/bin/env node
// Ověření NaladVlnuSimulace.astro: vlnová délka, frekvence a stálá rychlost.
//
// Nejtišeji by tu lhal obraz: počítadlo by mohlo ukazovat správné číslo, i kdyby se nakreslená
// vlna pohybovala jinak rychle nebo měla jinou délku než kóta. Proto test čte vrcholy
// z NAKRESLENÉ čáry a jejího posunu a sám počítá, kolik jich přešlo přes bránu.
// Frekvence počítá z f = c : λ vlastními čísly z výkladu, ne funkcí komponenty.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const zdroj = readFileSync(process.argv[2] ?? 'src/components/skola2/NaladVlnuSimulace.astro', 'utf8');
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
	vm.runInContext(skript, sandbox, { timeout: 5000 });
	const udalost = (id, e) => prvek(id).posluchaci[e].forEach((f) => f());
	const atr = (id, k) => prvek(id).atributy[k];
	return {
		prvek, atr,
		text: (id) => prvek(id).textContent,
		klik: () => udalost('nvl-start', 'click'),
		tahni(i) { prvek('nvl-delka').value = String(i); udalost('nvl-delka', 'input'); },
		pust() { udalost('nvl-delka', 'change'); },
		nastav(i) { this.tahni(i); this.pust(); },
		dotyk: (e) => udalost('nvl-delka', e),
		posun(ms) {
			for (let t = 0; t < ms; t += 20) {
				cas += 20;
				const ted = fronta;
				fronta = [];
				ted.forEach((f) => f());
			}
		},
		ceka: () => fronta.length,
		body: (i) => atr('nvl-vlna' + i, 'points').split(' ').map((b) => b.split(',').map(Number)),
		posunuti: (i) => Number(atr('nvl-vlna' + i, 'transform').match(/^translate\((\S+) 0\)$/)[1]),
	};
}

const DELKY = [15, 12, 10, 6, 5, 4, 3, 2, 1];
const MHZ = [20, 25, 30, 50, 60, 75, 100, 150, 300];
const X0 = 26, METR = 18, BRANA = 350, KONEC = 386;
const pevna = (n) => n.toLocaleString('cs-CZ').replace(/\s/g, '\u00a0');
const vrcholy = (body, osa) => body.filter(([, y]) => y === osa - 20).map(([x]) => x);

console.log('— kresba scény v kódu stránky ——');
{
	ok(/<line x1="350" y1="25" x2="350" y2="298"/.test(zdroj), 'brána stojí na 18. metru');
	ok([[26, '0'], [116, '5'], [206, '10'], [296, '15']].every(([x, t]) => zdroj.includes(`<text x="${x}" y="327" font-size="17" text-anchor="middle" fill="#212529">${t}</text>`)) && zdroj.includes('M26 304H386M26 298V310M116 298V310M206 298V310M296 298V310M386 298V310'), 'stupnice: 18 jednotek na metr, od 0 do 20 m');
	ok(/<rect x="26" y="0" width="360"/.test(zdroj), 'vlna je oříznutá na stupnici');
	ok([...zdroj.matchAll(/font-size="(\d+)"/g)].every((m) => +m[1] >= 17), 'písmo ve scéně má aspoň 17 jednotek');
	ok(/#nvl-delka \{[^}]*touch-action: pan-y/.test(zdroj), 'svislý tah po posuvníku posouvá stránku');
	ok(!/televiz|opalov/i.test(zdroj.replace(/^---[\s\S]*?\n---/, '')), 'nic o televizi ani o opalování');
	ok((zdroj.match(/300&nbsp;000 km\/s<\/td>/g) || []).length === 2 && zdroj.includes('<td>50 MHz</td>'), 'tabulka: obě vlny mají rychlost 300 000 km/s, šedá 50 MHz');
}

console.log('\n— výchozí stav ——');
{
	const s = spust();
	ok(s.text('nvl-delka-popis') === '3 m' && s.text('nvl-t-frekvence') === '100 MHz', 'začíná příkladem z výkladu: 3 m a 100 MHz');
	ok(s.text('nvl-popis0') === 'pro srovnání: 6 m, 50 MHz', 'šedá vlna: 6 m, 50 MHz');
	ok(s.text('nvl-start') === '▶ Pusť vlny' && s.text('nvl-stav').startsWith('Pusť vlny') && s.ceka() === 0, 'vlny čekají na tlačítko');
	ok(s.text('nvl-u0') + s.text('nvl-u1') + s.text('nvl-u2') === '', 'žádný úkol není předem splněný');
}

for (let i = 0; i < DELKY.length; i++) {
	const d = DELKY[i], f = MHZ[i];
	console.log(`\n— ${d} m ——`);
	const s = spust();
	s.tahni(i);
	ok(300000000 / d === f * 1000000, `${d} m: 300 000 000 : ${d} = ${f} milionů, celé číslo`);
	ok(s.text('nvl-delka-popis') === `${d} m` && s.text('nvl-t-delka') === `${d} m` && s.text('nvl-t-frekvence') === `${f} MHz` && s.text('nvl-popis1') === `tvoje vlna: ${d} m, ${f} MHz` && s.atr('nvl-delka', 'aria-valuetext') === `${d} m, frekvence ${f} MHz`, `${d} m: délka a frekvence souhlasí na všech místech`);
	ok(s.text('nvl-vypocet') === `${pevna(300000000)} : ${d} = ${pevna(f * 1000000)}\u00a0Hz = ${f}\u00a0MHz. Bránou by ve skutečnosti prošlo ${pevna(f * 1000000)} vln za 1 sekundu.`, `${d} m: celý výpočet`);

	for (const [k, delka, osa] of [[0, 6, 104], [1, d, 236]]) {
		const jm = k ? 'modrá' : 'šedá';
		const b = s.body(k);
		const v = vrcholy(b, osa);
		ok(v.length >= 2 && v.every((x, n) => blizko(x, X0 + (n - 1) * delka * METR, 0.02)), `${d} m, ${jm}: vrcholy po ${delka} m, první jednu délku před vysílačem`);
		ok(blizko(b[0][0], X0 - delka * METR, 0.02) && b.at(-1)[0] >= KONEC - 0.01 && b.at(-1)[0] <= KONEC + (delka * METR) / 24 + 0.01, `${d} m, ${jm}: čára sahá až na konec stupnice`);
		ok(b.every(([x, y]) => blizko(y, osa - 20 * Math.cos((2 * Math.PI * (x - X0)) / (delka * METR)), 0.1)), `${d} m, ${jm}: tvar je pravidelná vlna`);
		const konec = X0 + delka * METR, y = osa - 30;
		ok(s.atr('nvl-sipka' + k, 'd') === `M${X0} ${y - 5}V${y + 8}M${konec} ${y - 5}V${y + 8}M${X0} ${y}H${konec}M${X0 + 6} ${y - 4}L${X0} ${y}L${X0 + 6} ${y + 4}M${konec - 6} ${y - 4}L${konec} ${y}L${konec - 6} ${y + 4}`, `${d} m, ${jm}: kóta vede od vrcholu k sousednímu vrcholu`);
		const ma = ['x', 'y', 'text-anchor'].map((a) => s.atr('nvl-delka' + k, a)).join();
		const mit = delka < 4 ? [konec + 8, y + 3, 'start'] : [X0 + (delka * METR) / 2, y - 6, 'middle'];
		ok(s.text('nvl-delka' + k) === `λ = ${delka} m` && ma === mit.join(), `${d} m, ${jm}: nápis u kóty`);
	}
	ok([0, 1].every((k) => s.posunuti(k) === 0 && s.atr('nvl-tecka' + k, 'cx') === '26' && s.atr('nvl-tecka' + k, 'opacity') === '1' && s.atr('nvl-kota' + k, 'opacity') === '1' && s.text('nvl-pocet' + k) === 'prošlo vln: 0') && s.atr('nvl-spojnice', 'opacity') === '0' && s.atr('nvl-doba', 'width') === '0', `${d} m: před spuštěním vše stojí u vysílače`);

	s.klik();
	ok(s.text('nvl-start') === '⏹ Zastav' && s.text('nvl-stav').startsWith('Tečky jedou') && s.atr('nvl-kota1', 'opacity') === '0' && s.atr('nvl-kota0', 'opacity') === '0', `${d} m: po kliknutí se změní tlačítko a kóty zmizí`);
	const naBrane = [0, 0];
	const fazePredtim = [null, null];
	const ujeto = [0, 0];
	let pocty = true, rychlosti = true, tecky = true, naVrcholu = true, doba = true, spojnice = true, dojela = null, skok = 0, minula = null;
	for (let ms = 20; ms < 10000; ms += 20) {
		s.posun(20);
		const cekam = ms / 1000 * 6;                 // metry
		[[6, 0], [d, 1]].forEach(([delka, k]) => {
			const p = s.posunuti(k) / METR;
			// skutečně ujetá dráha čáry: posun roste a po celé vlnové délce začne znovu
			if (fazePredtim[k] !== null) ujeto[k] += (p - fazePredtim[k] + delka + 0.005) % delka - 0.005;
			else ujeto[k] = p;
			fazePredtim[k] = p;
			if (!blizko(ujeto[k], cekam, 0.06)) rychlosti = false;
			// kolik vrcholů čáry přešlo bránu: vrchol byl před ní a teď je na ní nebo za ní
			let n = 0;
			for (let q = -100; q <= 100; q++) { const z = q * delka; if (z < 18 && z + cekam >= 18 - 1e-9) n++; }
			naBrane[k] = n;
			if (s.text('nvl-pocet' + k) !== `prošlo vln: ${n}` && !blizko(((18 - cekam) / delka) % 1, 0, 1e-6)) pocty = false;
		});
		const x = +s.atr('nvl-tecka0', 'cx'), videt = s.atr('nvl-tecka0', 'opacity');
		if (s.atr('nvl-tecka1', 'cx') !== String(x) || s.atr('nvl-tecka1', 'opacity') !== videt) tecky = false;
		if (s.atr('nvl-spojnice', 'x1') !== String(x) || s.atr('nvl-spojnice', 'x2') !== String(x) || s.atr('nvl-spojnice', 'opacity') !== videt) spojnice = false;
		if ((x <= KONEC) !== (videt === '1')) tecky = false;
		if (videt === '1') {
			for (const [delka, k] of [[6, 0], [d, 1]]) {
				const z = (x - X0 - s.posunuti(k)) / (delka * METR);
				if (!blizko(z, Math.round(z), 0.02)) naVrcholu = false;
			}
		}
		if (minula !== null && x > minula) skok = Math.max(skok, x - minula);
		minula = x;
		if (dojela === null && x >= BRANA) dojela = ms;
		if (!blizko(+s.atr('nvl-doba', 'width'), (268 * ms) / 10000, 0.01)) doba = false;
	}
	ok(rychlosti, `${d} m: obě čáry běží stejně rychle, 6 m za sekundu na obrazovce`);
	ok(tecky && spojnice && skok < 2.3, `${d} m: tečky jedou plynule bok po boku a za stupnicí nejsou vidět`);
	ok(naVrcholu, `${d} m: tečka sedí pořád na vrcholu obou vln`);
	ok(dojela === 3000, `${d} m: tečky jsou u brány za 3 s, stejně jako u každé jiné délky`);
	ok(pocty, `${d} m: počítadla odpovídají vrcholům, které přešly bránu`);
	ok(doba && s.text('nvl-start') === '⏹ Zastav', `${d} m: ukazatel doby roste rovnoměrně`);
	s.posun(20);
	ok(s.text('nvl-pocet0') === 'prošlo vln: 10' && s.text('nvl-pocet1') === `prošlo vln: ${60 / d}` && Number.isInteger(60 / d), `${d} m: na konci 10 šedých a ${60 / d} modrých`);
	ok((60 / d) * 50 === f * 10, `${d} m: poměr počtů je stejný jako poměr frekvencí ${f} : 50`);
	ok(s.posunuti(1) === 0 && s.posunuti(0) === 0 && s.atr('nvl-kota1', 'opacity') === '1' && s.atr('nvl-tecka0', 'cx') === '26' && s.atr('nvl-doba', 'width') === '268' && s.atr('nvl-spojnice', 'opacity') === '0' && s.ceka() === 0, `${d} m: obraz skončí tam, kde začal, a animace neběží dál`);
	const krat = { 1: 'Šestkrát kratší vlna má šestkrát vyšší', 2: 'Třikrát kratší vlna má třikrát vyšší', 3: 'Dvakrát kratší vlna má dvakrát vyšší', 4: '. Kratší vlna má vyšší', 5: '. Kratší vlna má vyšší', 6: 'proto mají stejnou', 10: '. Delší vlna má nižší', 12: 'Dvakrát delší vlna má dvakrát nižší', 15: '. Delší vlna má nižší' }[d];
	const veta = s.text('nvl-stav');
	ok(veta.includes('rychlost je stejná') && veta.includes(`prošlo 10 šedých a ${60 / d} ${d === 15 ? 'modré vlny' : 'modrých vln'}`) && veta.includes(krat + ' frekvenci') && s.text('nvl-start') === '🔁 Pusť znovu', `${d} m: závěr „${krat} frekvenci“`);
}

console.log('\n— úkoly ——');
{
	const s = spust();
	s.nastav(4);
	s.klik(); s.posun(10100);
	ok(['0', '1', '2'].every((k) => s.text('nvl-u' + k) === ''), '5 m ani měření úkoly předem nesplní');
	s.nastav(6);
	ok(s.text('nvl-u0') === '', 'samotné 3 m bez předchozích 6 m nestačí');
	s.tahni(3); s.tahni(0); s.pust(); s.nastav(6);
	ok(s.text('nvl-u0') === '', 'přejetí přes 6 m se nepočítá, jen puštění');
	s.nastav(3);
	ok(s.text('nvl-u0') === '', 'na 6 m ještě není hotovo');
	s.nastav(6);
	ok(s.text('nvl-u0').startsWith('✅ Stoupla z 50 na 100\u00a0MHz') && s.text('nvl-u1') === '', 'ze 6 m na 3 m: první úkol splněn');
	s.nastav(4);
	ok(s.text('nvl-u2') === '', 'třetí úkol čeká na druhý');
	s.klik(); s.posun(10100);
	ok(s.text('nvl-u1') === '', 'měření s jinou délkou druhý úkol nesplní');
	s.nastav(6); s.klik(); s.posun(5000);
	ok(s.text('nvl-u1') === '', 'uprostřed měření ještě není hotovo');
	s.posun(5100);
	ok(s.text('nvl-u1').startsWith('✅ Ne.') && s.text('nvl-u1').includes('Rychlost je stejná'), 'po doběhnutí: rychlost se nezměnila');
	s.tahni(4);
	ok(s.text('nvl-u2') === '', 'při tažení se odpověď neprozradí');
	s.nastav(5);
	ok(s.text('nvl-u2') === '', '4 m nejsou správně');
	s.nastav(4);
	ok(s.text('nvl-u2').startsWith('✅ Ano, měří 5\u00a0m') && s.text('nvl-u2').includes(`: 5 = ${pevna(60000000)}\u00a0Hz`) && 300000000 / 5 === 60000000, '60 MHz má vlna 5 m');
}

console.log('\n— přerušení a omezený pohyb ——');
{
	const s = spust();
	s.klik(); s.posun(4000);
	ok(s.posunuti(1) >= 0 && s.text('nvl-pocet1') !== 'prošlo vln: 0', 'vlny běží');
	s.klik(); s.posun(200);
	ok(s.text('nvl-start') === '▶ Pusť vlny' && s.text('nvl-pocet1') === 'prošlo vln: 0' && s.ceka() === 0, 'druhý klik vrátí vlny na začátek');
	s.klik(); s.posun(1000); s.tahni(8); s.posun(200);
	ok(s.text('nvl-pocet1') === 'prošlo vln: 0' && s.text('nvl-start') === '▶ Pusť vlny' && s.ceka() === 0, 'změna délky měření zruší');
	s.klik(); s.posun(10100); s.klik();
	ok(s.text('nvl-start') === '⏹ Zastav' && s.text('nvl-pocet1') === 'prošlo vln: 0', 'po doběhnutí jde měření hned zopakovat');

	const p = spust();
	p.nastav(3); p.dotyk('pointerdown'); p.tahni(0); p.dotyk('pointercancel');
	ok(p.prvek('nvl-delka').value === '3' && p.text('nvl-t-delka') === '6 m' && p.text('nvl-delka1') === 'λ = 6 m', 'když dotyk posuvníku přejde v posun stránky, vrátí se původní délka');

	const k = spust(true);
	k.klik();
	ok(k.text('nvl-pocet1') === 'prošlo vln: 20' && k.ceka() === 0 && k.text('nvl-stav').includes('Dvakrát kratší'), 'při omezeném pohybu je výsledek hned, bez animace');
}

console.log(chyb ? `\n❌ ${chyb} chyb` : '\n✅ Vše v pořádku');
process.exit(chyb ? 1 : 0);
