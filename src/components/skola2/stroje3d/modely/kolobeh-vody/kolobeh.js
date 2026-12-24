// Pohyb vody krajinou: jen výpočty, bez three.js. Vody je pořád stejně: 200 dílů, žádný nepřibude ani nezmizí.
// Každý díl je právě v jednom stavu. Skupenství se mění jen v místech, kde se volá zmen().
import { HORA, MEZE, JEZERO, OBLAK, REKA, TRAVA, teren, rekaV, nejblizReky, jeMore, jeJezero, jeHora, pobrezi } from './krajina.js';

export const DILU = 200;
export const LED_MAX = 18, SNIH_MAX = 58;
export const SKUPENSTVI = { more: 'kapalina', para: 'plyn', oblak: null, pada: null, puda: 'kapalina', steka: 'kapalina', reka: 'kapalina', jezero: 'kapalina', rosa: null, snih: 'pevná látka', led: 'pevná látka' };
/** Název přeměny podle toho, z čeho do čeho voda přešla. */
export const NAZVY = { 'kapalina>plyn': 'vypařování', 'plyn>kapalina': 'kondenzace', 'plyn>pevná látka': 'desublimace', 'kapalina>pevná látka': 'tuhnutí', 'pevná látka>kapalina': 'tání' };

function nahoda(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hladce = (k) => k * k * (3 - 2 * k);
const kopieDilu = (d) => ({ ...d, cesta: d.cesta && { ...d.cesta } });

/** krok = číslo kroku (zesílí děj, o kterém krok je), jinak -1. */
export function vytvorKolobeh(semeno = 3) {
	const r = nahoda(semeno), k = { dily: [], udalosti: [], cas: 0, odTuhnuti: 0, odTani: 0 }, mezi = (a, b) => a + (b - a) * r();
	const pocet = (stav) => k.dily.reduce((s, d) => s + (d.stav === stav), 0);
	const obsazene = new Set();
	const zmen = (d, skup) => { k.udalosti.push({ dej: NAZVY[d.skup + '>' + skup], z: d.skup, na: skup, odkud: d.stav, x: d.x, y: d.y, z_: d.z, cas: k.cas }); d.skup = skup; d.puls = 1; };
	const more = (d, x, z) => { d.stav = 'more'; d.x = x; d.z = z; d.y = 0; d.t = 0; d.sx = mezi(-0.06, 0.06); d.sz = mezi(-0.06, 0.06); };
	function vypar(d, prizemni, nadMore) {
		zmen(d, 'plyn'); d.odkud = d.stav; d.stav = 'para'; d.t = 0; d.od = [d.x, d.y, d.z]; d.kyv = r() * 6.28;
		if (prizemni) { // zůstane u země a usadí se na studené trávě
			const volne = TRAVA.map((_, i) => i).filter((i) => !obsazene.has(i));
			if (volne.length) { d.stopa = volne[Math.floor(r() * volne.length)]; obsazene.add(d.stopa); d.kam = TRAVA[d.stopa].spicka; d.trva = 2.2 + 1.1 * Math.hypot(d.kam[0] - d.x, d.kam[2] - d.z); return; }
		}
		d.stopa = -1;
		// vítr nese páru od moře nad pevninu
		let x = Math.min(OBLAK.x1, Math.max(OBLAK.x0, d.x + mezi(0.6, 7.5)));
		if (nadMore) x = Math.max(OBLAK.x0, Math.min(-2.5, d.x + mezi(0.2, 2))); // sněhu na souši je dost: další vločky spadnou do moře
		d.kam = [x, mezi(OBLAK.y0, OBLAK.y1), Math.min(OBLAK.z1, Math.max(OBLAK.z0, d.z * 0.6 + mezi(-1.2, 1)))]; d.trva = mezi(5.5, 8); d.vMori = !!nadMore;
		d.vrchol = !nadMore && r() < 0.12; // nad vrcholem hory je mráz i v teple
		if (d.vrchol) { d.kam[0] = HORA.x + mezi(-0.5, 0.5); d.kam[2] = HORA.z + mezi(-0.5, 0.5); }
	}
	function dopad(d, mraz) {
		const h = teren(d.x, d.z);
		if (jeMore(d.x, d.z)) { if (d.skup === 'pevná látka') zmen(d, 'kapalina'); return more(d, d.x, d.z); }
		d.t = 0;
		// vločka na nezamrzlé hladině roztaje, na ledu zůstane ležet
		if (d.skup === 'pevná látka' && jeJezero(d.x, d.z) && Math.hypot(d.x - JEZERO.x, d.z - JEZERO.z) < JEZERO.r * (1 - pocet('led') / LED_MAX)) { zmen(d, 'kapalina'); return doJezera(d); }
		if (d.skup === 'pevná látka') { d.stav = 'snih'; d.y = Math.max(h, jeJezero(d.x, d.z) ? JEZERO.y : h) + 0.05; d.naJezere = jeJezero(d.x, d.z); d.trva = mezi(0.4, 1); return; }
		if (jeJezero(d.x, d.z)) return doJezera(d);
		doZeme(d, h);
	}
	function doZeme(d, h) { d.stav = 'puda'; d.t = 0; d.y = Math.max(0.01, h - 0.08); d.trva = mezi(2.5, 5); d.cesta = null; }
	function doJezera(d) { d.stav = 'jezero'; d.ven = false; d.t = 0; d.y = JEZERO.y; d.trva = mezi(6, 11); d.cil = null; }
	function doReky(d, i) { d.stav = 'reka'; d.u = i; d.bok = mezi(-0.08, 0.08); [d.x, d.y, d.z] = rekaV(i); }
	/** Nejbližší místo řeky, které leží níž než bod (voda teče jen z kopce). */
	function kReceNiz(x, y, z) { let [i] = nejblizReky(x, z); while (i < REKA.usti && REKA.body[i][1] > y - 0.02) i++; return i; }

	for (let i = 0; i < DILU; i++) { const d = { id: i, skup: 'kapalina', puls: 0, otoc: r() * 6.28, kyv: r() * 6.28, bok: 0, stopa: -1 }; const z = mezi(-3.8, 3.8); more(d, mezi(MEZE.x0 + 0.2, pobrezi(z) - 0.3), z); k.dily.push(d); }

	k.pocet = pocet;
	k.soucty = () => { const s = { kapalina: 0, plyn: 0, 'pevná látka': 0 }; for (const d of k.dily) s[d.skup]++; return s; };
	k.kopie = () => ({ dily: k.dily.map(kopieDilu), cas: k.cas, obsazene: [...obsazene] });
	k.obnov = (z) => { k.dily = z.dily.map(kopieDilu); k.cas = z.cas; k.odTuhnuti = k.odTani = 0; k.udalosti.length = 0; obsazene.clear(); z.obsazene.forEach((x) => obsazene.add(x)); };

	function roztaj(d) { zmen(d, 'kapalina'); k.odTani = 0; if (d.naJezere) doJezera(d); else if (jeHora(d.x, d.z)) stekej(d); else doZeme(d, d.y - 0.05); }
	const krajni = (kteri, mira) => k.dily.reduce((n, d) => (kteri(d) && (!n || mira(d) > mira(n)) ? d : n), null);
	/** Led přibývá po jednom dílu od břehu, sníh dotává odspodu. */
	function pravidelne(dt, mraz, nemrzni) {
		k.odTuhnuti = mraz && !nemrzni ? k.odTuhnuti + dt : 0; k.odTani = mraz ? 0 : k.odTani + dt;
		if (k.odTuhnuti > 0.9 && pocet('led') < LED_MAX) { const d = krajni((q) => q.stav === 'jezero', (q) => Math.hypot(q.x - JEZERO.x, q.z - JEZERO.z)); k.odTuhnuti = 0; if (d) { zmen(d, 'pevná látka'); d.stav = 'led'; d.t = 0; } }
		if (k.odTani > 2) { const d = krajni((q) => q.stav === 'snih' && q.t > q.trva, (q) => -q.y); if (d) roztaj(d); }
	}
	function maly(dt, { mraz, krok, nemrzni }) {
		k.cas += dt;
		pravidelne(dt, mraz, nemrzni);
		let snehu = pocet('snih'), ledu = pocet('led');
		const naCeste = k.dily.reduce((s, d) => s + (d.stav === 'para' && d.stopa < 0 && !d.vMori) + ((d.stav === 'oblak' || d.stav === 'pada') && d.skup === 'pevná látka' && !d.vMori), 0);
		const sance = (zaSekundu) => r() < zaSekundu * dt, rosni = krok === 2 ? 0.5 : krok === 3 ? 0.25 : mraz ? 0.1 : 0.07, vyparu = krok === 0 || krok === 1 ? 0.052 : krok === 3 ? 0.04 : mraz ? 0.028 : 0.036;
		for (const d of k.dily) {
			d.puls = Math.max(0, d.puls - dt / 0.7);
			d.t += dt;
			switch (d.stav) {
			case 'more': {
				d.x += d.sx * dt; d.z += d.sz * dt;
				if (d.x < MEZE.x0 + 0.15 || d.x > pobrezi(d.z) - 0.2) d.sx = d.x < -5 ? Math.abs(d.sx) : -Math.abs(d.sx) - 0.01;
				if (Math.abs(d.z) > 3.8) d.sz = -Math.sign(d.z) * Math.abs(d.sz);
				if (d.t > 1.5 && sance(vyparu)) vypar(d, d.z > 0 && d.x > -4.5 && r() < rosni * 1.6, mraz && snehu + naCeste >= SNIH_MAX);
				break;
			}
			case 'para': { // stoupá pořád vzhůru; k trávě se přiblíží nízko nad zemí
				const f = Math.min(1, d.t / d.trva), e = hladce(f), kyv = 0.12 * Math.sin(d.kyv + 1.7 * d.t) * Math.sin(Math.PI * f);
				d.x = d.od[0] + (d.kam[0] - d.od[0]) * (d.stopa < 0 ? f * f : e) + kyv; d.z = d.od[2] + (d.kam[2] - d.od[2]) * e + kyv * 0.6;
				d.y = d.od[1] + (d.kam[1] - d.od[1]) * (d.stopa < 0 ? f : e) + (d.stopa < 0 ? 0 : 0.35 * Math.sin(Math.PI * f));
				if (f >= 1) { zmen(d, mraz || (d.stopa < 0 && d.vrchol) ? 'pevná látka' : 'kapalina'); d.t = 0; d.stav = d.stopa < 0 ? 'oblak' : 'rosa'; d.trva = d.stopa < 0 ? mezi(4, 9) : mezi(5, 9); d.sx = d.vMori || d.vrchol ? 0 : mezi(0.02, 0.1); }
				break;
			}
			case 'oblak': // kapičky a krystalky se v oblaku vznášejí, pak začnou padat
				d.x = Math.min(OBLAK.x1, d.x + d.sx * dt);
				if (d.t > d.trva) { d.stav = 'pada'; d.t = 0; d.v = 0; }
				break;
			case 'pada': {
				const snih = d.skup === 'pevná látka';
				d.v = Math.min(snih ? 0.9 : 3, d.v + dt * (snih ? 1.2 : 5)); d.y -= d.v * dt;
				if (snih) { d.x += 0.25 * Math.sin(d.kyv + 2 * d.t) * dt; d.z += 0.25 * Math.cos(d.kyv + 1.6 * d.t) * dt; }
				const dno = jeMore(d.x, d.z) ? 0 : jeJezero(d.x, d.z) ? JEZERO.y : teren(d.x, d.z);
				if (d.y <= dno) { if (snih && dno > 0) snehu++; dopad(d, mraz); }
				break;
			}
			case 'snih': // v mrazu leží; v teple taje, nahoře na hoře pomaleji
				if (!mraz && d.t > d.trva && sance(d.naJezere ? 0.25 : 0.1 * Math.exp(-0.9 * Math.max(0, d.y - 0.5)) + 0.02)) { roztaj(d); snehu--; }
				break;
			case 'steka': case 'puda': {
				if (d.stav === 'puda' && !d.cesta) {
					if (d.t < d.trva) break;
					if (!mraz && r() < 0.45) { vypar(d, r() < rosni); break; }
					stekej(d, 'puda');
					break;
				}
				const c = d.cesta; c.s += dt * c.v; const f = Math.min(1, c.s / c.delka);
				d.x = c.od[0] + (c.kam[0] - c.od[0]) * f; d.z = c.od[2] + (c.kam[2] - c.od[2]) * f;
				const rovne = c.od[1] + (c.kam[1] - c.od[1]) * f;
				d.y = Math.min(d.y, d.stav === 'puda' ? Math.min(rovne, teren(d.x, d.z) - 0.05) : Math.max(c.kam[1], teren(d.x, d.z) + 0.03));
				d.y = Math.max(d.y, c.kam[1]);
				if (f >= 1) { d.cesta = null; doReky(d, c.i); }
				break;
			}
			case 'reka': {
				const mista = REKA.body.length / REKA.delka; d.u += 0.55 * mista * dt;
				if (d.u >= REKA.vtok && d.u < REKA.vytok && !d.vytek) { doJezera(d); break; }
				const [x, y, z] = rekaV(d.u), q = rekaV(d.u + 1), dx = q[0] - x, dz = q[2] - z, l = Math.hypot(dx, dz) || 1;
				d.x = x - (dz / l) * d.bok; d.z = z + (dx / l) * d.bok; d.y = y;
				if (d.u >= REKA.usti) { d.vytek = false; more(d, d.x, d.z); d.sx = -0.25; }
				break;
			}
			case 'jezero': {
				if (!d.cil || Math.hypot(d.cil[0] - d.x, d.cil[1] - d.z) < 0.08) { const u = r() * 6.28, q = (JEZERO.r - 0.18) * Math.sqrt(r()); d.cil = [JEZERO.x + q * Math.cos(u), JEZERO.z + q * Math.sin(u)]; }
				const vytok = REKA.body[REKA.vytok], ven = !mraz && krok !== 4 && (d.ven ||= d.t > d.trva && sance(0.3)), c = ven ? [vytok[0], vytok[2]] : d.cil, l = Math.hypot(c[0] - d.x, c[1] - d.z) || 1, v = (ven ? 0.5 : 0.16) * dt;
				d.x += ((c[0] - d.x) / l) * Math.min(l, v); d.z += ((c[1] - d.z) / l) * Math.min(l, v); d.y = JEZERO.y;
				if (ven && l < 0.06) { d.vytek = true; doReky(d, REKA.vytok); break; }
				if (!mraz && d.t > 2 && sance(0.03)) vypar(d, r() < rosni);
				break;
			}
			case 'led': if (!mraz && d.t > 1 && sance(0.14)) { zmen(d, 'kapalina'); ledu--; doJezera(d); } break;
			case 'rosa': // kapička skane do půdy, jinovatka v teple roztaje
				if (d.skup === 'pevná látka' && !mraz && d.t > 1 && sance(0.4)) { zmen(d, 'kapalina'); d.t = 0; d.trva = 3; }
				if (d.skup === 'kapalina' && d.t > d.trva) { obsazene.delete(d.stopa); d.stopa = -1; d.stav = 'pada'; d.t = 0; d.v = 0; }
				break;
			}
		}
	}
	function stekej(d, stav = 'steka') {
		const i = kReceNiz(d.x, d.y, d.z), b = REKA.body[i], delka = Math.hypot(b[0] - d.x, b[1] - d.y, b[2] - d.z);
		d.stav = stav; d.t = 0; d.trva = 0; d.vytek = false; d.cesta = { od: [d.x, d.y, d.z], kam: [...b], i, s: 0, delka: delka || 0.01, v: stav === 'puda' ? 0.35 : 0.8 };
	}
	k.jed = (dt, volby) => { for (let zb = dt; zb > 1e-9; zb -= 0.05) maly(Math.min(zb, 0.05), volby); };
	return k;
}

/** Připravené začátky kroků a obou druhů počasí (ustálený koloběh, vždy stejný). */
export const POCASI = { teplo: { mraz: false, krok: -1 }, mraz: { mraz: true, krok: -1 } };
export const KROKY = [{ mraz: false, krok: 0 }, { mraz: false, krok: 1 }, { mraz: false, krok: 2 }, { mraz: true, krok: 3 }, { mraz: true, krok: 4 }, { mraz: false, krok: 5 }];
const hotove = {};
export function zacatek(klic) {
	if (hotove[klic]) return hotove[klic];
	const k = vytvorKolobeh(), teplo = POCASI.teplo, mraz = POCASI.mraz;
	if (klic !== 'teplo') k.obnov(zacatek('teplo'));
	if (klic === 'teplo') k.jed(90, teplo);
	else if (klic === 3) k.jed(22, mraz);
	else if (klic === 'mraz' || klic === 5) k.jed(75, mraz);
	else if (klic === 4) { k.jed(12, { mraz: false, krok: 4 }); k.jed(20, { mraz: true, krok: 4, nemrzni: true }); } // už mrzne, jezero ještě ne: neprší a na trávě není rosa
	else k.jed(30, KROKY[klic]);
	return (hotove[klic] = k.kopie());
}
