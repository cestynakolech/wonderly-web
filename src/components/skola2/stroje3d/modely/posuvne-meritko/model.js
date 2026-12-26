// Posuvné měřítko: stavba 3D dílů, posouvání čelistí a ovládání. Rozměry a čtení počítá vypocet.js.
import { Color, Mesh, Group, BoxGeometry, CylinderGeometry, SphereGeometry, PlaneGeometry, ExtrudeGeometry, RingGeometry, Shape, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, DoubleSide } from 'three';
import * as V from './vypocet.js';
import { popis, BARVY, veta } from './popis.js';

const INK = '#2b2a26', SEDA = new Color('#ccd2d8'), PUL = Math.PI / 2, OSA_Y = -1.3; // výška osy trubky
const pamet = {}; // stav přežije uspání modelu mimo obrazovku
const kvadr = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
/** Deska s obrysem z bodů [x, y] mezi hloubkami z0 a z1. */
const deska = (body, z0, z1) => { const s = new Shape(); body.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return new ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0); };
/** Lišta s průřezem z bodů [z, y] mezi x0 a x1. */
const lista = (body, x0, x1) => deska(body.map(([z, y]) => [-z, y]), 0, x1 - x0).rotateY(PUL).translate(x0, 0, 0);
const pojmenuj = (nazev, o) => { o.name = nazev; return o; };

function stavba(n) {
	const vse = [], mat = (id, b, o) => { const m = n.material(id, b, { kov: 0.15, drsnost: 0.5, oboustranny: true, ...o }); vse.push([id, m]); return m; };
	const jezdi = {}; for (const id of ['posuvna', 'ryska', 'velke', 'male', 'hloubkomer']) jezdi[id] = pojmenuj('jezdi-' + id, n.skupina(id));

	// pevná část s potištěnou stupnicí
	const X0 = -0.9, H = 1.6, PX = 260, ocel = mat('stupnice', '#dde3e8', { kov: 0.3 }), potisk = mat('stupnice', '#ffffff', { kov: 0, drsnost: 0.9 });
	n.pridej('stupnice', kvadr(X0, V.DELKA, 0, H, -0.15, 0.15), ocel);
	const e = document.createElement('canvas'), c = e.getContext('2d'), naX = (x) => (x - X0) * PX, naY = (y) => (H - y) * PX; e.width = Math.round((V.DELKA - X0) * PX); e.height = H * PX;
	c.fillStyle = BARVY.stupnice; c.fillRect(0, 0, e.width, e.height); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle';
	for (let t = V.STUPNICE.od; t <= V.STUPNICE.do; t++) {
		const d = t % 10 ? (t % 5 ? 0.27 : 0.38) : 0.5, w = (t % 10 ? (t % 5 ? 0.022 : 0.028) : 0.04) * PX, x = naX(V.xDilku(t));
		c.fillRect(x - w / 2, naY(0.35 + d), w, d * PX);
		if (t % 10 === 0) { c.font = `bold ${0.46 * PX}px Arial, sans-serif`; c.fillText(String(t), x, naY(1.12)); }
	}
	c.font = `bold ${0.34 * PX}px Arial, sans-serif`; c.fillText('mm', naX(0.4), naY(1.12));
	const map = new CanvasTexture(e); map.colorSpace = SRGBColorSpace; map.anisotropy = 8; potisk.map = map;
	pojmenuj('stupnice', n.pridej('stupnice', new PlaneGeometry(V.DELKA - X0, H).translate((V.DELKA + X0) / 2, H / 2, 0.152), potisk));

	// posuvná část: rámeček, dolní hrana je seříznutá až ke stupnici, aby se čtení neměnilo při pohledu ze strany
	const modra = mat('posuvna', BARVY.posuvna), J = jezdi.posuvna, ZKOS = [[0.158, 0], [0.3, 0], [0.165, 0.35], [0.158, 0.35]], RX = [0.5, 1.5], LEVO = 0.004, PRAVO = 2.65; // měřicí hrana čelisti o chlup přesahuje rámeček; sloupek stojí tak daleko, aby nezakryl číslo vedle rysky
	for (const g of [kvadr(LEVO, PRAVO, -0.45, -0.004, -0.28, 0.3), kvadr(LEVO, PRAVO, 0, H, -0.28, -0.155), kvadr(0.5, PRAVO, H + 0.004, 1.85, -0.28, 0.27), kvadr(PRAVO - 0.3, PRAVO, 0.35, H, 0.158, 0.27), lista(ZKOS, LEVO, RX[0]), lista(ZKOS, RX[1], PRAVO)]) n.pridej('posuvna', g, modra, { v: J });
	for (let i = 0; i < 5; i++) n.pridej('posuvna', kvadr(1.2 + i * 0.17, 1.27 + i * 0.17, -0.5, -0.45, -0.24, 0.26), modra, { v: J }); // vroubky pro palec
	// ryska: světlá destička s červenou čarou a šipkou, hrot se dotýká dílků
	const svetla = mat('ryska', '#fff5f5', { kov: 0, drsnost: 0.9 }), cervena = mat('ryska', BARVY.ryska, { kov: 0, drsnost: 0.8 }), sklon = Math.atan2(0.135, 0.35);
	n.pridej('ryska', lista(ZKOS, RX[0] + 0.004, RX[1] - 0.004), svetla, { v: jezdi.ryska });
	const sipka = deska([[-0.13, 0], [-0.02, 0.18], [-0.02, 0.307], [0.02, 0.307], [0.02, 0.18], [0.13, 0]], 0, 0.006).rotateX(-sklon).translate(V.NULA, 0.063, 0.278);
	pojmenuj('ryska', n.pridej('ryska', sipka, cervena, { v: jezdi.ryska }));

	// čelisti: měřicí hrana je přesně v x = 0, u pohyblivých v místě posuvu
	const velka = mat('velke', BARVY.velke), mala = mat('male', BARVY.male), zrcadlo = (b) => b.map(([x, y]) => [-x, y]);
	const VELKA = [[0, -0.01], [0, -2.4], [0.25, -2.4], [0.9, -1.5], [0.9, -0.01]], MALA = [[0, 1.95], [0, 3.1], [-0.12, 3.1], [-0.4, 2.3], [-0.4, 1.61], [0.9, 1.61], [0.9, 1.95]];
	pojmenuj('velka-pevna', n.pridej('velke', deska(zrcadlo(VELKA), -0.15, 0.15), velka)); pojmenuj('velka-posuvna', n.pridej('velke', deska(VELKA, -0.15, 0.15), velka, { v: jezdi.velke }));
	pojmenuj('mala-pevna', n.pridej('male', deska(zrcadlo(MALA), -0.15, -0.01), mala)); pojmenuj('mala-posuvna', n.pridej('male', deska(MALA, 0.01, 0.15), mala, { v: jezdi.male }));
	pojmenuj('tycka', n.pridej('hloubkomer', kvadr(2.65, V.DELKA, 0.14, 0.36, -0.28, -0.16), mat('hloubkomer', BARVY.hloubkomer), { v: jezdi.hloubkomer }));

	// měřená tělesa: nejsou částí měřítka, proto se jen ukazují
	const latka = (b, o) => new MeshStandardMaterial({ color: b, roughness: 0.55, metalness: 0.1, side: DoubleSide, ...o });
	const med = latka('#d9773b', { metalness: 0.35, roughness: 0.4 }), R = V.posun(V.TRUBKA.prumer) / 2, r = R - V.posun(V.TRUBKA.stena), trubka = pojmenuj('trubka', n.efekt(new Group()));
	const valec = (q, z0, z1) => new CylinderGeometry(q, q, z1 - z0, 96, 1, true).rotateX(PUL).translate(0, 0, (z0 + z1) / 2);
	pojmenuj('plast', trubka.add(new Mesh(valec(R, -2.2, 0.16), med)).children.at(-1)); trubka.add(new Mesh(valec(r, -2.2, 0.16), latka('#8f4a22')), new Mesh(new RingGeometry(r, R, 96).translate(0, 0, 0.16), med), new Mesh(new RingGeometry(r, R, 96).translate(0, 0, -2.2), med));
	trubka.position.set(R, OSA_Y, 0);
	const S = V.posun(V.HRANOL.sirka), D = V.posun(V.HRANOL.hloubka), T = V.posun(V.HRANOL.stena), drevo = latka('#b98247', { roughness: 0.8, metalness: 0 }), rez = latka('#ecc994', { roughness: 0.9, metalness: 0 }), hranol = pojmenuj('hranol', n.efekt(new Group())), ZR = 0.17;
	for (const [jm, a] of [['stena-leva', [-T, 0, 0, D + T]], ['stena-prava', [S, S + T, 0, D + T]], ['dno', [0, S, D, D + T]]]) hranol.add(pojmenuj(jm, new Mesh(kvadr(...a, -0.95, ZR), [drevo, drevo, drevo, drevo, rez, drevo])));
	hranol.add(new Mesh(kvadr(-T, S + T, 0, D + T, -1.4, -0.95), drevo));
	// místa dotyku
	const tecka = new MeshBasicMaterial({ color: '#ff7a00' }), okraj = new MeshBasicMaterial({ color: INK }), tecky = [0, 1].map((i) => { const g = pojmenuj('dotyk-' + i, n.efekt(new Group())); g.add(new Mesh(new SphereGeometry(0.085, 20, 14), tecka), new Mesh(new SphereGeometry(0.115, 20, 14).translate(0, 0, -0.06), okraj)); return g; });

	return (co, r, s, klid) => {
		const x = V.posun(r), m = V.MERENI[co], slozeny = s.rozlozeni < 0.03, vejde = r >= m.od && r <= m.do; // těleso se objeví, až když mu čelisti udělají místo
		for (const g of Object.values(jezdi)) g.position.x = x;
		trubka.visible = slozeny && vejde && co === 'trubka'; hranol.visible = slozeny && vejde && (co === 'sirka' || co === 'hloubka');
		if (co === 'sirka') { hranol.rotation.z = 0; hranol.position.set(0, 2.05, 0); } else { hranol.rotation.z = -PUL; hranol.position.set(V.DELKA, 0.64, 0); }
		const mista = { nic: null, trubka: [[0, OSA_Y, 0.2], [x, OSA_Y, 0.2]], sirka: [[0, 2.8, 0.2], [x, 2.8, 0.2]], hloubka: [[V.DELKA, 0.95, 0.2], [V.DELKA + x - 0.1, 0.25, -0.04]] }[co], ukaz = slozeny && klid && mista && r === m.dotyk;
		tecky.forEach((g, i) => { g.visible = !!ukaz; if (ukaz) g.position.set(...mista[i]); });
		// jádro nevybrané díly v kroku silně zešedí; tady méně a stupnice s ryskou vůbec, ať jdou pořád číst
		if (s.vybrane.length) for (const [id, q] of vse) if (!s.vybrane.includes(id)) q.color.copy(q.userData.barva).lerp(SEDA, id === 'stupnice' || id === 'ryska' ? 0 : 0.35); else if (id === 'stupnice' || id === 'ryska') q.emissiveIntensity = id === 'ryska' ? 0 : 0.06;
	};
}

const ZABER = { nic: [[-0.9, -2.4, -0.3], [8.8, 3.1, 0.3]], trubka: [[-0.9, -2.4, -0.3], [8.8, 3.1, 0.3]], sirka: [[-0.9, -2.4, -0.3], [8.2, 4.35, 0.3]], hloubka: [[-0.9, -3.6, -0.3], [8.1, 3.1, 0.3]] };
const ROZLOZENY = [[0, -5.4, -0.3], [7.9, 4.6, 0.3]], BLIZKO = [[1.8, -0.55, 0], [5, 1.95, 0.3]];
let ted = { t: 0, co: 'trubka', blizko: false }, chod, boxy = null;

function postav(n) {
	const ukaz = stavba(n), koren = n.platno.closest('[data-m3]'), $ = (j) => koren.querySelector(`[data-pm=${j}]`), posuv = $('posuvnik'), udaj = $('udaj'), radek = $('stav');
	const m = (pamet.stav ??= { co: 'trubka', r: V.MERENI.trubka.start, cil: V.MERENI.trubka.start, smer: -1 });
	if (pamet.bezel) { m.r = m.cil = V.MERENI[m.co].start; m.smer = 0; } // po uspání mimo obrazovku začne běžící měření znovu od začátku
	const r0 = m.r; boxy = null;
	let faze = null, cekej = 0, novy = false, drzi = false, jel = false, hral = false, napsano = null, hodnota = null, tah = false;
	posuv.addEventListener('input', () => { tah = true; m.cil = V.vMezich(m.co, Number(posuv.value)); if (m.cil !== Number(posuv.value)) posuv.value = m.cil; faze = null; n.zrusKrok(); n.zmena(); }); // dál, než pustí těleso, čelist nejde
	for (const [d, b] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) posuv.addEventListener(d, () => { drzi = b; hodnota = null; });
	chod = { novyKrok() { novy = true; }, dohrano: () => faze === 'hotovo' };
	return (s) => {
		const dt = s.dt || 0, k = popis.kroky[s.krok], predtim = m.r;
		if (dt && s.varianta !== m.co) { m.co = s.varianta; m.cil = V.MERENI[m.co].start; m.smer = 0; jel = hral = false; }
		const M = V.MERENI[m.co];
		if (tah) { tah = false; s.bezi = false; jel = hral = false; }
		if (!k) faze = null; else if (novy) { faze = 'zacatek'; cekej = 0.4; }
		novy = false;
		let stoji = false;
		if (k && s.omezeny && faze !== 'hotovo') { m.r = m.cil = k.do; faze = 'hotovo'; s.bezi = false; }
		if (k && s.bezi && faze === 'zacatek') { m.cil = k.od; m.r = V.dojed(m.r, k.od, dt, V.RYCHLOST.zacatek); if (m.r === k.od && (cekej -= dt) <= 0) faze = 'hraje'; }
		else if (k && s.bezi && faze === 'hraje') { m.cil = k.do; m.r = V.dojed(m.r, k.do, dt, V.RYCHLOST.krok); if (m.r === k.do) { faze = 'hotovo'; s.bezi = false; } }
		else if (s.bezi) { // chod: měřidlo se k tělesu přibližuje, chvíli drží a zase se vrací
			if (!jel || !m.smer) { m.smer = m.r === M.dotyk ? -1 : 1; cekej = 0; } // 1 = k dotyku
			const kam = m.smer > 0 ? M.dotyk : M.start; m.cil = kam;
			if (m.r === kam) { stoji = true; if ((cekej -= dt) <= 0) { m.smer = -m.smer; stoji = false; } }
			if (!stoji) { const c = m.smer > 0 ? M.dotyk : M.start; m.cil = c; m.r = V.dojed(m.r, c, dt, V.RYCHLOST.chod); if (m.r === c) { cekej = m.smer > 0 ? V.VYDRZ.dotyk : V.VYDRZ.start; stoji = true; } }
		} else {
			if (jel || hral) m.cil = V.vMezich(m.co, Math.round(m.r)); // po Zastavit, i uprostřed kroku, dojede na nejbližší dílek
			m.r = s.omezeny ? m.cil : V.dojed(m.r, m.cil, dt, V.RYCHLOST.tah);
		}
		pamet.bezel = s.bezi && !k;
		jel = s.bezi && !k; hral = s.bezi && !!k;
		const klid = m.r === m.cil && (!s.bezi || stoji);
		ukaz(m.co, m.r, s, klid);
		if (boxy) for (const [b, z, cela] of boxy) { b.copy(z); const o = V.posun(m.r - r0); b.max.x += o; if (cela) b.min.x += o; } // jmenovky dílů jdou za posuvnou částí
		ted = { t: s.rozlozeni, co: m.co, blizko: !!k?.blizko };
		const v = klid || m.r === m.cil && !k ? veta(m.co, m.r, 0, !!k?.blizko) : m.r === m.cil ? 'Připravujeme měření.' : veta(m.co, m.r, Math.sign(m.cil - m.r));
		if (v !== napsano) radek.textContent = napsano = v;
		const cislo = Math.round(m.r); if (udaj.textContent !== V.mm(cislo)) { udaj.textContent = V.mm(cislo); posuv.setAttribute('aria-valuetext', V.mm(cislo)); }
		if (!drzi && cislo !== hodnota) posuv.value = hodnota = cislo;
		return m.r !== m.cil || m.r !== predtim;
	};
}

export const model = {
	...popis, rychlost: 0.5, postav,
	pohled: { get slozeny() { return ted.blizko ? [0, 0] : popis.pohled.slozeny; }, rozlozeny: popis.pohled.rozlozeny }, // stupnici čteme kolmo
	zaber() { const a = ted.blizko && ted.t < 0.02 ? BLIZKO : ZABER[ted.co]; return a.map((q, i) => q.map((x, j) => x + (ROZLOZENY[i][j] - x) * ted.t)); },
	pripoj({ scena, karta }) {
		scena.ovl.cursor.set(3.5, 0, 0); // střed, od kterého smí pohled uhnout; bez toho by se při čtení nedostal nad rysku
		boxy = scena.jednotky.filter((j) => j.dil !== 'stupnice').map((j) => [j.box, j.box.clone(), j.dil !== 'velke' && j.dil !== 'male']);
		const { krok, chod: spustit, vyber, varianta, stav } = scena, dostoj = () => { if (stav.krok >= 0 && stav.bezi) stav.bezi = false; }; // opuštěný krok se nemění v chod
		scena.krok = (i) => { chod.novyKrok(); krok(i); }; // i opakované klepnutí na tentýž krok ho přehraje znovu
		scena.vyber = (id) => { dostoj(); vyber(id); };
		scena.varianta = (id) => { if (id !== stav.varianta) dostoj(); varianta(id); };
		scena.chod = (b) => { if (b && stav.krok >= 0 && chod.dohrano()) { vyber(null); karta(); } spustit(b); }; // dohraný krok už nemá co hrát, dál jde volný chod
	},
};
