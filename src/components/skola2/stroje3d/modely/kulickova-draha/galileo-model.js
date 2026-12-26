// Galileův pokus: stavba 3D dílů a kreslení. Kde kuličky jsou a co ukazují stopky, počítá galileo-vypocet.js.
import { Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, ExtrudeGeometry, Shape, MeshStandardMaterial } from 'three';
import * as G from './galileo-vypocet.js';
import { popisGalileo, veta, ROZLOZENY } from './galileo-popis.js';

const TAU = Math.PI * 2, R = G.R, TLOUSTKA = 0.13, SIRKA = 0.56, OD = -0.3, DO = G.DRAHA + 0.42;
const ZLAB = 0.19, HLOUBKA = 0.05, DRAHY = [-0.32, 0.32], STRED = R - HLOUBKA; // žlábek je širší než kulička, ta tedy leží na jeho dně a odvaluje se po celém poloměru
const ZDVIH = 0.42; // o kolik se závora zvedne

/** Místo na prkně (s = metry od startu, h = kolmo nad prknem) → místo ve scéně. Dolní hrana prkna leží na stole. */
function svet(v, s, h, z = 0) {
	const sn = G.sinSklonu(v), cs = Math.sqrt(1 - sn * sn), dx = s - DO, dy = h + TLOUSTKA;
	return [DO + dx * cs + dy * sn, -dx * sn + dy * cs, z];
}

function postav(n, popis, deje) {
	const barva = (id) => popis.dily.find((q) => q.id === id).barva, mat = (id, b = barva(id), drsnost = 0.75, kov = 0) => n.material(id, b, { kov, drsnost });
	const naklonene = []; // skupiny, které se naklánějí s prknem; uvnitř platí x = metry od startu, y = kolmo nad prknem
	const naPrkne = (id) => { const g = n.skupina(id); naklonene.push(g); return g; };
	const kvadr = (id, m, v, x0, x1, y0, y1, z0, z1) => n.pridej(id, new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m, { v });

	const stul = n.efekt(new Mesh(new BoxGeometry(5.7, 0.08, 1.7), new MeshStandardMaterial({ color: '#cfc4ae', roughness: 0.95 }))); stul.name = 'stul'; stul.position.set(2.0, -0.04, 0);

	// ── prkno se dvěma žlábky ──
	const prkno = naPrkne('prkno'), rez = new Shape(), pul = Math.acos((ZLAB - HLOUBKA) / ZLAB);
	rez.moveTo(-SIRKA, -TLOUSTKA); rez.lineTo(-SIRKA, 0);
	for (const z of DRAHY) for (let i = 0; i <= 16; i++) { const u = -pul + (2 * pul * i) / 16; rez.lineTo(z + ZLAB * Math.sin(u), ZLAB - HLOUBKA - ZLAB * Math.cos(u)); }
	rez.lineTo(SIRKA, 0); rez.lineTo(SIRKA, -TLOUSTKA); rez.closePath();
	n.pridej('prkno', new ExtrudeGeometry(rez, { depth: DO - OD, bevelEnabled: false }).rotateY(-TAU / 4).translate(DO, 0, 0), mat('prkno'), { v: prkno }).name = 'prkno';

	// ── metr na přední hraně ──
	const metr = naPrkne('metr'), mMetr = mat('metr'), mCarky = mat('metr', '#2b2a26');
	kvadr('metr', mMetr, metr, -0.12, G.DRAHA + 0.12, -TLOUSTKA, -0.005, SIRKA, SIRKA + 0.03);
	for (let i = 0; i <= 2 * G.DRAHA; i++) { const x = i / 2, w = i % 2 ? 0.012 : 0.025; kvadr('metr', mCarky, metr, x - w, x + w, i % 2 ? -0.07 : -TLOUSTKA, -0.004, SIRKA + 0.001, SIRKA + 0.036); }
	const znacky = [0, 1, 2, 3, 4].map((m) => { const q = [0, 0, 0]; n.popisek(m ? m + '\u00a0m' : 'start', q, '#2b2a26', function () { this.misto.set(...q); return deje.slozeno; }); return [m, q]; });

	// ── zarážka: kulička se jí dotkne, když je její střed přesně 4 m od startu ──
	const zarazka = naPrkne('zarazka'); kvadr('zarazka', mat('zarazka'), zarazka, G.DRAHA + R, G.DRAHA + R + 0.1, 0.001, 0.26, -SIRKA, SIRKA).name = 'zarazka-telo';

	// ── závora: dva sloupky a deska, která se zvedá kolmo od prkna ──
	const zavora = naPrkne('zavora'), mZavora = mat('zavora'), mSloupky = mat('zavora', '#5c6773', 0.5, 0.3), Z0 = R + G.VULE;
	for (const z of [-1, 1]) kvadr('zavora', mSloupky, zavora, Z0, Z0 + 0.06, -TLOUSTKA, 0.72, z * (SIRKA + 0.1) - 0.035, z * (SIRKA + 0.1) + 0.035);
	const deska = n.skupina('zavora', { v: zavora }); deska.name = 'deska'; kvadr('zavora', mZavora, deska, Z0, Z0 + 0.05, 0.01, 0.24, -SIRKA - 0.065, SIRKA + 0.065);

	// ── stojan: nohy sahají od stolu přesně pod prkno ──
	const stojan = n.skupina('stojan'), mStojan = mat('stojan'), nohy = [-0.42, 0.42].map((z) => { const m = n.pridej('stojan', new CylinderGeometry(0.05, 0.05, 1, 20).translate(0, 0.5, 0), mStojan, { v: stojan }); m.position.z = z; return m; });
	const pricka = kvadr('stojan', mStojan, stojan, -0.03, 0.03, -0.03, 0.03, -0.42, 0.42);
	kvadr('stojan', mStojan, stojan, -0.14, 0.14, 0, 0.05, -0.56, 0.56);

	// ── kuličky: kovová má dva tmavé úzké kruhy křížem, dřevěná jeden široký hnědý pás ──
	const koule = Object.fromEntries(['tezka', 'lehka'].map((id) => {
		const g = n.skupina(id, { v: naPrkne(id) }), tezka = id === 'tezka'; g.name = id;
		n.pridej(id, new SphereGeometry(R, 40, 28), mat(id, barva(id), tezka ? 0.3 : 0.7, tezka ? 0.5 : 0), { v: g });
		const m = mat(id, tezka ? '#212529' : '#7a3e00', 0.6);
		if (tezka) for (const u of [0, TAU / 4]) n.pridej(id, new TorusGeometry(R - 0.012, 0.0155, 8, 48).rotateY(TAU / 4).rotateZ(u), m, { v: g });
		else n.pridej(id, new SphereGeometry(R + 0.002, 40, 10, 0, TAU, TAU / 4 - 0.27, 0.54), m, { v: g });
		n.tukaci(id, new SphereGeometry(0.26, 12, 8), { v: g });
		return [id, g];
	}));
	const jmena = ['tezka', 'lehka'].map((id) => { const q = [0, 0, 0]; n.popisek(id === 'tezka' ? 'těžká' : 'lehká', q, '#2b2a26', function () { this.misto.set(...q); return deje.slozeno; }); return [id, q]; });

	const koren = n.platno.closest('[data-m3]'), pole = Object.fromEntries(['stopky', 'tezka', 'lehka', 'stav'].map((k) => [k, koren.querySelector(`[data-kg=${k}]`)]));
	const bunky = [...koren.querySelectorAll('[data-kg-cas]')], vymena = koren.querySelector('[data-kg-vymena]');
	const pis = (e, t) => { if (e.textContent !== t) e.textContent = t; };
	let krok = -1, minule = 0;
	return function obnov(s) {
		const v = s.varianta, K0 = popis.kroky[s.krok]; deje.slozeno = s.rozlozeni === 0;
		if (s.krok !== krok) { krok = s.krok; if (K0) deje.vymena = K0.vymena; }
		// dokud díly nejsou zpátky u sebe, kuličky čekají za závorou
		if (!deje.slozeno) { const f = K0?.faze[0] ?? 0; s.cykly = Math.floor(s.cykly + 1e-3) + f; s.faze = f; }
		const q = (deje.stav = G.stav(v, s.faze)), hybeSe = s.bezi || s.cykly !== minule; minule = s.cykly;

		// ── poloha dílů ──
		const uhel = -Math.asin(G.sinSklonu(v)), nula = svet(v, 0, 0);
		for (const g of naklonene) { g.position.set(...nula); g.rotation.z = uhel; }
		const [nx, ny] = svet(v, 0.1, -TLOUSTKA), vyska = ny - 0.05 * Math.tan(-uhel); stojan.position.x = nx; for (const m of nohy) m.scale.y = vyska; pricka.position.y = vyska * 0.6;
		deska.position.y = ZDVIH * q.zavora;
		const z = { tezka: DRAHY[deje.vymena ? 1 : 0], lehka: DRAHY[deje.vymena ? 0 : 1] };
		for (const [id, g] of Object.entries(koule)) { g.position.set(q.s, STRED + q.vys, z[id]); g.rotation.z = -q.uhel; }

		// ── cedulky: u metru a u horního konce prkna, mimo dráhu kuliček ──
		for (const [m, p] of znacky) p.splice(0, 3, ...svet(v, m, -TLOUSTKA - 0.1, SIRKA + 0.04));
		for (const [id, p] of jmena) p.splice(0, 3, ...(z[id] < 0 ? svet(v, OD - 0.5, 0.45, z[id]) : svet(v, OD - 0.32, 0.02, z[id])));
		if (deje.boxy) for (const [id, m] of Object.entries(deje.mista)) { // jmenovka patří k dílu na startu, ne ke středu celé jízdy
			const [x, y, zz] = m(v, z), b = deje.boxy[id], dole = popis.dily.find((d) => d.id === id).stitek === 'dole';
			deje.stitky[id].splice(0, 3, x - (b.min.x + b.max.x) / 2, y - (dole ? b.min.y : b.max.y), zz - (b.min.z + b.max.z) / 2);
		}

		// ── stopky, dráhy a tabulka ──
		if (q.cast === 'dole' && (s.bezi || s.krok >= 0)) deje.casy[v] = G.CASY[v];
		if (K0?.faze[0] > 0) Object.assign(deje.casy, G.CASY); // závěr shrnuje všechna tři měření z předchozích kroků
		pis(pole.stopky, G.sekundy(q) + '\u00a0s'); for (const id of ['tezka', 'lehka']) pis(pole[id], G.centimetry(q) + '\u00a0cm');
		pis(pole.stav, deje.slozeno ? veta(q.cast, v, hybeSe) : ROZLOZENY);
		for (const b of bunky) { const t = deje.casy[b.dataset.kgCas]; pis(b, t ? t + '\u00a0s' : '?'); }
		if (vymena.getAttribute('aria-pressed') !== String(deje.vymena)) vymena.setAttribute('aria-pressed', deje.vymena);
		return false;
	};
}

/** Místo jmenovky posunuté do strany, aby nekryla díl. */
const vedle = ([x, y, z], dx) => [x + dx, y, z];

export function modelGalileo() {
	const popis = popisGalileo(), stitky = Object.fromEntries(popis.dily.map((d) => [d.id, [0, 0, 0]]));
	const deje = {
		stav: G.stav('mirny', 0), slozeno: true, vymena: false, casy: {}, boxy: null, stitky, s: null,
		mista: { // kde má jmenovka díl držet, podle sklonu a dráhy
			tezka: (v, z) => vedle(svet(v, 0, 2 * R, z.tezka), -1.15), lehka: (v, z) => svet(v, 0, 2 * R, z.lehka), zavora: (v) => svet(v, 0.2, 0.74, -SIRKA), prkno: (v) => svet(v, 3.6, 0.3 + 1.35 * G.sinSklonu(v), -SIRKA),
			metr: (v) => svet(v, 2, -TLOUSTKA - 0.05 - 0.65 * G.sinSklonu(v), SIRKA), zarazka: (v) => vedle(svet(v, G.DRAHA + 0.2, -0.05, 0), 1.25), stojan: (v) => [svet(v, 0.1, -TLOUSTKA)[0], 0, 0.56],
		},
	};
	/** Spustit pouští vždy od závory, zastavení je hned: stopky tak měří skutečný čas. */
	const pripoj = ({ koren, scena, karta }) => {
		const s = (deje.s = scena.stav), { krok, rozloz, chod, varianta } = scena;
		deje.boxy = Object.fromEntries(popis.dily.map((d) => [d.id, scena.boxDilu(d.id, 0)]));
		const naStart = () => { s.cykly = Math.floor(s.cykly + 1e-3); s.faze = 0; }, zastav = () => { chod(false); s.vykon = 0; };
		scena.rozloz = (t) => { if (t > 0) { zastav(); naStart(); } rozloz(t); };
		scena.chod = (b) => {
			const cast = G.stav(s.varianta, ((s.cykly % 1) + 1) % 1).cast;
			if (!b) { zastav(); if (cast === 'navrat') naStart(); return; } // kuličky nezůstanou viset ve vzduchu
			if (s.rozlozeniCil > 0) rozloz(0);
			if (cast !== 'jede') naStart();
			chod(true); s.vykon = 1;
		};
		scena.krok = (i) => { s.cykly = Math.floor(s.cykly + 1e-3) + popis.kroky[i].faze[0]; krok(i); };
		scena.varianta = (id) => { const jina = id !== s.varianta; varianta(id); if (jina && s.krok < 0) { zastav(); naStart(); } };
		koren.addEventListener('click', (e) => { if (!e.target.closest('[data-kg-vymena]')) return; scena.vyber(null); zastav(); naStart(); deje.vymena = !deje.vymena; scena.budik(); karta(); }, true);
	};
	const slozeny = [[-1.1, -0.1, -0.75], [4.7, 2.05, 0.8]], rozlozeny = [[-1.5, -0.35, -0.75], [5.35, 3.8, 1.5]];
	return {
		...popis, dily: popis.dily.map((d) => ({ ...d, stitekPosun: stitky[d.id] })), deje, postav: (n) => postav(n, popis, deje), pripoj, otacekNaCyklus: 1,
		get rychlost() { return 1 / G.cyklus(deje.s?.varianta ?? 'mirny'); },
		zaber: () => { const t = deje.s?.rozlozeni ?? 0; return slozeny.map((r, i) => r.map((x, j) => x + (rozlozeny[i][j] - x) * t)); },
	};
}
