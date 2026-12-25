// Nastavení „graf“: poloha rotoru je svázaná s bodem, který kreslí sinusoidu.
import { TAU, DILKU, napeti } from './fyzika.js';

export const OKNO = 2, NEJVIC = 2; // sekund v grafu; největší počet otoček za sekundu
const MAX = DILKU * NEJVIC, BARVA = '#d9480f';

/** Bod v grafu: cykly = otočky od začátku grafu, otacky = otočky za sekundu. x = čas v sekundách, u = napětí v dílcích. */
export const bod = (cykly, otacky) => ({ t: cykly / otacky, u: napeti(cykly * TAU, otacky) });
/** Věta pod grafem k zastavenému nebo zpomalenému okamžiku. */
export const vetaOkamziku = (uhel) => { const x = Math.sin(uhel); return Math.abs(x) < 0.08 ? 'Nulové napětí, proud mění směr.' : Math.abs(x) > 0.985 ? `Největší napětí${x < 0 ? ', opačný směr' : ''}.` : `Proud teče ${x > 0 ? 'jedním' : 'opačným'} směrem.`; };
export const cisla = (otacky) => [`T = ${otacky === 1 ? '1 s' : `${1000 / otacky} ms`}`, `f = ${otacky} Hz`];

function vytvorGraf(koren) {
	const p = koren.querySelector('.ag-panel'), graf = p.querySelector('.ag-graf'), stav = p.querySelector('.ag-stav'), cis = p.querySelector('.ag-cisla');
	graf.innerHTML = `<g class="ag-osy"></g><path class="ag-drive" fill="none" stroke="#ffc9a3" stroke-width="4" stroke-linejoin="round"/><path class="ag-stopa" fill="none" stroke="${BARVA}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><g class="ag-znacky"></g><path class="ag-perioda" fill="none" stroke="#1864ab" stroke-width="3" stroke-linejoin="round"/><text class="ag-t" text-anchor="middle" style="fill:#1864ab"></text><path class="ag-svisle" stroke="${BARVA}" stroke-width="2.5" stroke-dasharray="5 4"/><circle class="ag-bod" r="7.5" fill="${BARVA}" stroke="#2b2a26" stroke-width="2.5"/>`;
	const $ = (v) => graf.querySelector(v), osy = $('.ag-osy'), drive = $('.ag-drive'), stopa = $('.ag-stopa'), znacky = $('.ag-znacky'), per = $('.ag-perioda'), tT = $('.ag-t'), svisle = $('.ag-svisle'), b = $('.ag-bod');
	let W = 0, H = 0, posledni = null, klic = '';
	const DOLE = 18, KRAJ = 34, X = (t) => KRAJ + ((W - KRAJ - 30) * t) / OKNO, S = () => (H - DOLE) / 2, Y = (u) => S() - (u / MAX) * (S() - 8);
	const cara = (a, c, ot) => { if (c - a < 1e-4) return ''; const n = Math.max(2, Math.ceil((c - a) * 48)); return 'M' + Array.from({ length: n + 1 }, (_, i) => { const q = bod(a + ((c - a) * i) / n, ot); return `${X(q.t).toFixed(1)},${Y(q.u).toFixed(1)}`; }).join('L'); };
	const zmena = (el, co, h) => { if (el[co] !== h) el[co] = h; };
	const pozor = new ResizeObserver(() => {
		const r = graf.getBoundingClientRect();
		if (!r.width || (r.width === W && r.height === H)) return;
		W = r.width; H = r.height; klic = '';
		graf.setAttribute('viewBox', `0 0 ${W} ${H}`);
		osy.innerHTML = `<path d="M${X(1)},4 V${H - 2} M${X(2)},4 V${H - 2}" stroke="#ced4da" stroke-width="1.5"/><path d="M${KRAJ},2 V${H - DOLE} M${KRAJ},${S()} H${W - 3} l-8,-5 m8,5 l-8,5" fill="none" stroke="#2b2a26" stroke-width="2.5"/><text x="${W - 2}" y="${S() - 9}" text-anchor="end">čas</text><text transform="translate(18 ${S()}) rotate(-90)" text-anchor="middle">napětí</text><text x="${X(1) + 5}" y="${H - 4}">1 s</text><text x="${X(2) - 5}" y="${H - 4}" text-anchor="end">2 s</text>`;
		if (posledni) ukaz(posledni);
	});
	pozor.observe(graf);

	/** c = otočky od začátku grafu, od = kde stopa začala, minula = odkud je nakreslená minulá stopa (nebo null), sila = 0 až 1 při rozběhu */
	function ukaz(d) {
		posledni = d;
		const { c, od, minula, otacky, rezim, sila, hotova } = d, kresli = rezim === 'chod' || rezim === 'ukazka', q = bod(c, otacky), u = rezim === 'stoji' ? 0 : q.u * sila;
		if (W) {
			const x = X(q.t).toFixed(1), y = Y(u).toFixed(1);
			b.setAttribute('cx', x); b.setAttribute('cy', y); svisle.setAttribute('d', `M${x},${S()} V${y}`);
			stopa.setAttribute('d', kresli ? cara(od, c, otacky) : '');
			drive.setAttribute('d', kresli && minula != null ? cara(Math.max(minula, c), OKNO * otacky, otacky) : '');
			// úsek periody a názvy míst se objeví, až je bod nakreslí
			const videt = (m) => kresli && (minula != null && minula <= m ? true : od <= m && c >= m - 2e-3), T = kresli && hotova;
			const k = [W, H, otacky, T, ...[0, 0.25, 0.5, 0.75, 1].map(videt)].join();
			if (k !== klic) {
				klic = k;
				const x1 = X(1 / otacky), y1 = H - 9;
				per.setAttribute('d', T ? `M${KRAJ},${S() + 6} V${H - 2} M${x1},${S() + 6} V${H - 2} M${KRAJ + 2},${y1} H${x1 - 2} M${KRAJ + 10},${y1 - 5} L${KRAJ + 2},${y1} L${KRAJ + 10},${y1 + 5} M${x1 - 10},${y1 - 5} L${x1 - 2},${y1} L${x1 - 10},${y1 + 5}` : '');
				zmena(tT, 'textContent', T ? 'T' : ''); tT.setAttribute('x', (KRAJ + x1) / 2); tT.setAttribute('y', H - 3.5);
				tT.setAttribute('stroke', '#fff'); tT.setAttribute('stroke-width', 8); tT.setAttribute('paint-order', 'stroke');
				const kruh = (m) => { const z = bod(m, otacky); return `<circle cx="${X(z.t)}" cy="${Y(z.u)}" r="4.5" fill="#fff" stroke="#2b2a26" stroke-width="2"/>`; };
				const popis = (m, dx, dy, t, kotva) => { const z = bod(m, otacky); return `<text x="${X(z.t) + dx}" y="${Y(z.u) + dy}" text-anchor="${kotva}">${t}</text>`; };
				znacky.innerHTML = [0, 0.25, 0.5, 0.75, 1].filter(videt).map((m) => kruh(m) + (otacky > 1 || X(1) - X(0) < 94 ? '' : m === 0.25 ? popis(m, 0, -12, 'největší', 'middle') : m === 0.75 ? popis(m, 0, 25, 'největší', 'middle') : m === 0.5 ? popis(m, 7, -9, 'nula', 'start') : '')).join('');
			}
		}
		zmena(stav, 'textContent', rezim === 'stoji' ? 'Rotor stojí, napětí je nulové.' : rezim === 'rozbeh' ? 'Otáčky rotoru se mění.' : rezim === 'chod' ? (otacky === 1 ? 'Za 1 s: 1 otočka, 1 vlna.' : `Za 1 s: ${otacky} otočky, ${otacky} vlny.`) : vetaOkamziku(c * TAU));
		const cis1 = kresli ? cisla(otacky).join('|') : '';
		if (cis.dataset.je !== cis1) { cis.dataset.je = cis1; cis.innerHTML = cis1 && cis1.split('|').map((t) => `<span>${t}</span>`).join(''); }
		Object.assign(p.dataset, { rezim, napeti: u.toFixed(3), otocky: c.toFixed(4), cas: q.t.toFixed(4) }); // pro zkoušky
	}
	return { ukaz, zrus: () => pozor.disconnect() };
}

export function nastavGraf(popis, stavba) {
	let koren = null;
	const dily = popis.dily.map((d) => ({ ...d })), dilKlika = dily.find((d) => d.id === 'klika');
	const postav = (n) => {
		const { rotor, klika, ukazSipky } = stavba(n, 1), graf = vytvorGraf(koren ?? document.querySelector(`[data-m3="${popis.id}"]`));
		let ukazka = false, krokMinule = -1, cyklyMinule = 0, rezimMinule = '', otackyMinule = 0, zaklad = 0, start = 0;
		return function obnov(s) {
			rotor.rotation.x = klika.rotation.x = s.uhel;
			// jmenovka drží u kliky v každém natočení (jádro ji jinak dává pod celý kruh, který klika opíše)
			dilKlika.stitekPosun = [0, 1.6 - Math.max(0.3, 0.15 - 1.6 * Math.cos(s.uhel)), 0];
			const k = popis.kroky[s.krok], hotovaVlna = s.omezeny && k && !k.faze; // bez pohybu ukáže krok „Rychleji“ rovnou nakreslenou vlnu
			// zastavený krok je okamžik z chodu; ručně zastavený rotor stojí a napětí nemá
			if (s.krok !== krokMinule) { if (k?.faze) ukazka = true; krokMinule = s.krok; }
			if (s.bezi || s.vykon > 0) ukazka = false; else if (hotovaVlna || (k?.faze && s.cykly !== cyklyMinule)) ukazka = true;
			cyklyMinule = s.cykly;
			const otacky = s.rychlost, rezim = ukazka ? 'ukazka' : s.vykon >= 1 ? 'chod' : s.vykon > 0 ? 'rozbeh' : 'stoji', delka = OKNO * otacky;
			// graf začíná na celé otočce, aby vlna vždy vycházela z nuly
			if (rezim === 'chod' && (rezimMinule !== 'chod' || otacky !== otackyMinule)) { zaklad = Math.floor(s.cykly); start = s.cykly - zaklad; }
			if (rezim === 'ukazka' && k?.faze) zaklad = s.omezeny ? Math.round(s.cykly - k.stoj) : Math.floor(s.cykly);
			if (rezim === 'ukazka' && hotovaVlna) zaklad = Math.floor(s.cykly + 1e-6) - 1;
			if (rezim === 'stoji' || (rezim === 'rozbeh' && rezimMinule !== 'chod' && rezimMinule !== 'rozbeh')) zaklad = Math.floor(s.cykly);
			rezimMinule = rezim; otackyMinule = otacky;
			const cele = s.cykly - zaklad, kolo = Math.floor(cele / delka + 1e-9), c = cele - kolo * delka;
			graf.ukaz({ c, otacky, rezim, sila: rezim === 'rozbeh' ? s.vykon : 1,
				od: rezim === 'chod' && kolo === 0 ? start : 0, minula: rezim === 'chod' && kolo > 0 ? (kolo === 1 ? start : 0) : null,
				hotova: rezim === 'chod' ? cele - start >= 1 : cele > 0.99 });
			ukazSipky(s, otacky, rezim === 'stoji' ? 0 : rezim === 'rozbeh' ? s.vykon : 1, NEJVIC);
		};
	};
	const pripoj = ({ koren: k, scena }) => {
		koren = k;
		const s = scena.stav, { krok, chod, rozloz, rychlost } = scena;
		scena.rozloz = (t) => { if (t > 0) { chod(false); s.vykon = 0; } rozloz(t); }; // rozložený rotor se netočí
		scena.chod = (ano) => { if (ano && s.rozlozeniCil > 0) rozloz(0); chod(ano); }; // Spustit model nejdřív složí
		scena.krok = (i) => { krok(i); rychlost(popis.kroky[i].faze ? 1 : 2); }; // věty kroků platí pro jednu, v posledním pro dvě otočky za sekundu
		scena.rychlost = (r) => { if (s.krok >= 0 && r !== s.rychlost) scena.vyber(null); rychlost(r); };
	};
	return { ...popis, dily, rychlost: 1, otacekNaCyklus: 1, postav, pripoj };
}
