#!/usr/bin/env node
// Ověření SireniTeplaSimulace.astro — šíření tepla vedením, prouděním a zářením.
//
// Nejtišeji by tu lhal SMĚR: teplá voda, která nad plotnou klesá, teplo tekoucí
// k teplejšímu konci, nebo bílá deska teplejší než černá. Test proto měří
// polohy a barvy z vykreslené scény, ne jen návratové hodnoty funkcí.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const zdroj = readFileSync(process.argv[2], 'utf8');
const skript = zdroj.match(/<script>([\s\S]*?)<\/script>/)[1];

function spust(klid = false) {
	const prvky = new Map();
	const fronta = [];
	let ted = 0;
	const novy = (id) => {
		const p = {
			id, atributy: {}, textContent: '', innerHTML: '', posluchaci: {}, hidden: false, value: '0',
			setAttribute(k, v) { this.atributy[k] = String(v); },
			addEventListener(e, f) { (this.posluchaci[e] ||= []).push(f); },
		};
		prvky.set(id, p);
		return p;
	};
	const sandbox = {
		document: { getElementById: (id) => prvky.get(id) || novy(id) },
		performance: { now: () => ted },
		requestAnimationFrame: (f) => { fronta.push(f); },
		matchMedia: () => ({ matches: klid }),
		console,
	};
	vm.createContext(sandbox);
	vm.runInContext(skript, sandbox);
	const g = (id) => prvky.get(id);
	return {
		g,
		klik: (id) => { for (const f of g(id).posluchaci.click) f(); },
		cas: (c) => { g('sit-cas').value = String(c); for (const f of g('sit-cas').posluchaci.input) f(); },
		// přehraje zadaný počet milisekund po 20 ms
		prehraj: (ms) => { for (let i = 0; i < ms / 20 && fronta.length; i++) { ted += 20; fronta.shift()(ted); } },
		scena: () => g('sit-scena').innerHTML,
		stav: () => g('sit-stav').textContent,
	};
}

let chyby = 0;
const ok = (p, t) => { console.log(`${p ? '✅' : '❌'} ${t}`); if (!p) chyby++; };

const s = spust();
const svg = s.g('sit-svg');
const { __teplotyRukojeti: rukojet, __teplotyKovu: kov, __vodaVCase: voda, __teplotaDesky: deska, __stupen: stupen, __BARVY: BARVY, __PLOTNA: PLOTNA } = svg;
const CASY = Array.from({ length: 21 }, (_, i) => i * 5);
const kolecka = (html, r) => [...html.matchAll(/<circle cx="([-\d.]+)" cy="([-\d.]+)" r="(\d+)" fill="(#\w+)" stroke="#2b2a26" stroke-width="1.5"/g)]
	.filter((m) => +m[3] === r).map((m) => ({ x: +m[1], y: +m[2], stupen: BARVY.indexOf(m[4]) }));

console.log('— vedení —');
{
	ok([0, 0.19, 0.2, 0.4, 0.6, 0.8, 1].map(stupen).join() === '0,0,1,2,3,4,4', 'pět stupňů barvy po pětinách, od studené po horkou');
	for (const m of ['kovova', 'drevena', 'plastova']) {
		let klesa = true, roste = true, meze = true;
		CASY.forEach((c, k) => {
			const t = rukojet(m, c);
			if (t.some((x) => !(x >= 0 && x <= 1))) meze = false;
			if (t.some((x, i) => i && x > t[i - 1] + 1e-12)) klesa = false;
			if (k && t.some((x, i) => x < rukojet(m, CASY[k - 1])[i] - 1e-12)) roste = false;
		});
		ok(klesa && meze, `${m}: teplota od hrnce k ruce nikdy neroste (teplo jde od teplejšího k chladnějšímu)`);
		ok(roste, `${m}: žádná částice během ohřevu nevychladne`);
	}
	ok(rukojet('kovova', 0).length === 9 && rukojet('kovova', 0).every((x) => x === 0), 'na začátku je celá rukojeť studená');
	ok(CASY.slice(1).every((c) => rukojet('kovova', c)[8] > rukojet('drevena', c)[8]), 'konec kovové rukojeti je v každém čase teplejší než dřevěné');
	ok(stupen(rukojet('kovova', 100)[8]) >= 3, 'kov: teplo dojde až k ruce');
	ok(stupen(rukojet('drevena', 100)[8]) === 0 && stupen(rukojet('drevena', 100)[0]) >= 2, 'dřevo: začátek se ohřeje, konec u ruky zůstane studený');
	ok(CASY.every((c) => rukojet('drevena', c).join() === rukojet('plastova', c).join()), 'dřevo a plast se nerozlišují (výklad je neporovnává)');

	s.klik('sit-kovova');
	s.cas(100);
	const horka = kolecka(s.scena(), 8);
	ok(horka.every((p, i) => !i || p.x - horka[i - 1].x > 16), 'ani rozkmitané částice se nepřekrývají');
	ok(horka.length === 9 && horka[8].stupen >= 3, 'scéna: 9 částic, u kovu je poslední horká');
	ok(horka.every((p, i) => Math.abs(p.x - (142 + i * 21)) <= 2.1 && Math.abs(p.y - 184) <= 2.1), 'částice se jen chvějí, žádná se nepřemístí');
	ok(s.scena().includes('chňapka') && /tepelný vodič/.test(s.stav()), 'u horkého konce je chňapka a text mluví o vodiči');
	const sipka = () => +(/<line x1="132.0" y1="146.0" x2="([\d.]+)"/.exec(s.scena()) || [])[1];
	ok(sipka() === 142 + 8 * 21 - 11, 'šipka tepla sahá až k poslední částici');
	s.klik('sit-drevena');
	const drevo = kolecka(s.scena(), 8);
	ok(drevo[8].stupen === 0 && !s.scena().includes('chňapka') && /Dřevo.*izolant/.test(s.stav()), 'přepnutí na dřevo ve stejném čase: konec studený, bez chňapky, izolant');
	const teple = drevo.filter((p) => p.stupen >= 1).length;
	ok(sipka() === 142 + (teple - 1) * 21 - 11, `u dřeva šipka končí u ${teple}. částice`);
	s.klik('sit-plastova');
	ok(/^Plast.*izolant/.test(s.stav()) && s.scena().includes('z plastu'), 'plast je také izolant');
	s.klik('sit-kovova');
	const prvni = Array.from({ length: 101 }, (_, c) => c).find((c) => stupen(rukojet('kovova', c)[8]) === 3);
	s.cas(prvni);
	ok(s.scena().includes('chňapka') && /tepelný vodič/.test(s.stav()), `chňapka i text přijdou společně, jakmile je konec horký (čas ${prvni})`);
	s.cas(prvni - 1);
	ok(!s.scena().includes('chňapka') && /předávají/.test(s.stav()), 'a ne dřív');
	ok(rukojet('kovova', 0.25)[0] === 0.45 && rukojet('drevena', 0.25)[0] === 0.006, 'jeden krok výpočtu: první částice přijme podíl daný vodivostí');
	s.cas(10);
	ok(/předávají/.test(s.stav()) && !s.scena().includes('chňapka'), 'kov po chvilce: teplo teprve postupuje, ruka je bez chňapky');
	s.cas(0);
	ok(isNaN(sipka()) && /zatím studená/.test(s.stav()), 'na začátku žádná šipka tepla');
}

console.log('\n— proudění —');
{
	for (const [misto, px] of Object.entries(PLOTNA)) {
		let nahoru = 0, spatne = 0, klesaDal = 0;
		for (let c = 20; c < 100; c += 4) {
			const a = voda(misto, c), b = voda(misto, c + 0.5);
			a.forEach((p, i) => {
				if (Math.abs(p.y - 171) > 15) return;                    // jen svislé úseky smyček
				const dy = b[i].y - p.y;
				if (Math.abs(p.x - px) < 45) { if (dy < 0) nahoru++; else if (misto !== 'uprostred' || Math.abs(p.x - px) < 30) spatne++; }
				else if (dy > 0) klesaDal++; else if (Math.abs(p.x - px) > 110) spatne++;
			});
		}
		ok(nahoru > 20 && klesaDal > 20 && spatne === 0, `plotna ${misto}: nad ní voda jen stoupá (${nahoru}×), dál klesá (${klesaDal}×), opačně ${spatne}×`);
		const vse = CASY.flatMap((c) => voda(misto, c));
		ok(vse.every((p) => p.x >= 62 && p.x <= 298 && p.y >= 124 && p.y <= 220), `plotna ${misto}: žádná částice neopustí vodu`);
		const k = voda(misto, 60);
		const stoupa = k.filter((p) => Math.abs(p.x - px) < 45 && Math.abs(p.y - 171) < 25);
		const klesa = k.filter((p) => Math.abs(p.x - px) > 60 && Math.abs(p.y - 171) < 25);
		const pr = (a) => a.reduce((x, p) => x + p.t, 0) / a.length;
		ok(pr(stoupa) > pr(klesa), `plotna ${misto}: stoupající voda je teplejší než klesající`);
		ok(voda(misto, 0).every((p) => p.t === 0) && voda(misto, 100).every((p) => stupen(p.t) >= 2), `plotna ${misto}: ze studené vody se ohřeje všechna`);
	}
	ok(voda('vlevo', 3).every((p, i) => Math.hypot(p.x - voda('vlevo', 0)[i].x, p.y - voda('vlevo', 0)[i].y) < 5), 'proudění se rozbíhá pomalu, až po ohřátí');

	s.klik('sit-proudeni');
	ok(s.g('sit-panel-proudeni').hidden === false && s.g('sit-panel-vedeni').hidden === true && s.g('sit-panel-zareni').hidden === true, 'ukazují se jen volby zvoleného pokusu');
	ok(s.g('sit-proudeni').atributy['aria-pressed'] === 'true' && s.g('sit-vedeni').atributy['aria-pressed'] === 'false', 'vybrané tlačítko je označené i pro čtečku');
	ok(/stojí/.test(s.stav()) && !s.scena().includes('stoupá'), 'na začátku voda stojí');
	s.cas(10);
	ok(/začíná ohřívat/.test(s.stav()) && !s.scena().includes('stoupá'), 'krátce po začátku se teprve ohřívá');
	const svisle = () => [...s.scena().matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="\1" y2="([\d.]+)" stroke="(#\w+)" stroke-width="5"/g)].map((m) => ({ x: +m[1], dolu: +m[3] > +m[2], b: m[4] }));
	for (const [misto, px, slovo] of [['vlevo', 95, 'Vpravo klesá'], ['uprostred', 180, 'U obou stěn klesá'], ['vpravo', 265, 'Vlevo klesá']]) {
		s.klik(`sit-${misto}`);
		s.cas(60);
		const nahoru = svisle().filter((a) => !a.dolu), dolu = svisle().filter((a) => a.dolu);
		ok(nahoru.length === 1 && nahoru[0].x === px && nahoru[0].b === '#c92a2a', `plotna ${misto}: červená šipka vzhůru je přesně nad ní`);
		ok(dolu.length === (misto === 'uprostred' ? 2 : 1) && dolu.every((a) => Math.abs(a.x - px) > 90 && a.b === '#1864ab'), `plotna ${misto}: modré šipky dolů jsou stranou`);
		ok(s.scena().includes(`<rect x="${px - 34}" y="236" width="68"`) && s.stav().includes(slovo), `plotna ${misto}: žhavé místo i text sedí`);
		ok(!/ohřála se celá/.test(s.stav()), 'uprostřed pokusu ještě netvrdí, že je ohřátá všechna voda');
	}
	s.cas(100);
	ok(/ohřála se celá/.test(s.stav()), 'na konci je ohřátá všechna voda');

	s.klik('sit-kvadr');
	ok(!/stoupá/.test(s.scena() + s.stav()) && /proudění nenastane/.test(s.stav()), 'v kusu kovu nic nestoupá a text to říká');
	for (const [misto, px] of Object.entries(PLOTNA)) {
		s.klik(`sit-${misto}`);
		for (const c of [0, 30, 100]) {
			s.cas(c);
			const k = kolecka(s.scena(), 8);
			ok(k.length === 32 && k.every((p, i) => Math.abs(p.x - (75 + (i % 8) * 30)) <= 2.1 && Math.abs(p.y - (132 + Math.floor(i / 8) * 26)) <= 2.1), `kov, plotna ${misto}, čas ${c}: částice zůstaly na místech`);
		}
		const t = kov(misto, 10), nej = t.indexOf(Math.max(...t));
		ok(nej >= 24 && Math.abs(75 + (nej % 8) * 30 - px) < 38, `kov, plotna ${misto}: nejteplejší místo je dole nad plotnou`);
		ok(t.every((x, i) => i < 8 || x >= t[i - 8] - 1e-12), `kov, plotna ${misto}: směrem od plotny vzhůru teplota klesá`);
		ok(kov(misto, 0).every((x) => x === 0) && kov(misto, 100).every((x) => x > 0.6 && x <= 1), `kov, plotna ${misto}: vedením se ohřeje celý`);
	}
}

console.log('\n— záření —');
{
	ok(CASY.slice(1).every((c) => deska('cerny', c) > deska('bily', c) && deska('bily', c) > 0), 'černá deska je v každém čase teplejší než bílá, ale hřeje se i bílá');
	ok(deska('cerny', 0) === 0 && deska('bily', 0) === 0 && deska('cerny', 100) === 0.75 && deska('bily', 100) === 0.25, 'obě začínají studené; ohřátí odpovídá podílu pohlcených vlnek (3 a 1 ze 4)');
	s.klik('sit-zareni');
	ok(!/#d9480f/.test(s.scena()) && /nedotýká/.test(s.stav()), 'na začátku ještě nic nezáří');
	s.cas(60);
	const vlnky = (b) => (s.scena().match(new RegExp(`<polygon[^>]*fill="${b}"`, 'g')) || []).length;
	const rtut = () => +/<rect x="259" y="([\d.]+)"/.exec(s.scena())[1];
	const carka = () => +/<line x1="252" y1="([\d.]+)"/.exec(s.scena())[1];
	const cerna = { odraz: vlnky('#7048e8'), dopad: vlnky('#d9480f'), h: rtut(), c: carka() };
	const obrazVzduch = s.scena();
	ok(/r="3" fill="#a5b8c7"/.test(obrazVzduch) && obrazVzduch.includes('je vzduch'), 've vzduchu jsou vidět jeho částice');
	s.klik('sit-vakuum');
	ok(!/r="3" fill="#a5b8c7"/.test(s.scena()) && s.scena().includes('je vakuum'), 've vakuu žádné částice nejsou');
	ok(rtut() === cerna.h && vlnky('#d9480f') === 4 && /šíří i vakuem/.test(s.stav()), 've vakuu se deska hřeje dál');
	s.klik('sit-bily');
	ok(cerna.dopad === 4 && vlnky('#d9480f') === 4, 'na obě desky dopadá stejné záření');
	ok(cerna.odraz === 1 && vlnky('#7048e8') === 3, 'bílá odráží víc než černá');
	ok(rtut() > cerna.h, 'teploměr u bílé desky je níž než u černé');
	ok(carka() === cerna.h && cerna.c === rtut(), 'přerušovaná čárka ukazuje přesně stav druhé desky ve stejném čase');
	ok(/Bílý.*odráží.*pomaleji/.test(s.stav()), 'text k bílé desce');
	s.klik('sit-cerny');
	ok(/Černý.*pohlcuje víc.*rychleji/.test(s.stav()), 'text k černé desce');
}

console.log('\n— tvary: šipky a vlnky —');
{
	const cisla = (t) => t.match(/-?[\d.]+/g).map(Number);
	const hroty = (html) => [...html.matchAll(/<polygon points="([^"]+)"/g)].map((m) => cisla(m[1]));
	const rovny = ([x, y, ax, ay, bx, by]) => {
		const a = Math.hypot(ax - x, ay - y), b = Math.hypot(bx - x, by - y), z = Math.hypot(ax - bx, ay - by);
		return Math.abs(a - b) < 0.3 && a > 10 && a < 15 && z > 11 && z < 17;
	};
	s.klik('sit-zareni'); s.klik('sit-bily'); s.cas(60);
	const zareni = s.scena();
	ok(hroty(zareni).length === 7 && hroty(zareni).every(rovny), 'všechny hroty vlnek jsou souměrné');
	const cesty = [...zareni.matchAll(/<path d="(M[^"]+)" fill="none" stroke="#(?:d9480f|7048e8)"/g)].map((m) => cisla(m[1]));
	let odchylka = 0;
	cesty.forEach((c, i) => {
		const [hx, hy] = hroty(zareni)[i], [x0, y0] = c;
		// osa vlnky: z koule (66, 150) do hrotu, u odražené z hrotu zpět k desce
		const zpet = hx < 200, ox = zpet ? 228 : 66, oy = zpet ? hy - ((hy - 150) / (166 + 78)) * 78 : 150;
		const d = Math.hypot(hx - ox, hy - oy);
		for (let j = 0; j < c.length; j += 2) odchylka = Math.max(odchylka, Math.abs((c[j] - ox) * (hy - oy) - (c[j + 1] - oy) * (hx - ox)) / d);
		if (!Number.isFinite(x0 + y0)) odchylka = Infinity;
	});
	ok(cesty.length === 7 && odchylka > 3.5 && odchylka < 4.3, `vlnky se vlní kolem přímého směru (nejvýš ${odchylka.toFixed(1)} bodu)`);
	const zacatky = cesty.slice().filter((c) => c[0] < 200);
	ok(zacatky.length === 4 && zacatky.every((c) => Math.abs(Math.hypot(c[0] - 66, c[1] - 150) - 36) < 0.6), 'vlnky vycházejí těsně od povrchu koule');
	let krokOk = true;
	cesty.forEach((c, i) => {
		const [hx, hy] = hroty(zareni)[i], k = c.length, dx = hx - c[0], dy = hy - c[1], d = Math.hypot(dx, dy);
		for (let j = 2; j < k; j += 2) { const krok = ((c[j] - c[j - 2]) * dx + (c[j + 1] - c[j - 1]) * dy) / d; if (Math.abs(krok - 2) > 0.35) krokOk = false; }
	});
	ok(krokOk, 'vlnění je kolmé na směr šíření');
	s.klik('sit-vedeni'); s.klik('sit-kovova'); s.cas(60);
	ok(hroty(s.scena()).length === 1 && hroty(s.scena()).every(rovny), 'hrot šipky vedení je souměrný');
	const a = kolecka(s.scena(), 8); s.cas(60.05); const b = kolecka(s.scena(), 8);
	ok(a.every((p, i) => Math.hypot(p.x - b[i].x, p.y - b[i].y) < 0.6), 'částice se chvějí plynule, neskáčou');
	const v0 = voda('vlevo', 0), v1 = voda('vlevo', 1);
	ok(v0.some((p) => p.y >= 171 && p.x < 137) && v0.every((p, i) => (v1[i].t > 0) === (p.y >= 171 && Math.abs(p.x - 95) < 42)), 'nejdřív se ohřeje jen voda v dolní polovině nad plotnou');
	s.klik('sit-proudeni'); s.klik('sit-voda'); s.cas(60);
	ok(hroty(s.scena()).length >= 2 && hroty(s.scena()).every(rovny), 'hroty šipek proudění jsou souměrné');
	const sirky = [];
	for (const z of ['vedeni', 'proudeni', 'zareni']) { s.klik(`sit-${z}`); s.cas(60); sirky.push(...[...s.scena().matchAll(/stroke-width="([\d.]+)"/g)].map((m) => +m[1])); }
	ok(sirky.length > 50 && Math.max(...sirky) <= 5, 'žádný obrys není tlustší než 5');
}

console.log('\n— poznámka pro žáka —');
for (const z of ['vedeni', 'proudeni', 'zareni']) {
	s.klik(`sit-${z}`);
	const bezVety = [0, 50, 100].filter((c) => { s.cas(c); return !s.g('sit-pozn').textContent.includes('Rychlost ohřevu jsme zvolili pro názornost, není naměřená'); });
	ok(bezVety.length === 0, `${z}: poznámka v každém čase přiznává, že rychlost ohřevu je zvolená, ne naměřená`);
}

console.log('\n— čas a ovládání —');
{
	const p = spust();
	p.klik('sit-start');
	ok(p.g('sit-start').textContent.includes('Zastavit'), 'po spuštění tlačítko nabízí zastavení');
	p.prehraj(4500);
	const pul = +p.g('sit-cas').value;
	ok(pul > 48 && pul < 52, 'za polovinu doby přehrávání je pokus v polovině');
	p.klik('sit-start');
	p.prehraj(2000);
	ok(+p.g('sit-cas').value === pul && p.g('sit-start').textContent.includes('Spustit čas'), 'zastavení čas opravdu zastaví');
	p.klik('sit-start');
	p.prehraj(20000);
	ok(+p.g('sit-cas').value === 100 && p.g('sit-start').textContent.includes('znovu') && p.g('sit-cas-slovy').textContent === 'konec', 'pokus doběhne do konce a zastaví se sám');
	p.klik('sit-start');
	ok(+p.g('sit-cas').value === 0, 'nové spuštění začne od začátku');
	p.prehraj(1000);
	p.klik('sit-proudeni');
	ok(+p.g('sit-cas').value === 0 && p.g('sit-start').textContent.includes('Spustit čas'), 'změna pokusu vrátí čas na začátek');
	p.cas(50);
	p.klik('sit-vpravo');
	ok(+p.g('sit-cas').value === 50, 'změna uvnitř pokusu čas ponechá, aby šlo porovnávat');
	p.klik('sit-proudeni');
	ok(+p.g('sit-cas').value === 50, 'opětovné zvolení téhož pokusu nic nevynuluje');
	const slova = [0, 5, 30, 35, 65, 70, 95, 100].map((c) => { p.cas(c); return p.g('sit-cas-slovy').textContent; });
	ok(new Set(slova).size === 5 && slova[1] === slova[2] && slova[3] === slova[4] && slova[5] === slova[6], 'čas má pět slovních stupňů');

	const k = spust(true);
	k.klik('sit-start');
	ok(+k.g('sit-cas').value === 25, 'bez pohybu (prefers-reduced-motion) stisk posune čas o čtvrtinu');
	k.prehraj(3000);
	ok(+k.g('sit-cas').value === 25, 'a nic se samo nehýbe');
	k.klik('sit-start'); k.klik('sit-start'); k.klik('sit-start');
	ok(+k.g('sit-cas').value === 100 && k.g('sit-start').textContent.includes('Od začátku'), 'čtvrtým stiskem je na konci');
	k.klik('sit-start');
	ok(+k.g('sit-cas').value === 0 && k.g('sit-start').textContent.includes('Posunout'), 'pátým stiskem zpět na začátku');
}

console.log(chyby ? `\n❌ ${chyby} chyb` : '\n✅ vše v pořádku');
process.exit(chyby ? 1 : 0);
