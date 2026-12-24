// Suchý článek a plochá baterie: stavba 3D dílů a jejich děj. Rozměry, cesty proudu a dráhy dílů jsou v rozmery.js.
import { InstancedMesh, Mesh, Group, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, TubeGeometry, BufferGeometry, Float32BufferAttribute, ShapeUtils, CatmullRomCurve3, MeshBasicMaterial, Matrix4, Vector2, Vector3, Color } from 'three';
import { TAU, rotacni } from '../../jadro/tvary.js';
import * as Z from './rozmery.js';
import { popis, BEZPECNOST } from './popis.js';

const ROZTEC = 0.62, RYCHLOST = 0.36; // rozestup elektronů; posun za sekundu na jeden volt (stejná žárovka: větší napětí, větší proud)
const DOBA_PAKY = 0.3, PAKA_UHEL = 0.5;
const BARVY = { zinek: '#9fabb7', pasta: '#f3e7bd', oxid: '#80604e', izolace: '#5fa9dd', tycinka: '#33363b', cepicka: '#d8b24a' };
const SEDA = new Color('#ccd2d8');
let ted = null;
const deje = { tece: false, paka: 0, posun: 0 }; // pro zkoušky a popisky

function postav(n) {
	const materialy = [], puvodni = n.material; n = { ...n, material: (id, b, o) => { const m = puvodni(id, b, o); materialy.push([id, m]); return m; } };
	const lesk = { kov: 0.75, drsnost: 0.35 }, mat = { kov: 0, drsnost: 0.75 };
	const box = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
	// každý díl má vnitřní skupinu: jádro posouvá díl rovnoměrně, skupina to opraví na dráhu bez srážek
	const skupiny = {}, sk = (id) => (skupiny[id] ??= n.skupina(id));

	// ── vrstvy článku: přední půlka v řezu zmizí, každá vrstva má na řezu svou barvu ──
	const celo = (profil) => { // rovná plocha řezu v rovině z = 0, horní i dolní polovina
		const b = profil.map(([x, r]) => new Vector2(x, r)), tr = ShapeUtils.triangulateShape(b, []).flat(), N = b.length, g = new BufferGeometry();
		g.setAttribute('position', new Float32BufferAttribute([...b.flatMap((p) => [p.x, p.y, 0]), ...b.flatMap((p) => [p.x, -p.y, 0])], 3));
		g.setIndex([...tr, ...tr.map((i) => i + N)]); g.computeVertexNormals(); return g;
	};
	const vrstva = (id, co, v) => {
		const m = n.material(id, BARVY[co], co === 'zinek' ? { kov: 0.6, drsnost: 0.42 } : mat);
		n.rotacni(id, Z.CLANEK[co], m, { v, rez: true, cela: false });
		n.pridej(id, celo(Z.CLANEK[co]), n.material(id, BARVY[co], { kov: 0, drsnost: 0.9, oboustranny: true }), { v });
	};
	const tyc = (id, v) => { // uhlíková tyčinka s čepičkou zůstává celá i v řezu
		n.pridej(id, rotacni(Z.CLANEK.tycinka, 0, TAU, 40), n.material(id, BARVY.tycinka, { kov: 0.1, drsnost: 0.6 }), { v });
		n.pridej(id, rotacni(Z.CLANEK.cepicka, 0, TAU, 48), n.material(id, BARVY.cepicka, lesk), { v });
	};
	for (const id of ['zinek', 'pasta', 'oxid', 'izolace']) vrstva(id, id, sk(id));
	tyc('uhlik', sk('uhlik'));

	// ── plochá baterie ──
	for (const x of Z.STREDY) { // tři články nastojato
		const g = n.skupina('clanky'); g.position.x = x; g.rotation.z = TAU / 4; g.scale.setScalar(Z.MERITKO);
		for (const co of ['zinek', 'pasta', 'oxid', 'izolace']) vrstva('clanky', co, g);
		tyc('clanky', g);
	}
	const kovP = n.material('propojky', '#c9d0d6', lesk), V = Z.VRCH, TL = 0.1;
	for (const x of Z.STREDY.slice(0, 2)) { // z čepičky na stěnu zinkové nádoby dalšího článku
		const stena = x + 1.65 - Z.R;
		n.pridej('propojky', box(x - 0.18, stena, V, V + TL, -0.2, 0.2), kovP, { v: sk('propojky') });
		n.pridej('propojky', box(stena - TL, stena, 0.2, V, -0.2, 0.2), kovP, { v: sk('propojky') });
		n.tukaci('propojky', box(x - 0.2, stena + 0.02, 0.2, V + 0.2, -0.2, 0.2), { v: sk('propojky') }); // na telefonu jde klepnout i vedle tenkého plíšku
	}
	const mosaz = n.material('vyvody', '#d8b24a', lesk), { minus, plus } = Z.VYVOD;
	n.pridej('vyvody', box(minus.x - 0.03, minus.x + 0.03, 0.2, minus.nahore, -0.17, 0.17), mosaz, { v: sk('vyvody') });
	n.pridej('vyvody', box(plus.x - 0.18, plus.x + 0.18, V, V + TL, -0.17, 0.17), mosaz, { v: sk('vyvody') });
	n.pridej('vyvody', box(plus.x - 0.03, plus.x + 0.03, V, plus.nahore, -0.17, 0.17), mosaz, { v: sk('vyvody') });
	{
		const { x, z, dole, nahore, tl } = Z.OBAL, m = n.material('obal', '#5b86c4', { kov: 0, drsnost: 0.6 }), v = sk('obal');
		n.pridej('obal', box(-x, x, dole, dole + tl, -z, 0), m, { v }); n.pridej('obal', box(-x, x, dole, dole + tl, 0, z), m, { v, predni: true });
		n.pridej('obal', box(-x, x, dole + tl, nahore, -z, -z + tl), m, { v }); n.pridej('obal', box(-x, x, dole + tl, nahore, z - tl, z), m, { v, predni: true });
		for (const s of [-1, 1]) { const [a, b] = [s * x, s * (x - tl)].sort((p, q) => p - q); n.pridej('obal', box(a, b, dole + tl, nahore, -z + tl, 0), m, { v }); n.pridej('obal', box(a, b, dole + tl, nahore, 0, z - tl), m, { v, predni: true }); }
	}

	// ── obvody: dráty, spínač, žárovka, elektrony, šipky dohodnutého směru ──
	const obvody = Object.fromEntries(Object.entries(Z.OBVOD).map(([varianta, o]) => {
		const id = varianta === 'clanek' ? 'obvod' : 'obvod2', v = sk(id), c = Z.cesta(o.cesta), [s0, s1] = o.spinac, y = o.y;
		const med = n.material(id, '#d9773a', { kov: 0.3, drsnost: 0.45 }), kov = n.material(id, '#d0d6dc', lesk), tma = n.material(id, '#4a5260', mat), modra = n.material(id, '#2f6fbd', { kov: 0.1, drsnost: 0.5 });
		// drát ve dvou kusech, mezi nimi je spínač
		const kus = (b) => n.pridej(id, new TubeGeometry(new CatmullRomCurve3(b.map(([x, q]) => new Vector3(x, q, 0)), false, 'centripetal'), b.length * 6, 0.065, 10), med, { v });
		const i = c.body.findIndex(([x, q]) => q === y && x > s0); // první bod za spínačem
		kus([...c.body.slice(0, i), [s0, y]]); kus([[s1, y], ...c.body.slice(i)]);
		for (const [x, q] of [o.cesta[0], o.cesta[o.cesta.length - 1]]) n.pridej(id, new SphereGeometry(0.13, 20, 14).translate(x + Math.sign(x) * 0.08, q, 0), kov, { v });
		// spínač: destička, dva sloupky, páka
		n.pridej(id, box(s0 - 0.2, s1 + 0.2, y - 0.36, y - 0.24, -0.26, 0.26), modra, { v });
		for (const x of [s0, s1]) n.pridej(id, box(x - 0.07, x + 0.07, y - 0.24, y + 0.04, -0.12, 0.12), kov, { v });
		const paka = n.skupina(id, { v }); paka.name = 'paka-' + varianta; paka.position.set(s1, y + 0.075, 0); paka.rotation.y = Math.PI; // otáčí se kolem pravého sloupku, zvedá se nad levým
		n.pridej(id, box(-0.06, s1 - s0 + 0.08, -0.035, 0.035, -0.09, 0.09), kov, { v: paka }); n.pridej(id, box(s1 - s0 + 0.08, s1 - s0 + 0.42, -0.06, 0.06, -0.11, 0.11), modra, { v: paka });
		// žárovka v objímce
		const X = o.zarovka, YB = y + 0.82;
		n.pridej(id, box(X - 0.45, X + 0.45, y - 0.18, y + 0.14, -0.42, 0.42), tma, { v });
		n.pridej(id, new CylinderGeometry(0.21, 0.21, 0.34, 28).translate(X, y + 0.3, 0), kov, { v });
		for (const q of [0.2, 0.3, 0.4]) n.pridej(id, new TorusGeometry(0.215, 0.022, 8, 32).rotateX(TAU / 4).translate(X, y + q, 0), kov, { v });
		n.pridej(id, new SphereGeometry(0.42, 36, 24).translate(X, YB, 0), n.material(id, '#e4ebf0', { kov: 0.1, drsnost: 0.15 }), { v });
		const zare = [[0.44, 0.95], [0.62, 0.3], [0.85, 0.15]].map(([r, sila]) => { const q = n.efekt(new Mesh(new SphereGeometry(r, 32, 20), new MeshBasicMaterial({ color: '#ffd43b', transparent: true, depthWrite: false }))); q.position.set(X, YB, 0); q.name = 'zare-' + varianta; return { q, sila }; });
		// elektrony: kuličky na drátu
		const pocet = Math.round(c.delka / ROZTEC), mE = n.material(id, '#1c6fe0', { kov: 0, drsnost: 0.35 }), elektrony = new InstancedMesh(new SphereGeometry(0.125, 18, 12), mE, pocet);
		elektrony.name = 'elektrony-' + varianta; elektrony.frustumCulled = false; n.pridej(id, elektrony, null, { v }); elektrony.raycast = () => {};
		// šipky dohodnutého směru proudu, vedle drátu
		const sipky = n.efekt(new Group()), mS = new MeshBasicMaterial({ color: '#e8590c' }); sipky.name = 'sipky-' + varianta;
		for (const [x, q, sx, sy] of o.sipky) { const g = new Group(); g.add(new Mesh(new CylinderGeometry(0.055, 0.055, 0.5, 12).translate(0, -0.17, 0), mS), new Mesh(new ConeGeometry(0.15, 0.34, 18).translate(0, 0.25, 0), mS)); g.position.set(x, q, 0); g.rotation.z = Math.atan2(-sx, sy); sipky.add(g); }
		return [varianta, { id, c, pocet, paka, zare, elektrony, mE, sipky, spinac: o.spinac, y }];
	}));

	// ── popisky ──
	const slozeno = (s) => s.rozlozeni < 0.02, v = (co) => (s) => slozeno(s) && s.varianta === co, tece = (co) => (s) => v(co)(s) && deje.tece, smer = (co) => (s) => tece(co)(s) && s.proud;
	const CERV = '#c92a2a', MODRA = '#1558b0', ORANZ = '#b93c08', INK = '#2b2a26';
	n.popisek('− záporný pól', [-1.9, -0.55, 0], MODRA, v('clanek')); n.popisek('+ kladný pól', [2.1, -0.5, 0], CERV, v('clanek')); n.popisek('1,5 V', [0.1, -1.05, 0], INK, v('clanek'));
	n.popisek('elektrony', [-2.5, 2.7, 0], MODRA, tece('clanek')); n.popisek('dohodnutý směr proudu', [-0.05, 1.55, 0], ORANZ, smer('clanek'));
	for (const x of Z.STREDY) n.popisek('1,5 V', [x, -1.15, 0.6], INK, v('baterie'));
	n.popisek('− záporný pól', [-3.0, 1.75, 0], MODRA, v('baterie')); n.popisek('+ kladný pól', [3.0, 1.35, 0], CERV, v('baterie')); n.popisek('celkem 4,5 V', [-0.05, 2.0, 0], INK, v('baterie'));
	n.popisek('elektrony', [-2.9, 3.85, 0], MODRA, tece('baterie')); n.popisek('dohodnutý směr proudu', [-0.05, 2.68, 0], ORANZ, smer('baterie'));

	// ── děj ──
	const m4 = new Matrix4();
	let varianta = null, jas = 0;
	return function obnov(s) {
		ted = s;
		if (s.krok >= 0) s.bezi = !!model.kroky[s.krok].zapnuto; // o spínači rozhoduje krok
		if (s.rozlozeniCil > 0) s.bezi = false;                  // rozložený článek je odpojený
		if (!s.bezi) s.vykon = 0;
		if (s.varianta !== varianta) { varianta = s.varianta; deje.paka = 0; jas = 0; }

		// páka spínače: proud jde teprve po dosednutí a přestane hned, jak se páka zvedne
		const cil = s.bezi && slozeno(s) ? 1 : 0;
		deje.paka = s.omezeny || s.rozlozeni > 0.02 ? cil : cil ? Math.min(1, deje.paka + s.dt / DOBA_PAKY) : Math.max(0, deje.paka - s.dt / DOBA_PAKY);
		deje.tece = cil === 1 && deje.paka === 1;
		const U = Z.NAPETI[s.varianta], jasCil = deje.tece ? U / Z.NAPETI.baterie : 0;
		if (deje.tece && !s.omezeny) deje.posun += s.dt * RYCHLOST * U;
		jas = !deje.tece || s.omezeny ? jasCil : jas + (jasCil - jas) * (1 - Math.exp(-s.dt / 0.12));

		// jádro nevybrané díly silně zešedí; tady stačí méně, ať jsou vrstvy pořád poznat
		if (s.vybrane.length) for (const [id, m] of materialy) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.35);
		for (const [id, g] of Object.entries(skupiny)) { const p = Z.DRAHY[id](s.rozlozeni), k = Z.DRAHY[id](1); g.position.set(...p.map((x, i) => x - k[i] * s.rozlozeni)); }
		for (const [co, o] of Object.entries(obvody)) {
			const tady = co === s.varianta;
			o.paka.rotation.z = (1 - deje.paka) * PAKA_UHEL;
			for (const { q, sila } of o.zare) { q.visible = tady && jas > 0.01; q.material.opacity = sila * (0.25 + 0.75 * jas); }
			o.sipky.visible = tady && deje.tece && s.proud;
			o.mE.emissiveIntensity = 0; o.mE.color.copy(o.mE.userData.barva); // elektrony zůstávají modré i u vybraného dílu
			for (let i = 0; i < o.pocet; i++) {
				const d = ((((i + 0.5) * o.c.delka) / o.pocet + deje.posun) % o.c.delka), { bod } = o.c.misto(d), kraj = Math.min(1, d / 0.2, (o.c.delka - d) / 0.2);
				const naPace = bod[1] === o.y && bod[0] > o.spinac[0] && bod[0] < o.spinac[1]; // na zvednuté páce kuličky nejsou
				o.elektrony.setMatrixAt(i, m4.makeScale(...Array(3).fill(naPace && deje.paka < 1 ? 0 : kraj)).setPosition(bod[0], bod[1] + (naPace ? 0.075 : 0), 0));
			}
			o.elektrony.instanceMatrix.needsUpdate = true;
		}
		return deje.paka !== cil || (deje.tece && Math.abs(jas - jasCil) > 0.005);
	};
}

/** Vlastní ovládání: ruční zásah uprostřed kroku krok i výběr zruší, takže po něm nic starého nesvítí. */
function pripoj({ koren, scena }) {
	const s = scena.stav, pruh = document.createElement('p');
	pruh.className = 'sc-pozor'; pruh.textContent = BEZPECNOST; koren.querySelector('.m3-scena').append(pruh);
	const zrus = () => { if (s.krok >= 0) scena.vyber(null); };
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.varianta && b.dataset.varianta !== s.varianta) { scena.vyber(null); scena.chod(false); s.vykon = 0; scena.vychozi(); }
		if (['chod', 'sloz', 'rozloz'].includes(b.dataset.akce)) zrus();
		if (b.dataset.akce === 'chod' && !s.bezi && s.rozlozeniCil > 0) scena.rozloz(0); // rozložený článek se před zapnutím složí
	}, true);
	koren.querySelector('.m3-posuv input').addEventListener('input', zrus, true);
}

export const model = {
	...popis, postav, pripoj, deje, rychlost: 0.2,
	zaber: () => Z.obalka(ted?.varianta ?? popis.vychoziVarianta, ted?.rozlozeni ?? 0),
};
