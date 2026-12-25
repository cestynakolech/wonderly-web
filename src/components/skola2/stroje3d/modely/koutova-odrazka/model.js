// Odrazka z koutů: stavba 3D dílů a jejich děj. Dráhu paprsku počítá fyzika.js ze zákona odrazu, tady se jen kreslí.
import { Mesh, BoxGeometry, CylinderGeometry, ConeGeometry, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, DoubleSide, Vector3, Color } from 'three';
import * as F from './fyzika.js';
import { popis } from './popis.js';

const RYCHLOST_SVETLA = 16, RYCHLOST_SIPEK = 1.5, OTACENI = 32, ROZTEC_SIPEK = 1.5; // délky za sekundu, stupně za sekundu
const TLOUSTKA = 0.09, BARVY = ['#7fe3c4', '#8cc8f5', '#bba8f2'], SEDA = new Color('#ccd2d8'), Y = new Vector3(0, 1, 0);
const deje = { nat: 0, cil: 0, delka: 0, useku: 9, posun: 0, tece: false, drahy: [] }; // pro zkoušky a popisky
let ted = null, naPosuvnik = () => {};

function postav(n) {
	const materialy = [], mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; };
	const v3 = (a) => new Vector3(...a);

	// ── světlomet: kryt, obroučka, sklo; svítí směrem +x ──
	const R = F.SVETLOMET_R, sklo = mat('svetlomet', '#fff3bf', { kov: 0, drsnost: 0.3 });
	n.rotacni('svetlomet', [[F.SKLO - 0.75, 0], [F.SKLO - 0.75, R * 0.45], [F.SKLO - 0.5, R * 0.8], [F.SKLO - 0.12, R], [F.SKLO - 0.12, 0]], mat('svetlomet', '#55606d', { kov: 0.4, drsnost: 0.45 }));
	n.rotacni('svetlomet', [[F.SKLO - 0.16, R - 0.03], [F.SKLO - 0.16, R + 0.1], [F.SKLO, R + 0.1], [F.SKLO, R - 0.03]], mat('svetlomet', '#d5dbe1', { kov: 0.8, drsnost: 0.3 }));
	n.rotacni('svetlomet', [[F.SKLO - 0.12, 0], [F.SKLO - 0.12, R - 0.03], [F.SKLO - 0.02, R - 0.03], [F.SKLO - 0.02, 0]], sklo);

	// ── natáčecí tělesa: kout, zrcadlo, odrazka; všechna se točí kolem svislé osy ──
	const natacene = [], toc = (id) => { const g = n.skupina(id); natacene.push(g); return g; };
	/** Deska s lesklou lící přesně v rovině odrazu, tloušťka je celá za ní. */
	const deska = (id, p, barva, v) => {
		const [roh, u, w, m] = [p.roh, p.u, p.v, p.n].map(v3), licem = new Vector3().crossVectors(u, w).dot(m) > 0;
		const kus = (tl, za, mt) => { const g = new BoxGeometry(p.a, p.a, tl).translate(p.a / 2, p.a / 2, -za - tl / 2), q = new Mesh(g, mt); q.matrix.makeBasis(licem ? u : w, licem ? w : u, m).setPosition(roh); q.matrix.decompose(q.position, q.quaternion, q.scale); n.pridej(id, q, null, { v }); };
		kus(0.03, 0, mat(id, barva, { kov: 0.15, drsnost: 0.35 })); kus(TLOUSTKA, 0.03, mat(id, '#77828e', { kov: 0.3, drsnost: 0.6 }));
	};
	F.PORADI.forEach((id, i) => { const d = 'ploska' + (i + 1); deska(d, F.PLOCHY.kout[id], BARVY[id], toc(d)); });
	deska('zrcadlo', F.PLOCHY.zrcadlo[0], BARVY[1], toc('zrcadlo'));
	{
		const v = toc('odrazka');
		for (const id of [0, 1, 2]) { // všechny plošky jednoho směru v jednom tvaru
			const pos = [], nor = [], idx = [];
			for (const p of F.PLOCHY.odrazka.filter((x) => x.id === id)) { const z = pos.length / 3; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(...F.plus(p.roh, F.plus(F.krat(p.u, a * p.a), F.krat(p.v, b * p.a)))); nor.push(...p.n); } idx.push(z, z + 1, z + 2, z, z + 2, z + 3); }
			n.pridej('odrazka', { pos, nor, idx }, mat('odrazka', BARVY[id], { kov: 0.15, drsnost: 0.35, oboustranny: true }), { v });
		}
		n.rotacni('odrazka', [[0.02, 0], [0.02, 2.42], [-0.12, 2.42], [-0.12, 2.55], [0.22, 2.55], [0.22, 0]], mat('odrazka', '#8f6f72', { kov: 0.1, drsnost: 0.6 }), { v });
	}

	// ── paprsky: válečky mezi body dráhy, šipky po směru letu ──
	const mP = mat('paprsek', '#e8590c', { kov: 0, drsnost: 0.6 }), valec = new CylinderGeometry(1, 1, 1, 14), kuzel = new ConeGeometry(0.15, 0.62, 18), skupinaP = n.skupina('paprsek');
	const nastav = (o, a, b, r) => { const s = v3(F.minus(b, a)), l = s.length(); o.visible = l > 1e-4; if (!o.visible) return; o.position.copy(v3(a)).addScaledVector(s, 0.5); o.quaternion.setFromUnitVectors(Y, s.divideScalar(l)); o.scale.set(r, l, r); };
	// průhledný obal: tenká čára před ploškou jde trefit i prstem
	const mObal = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), OBAL = 0.1;
	const paprsky = [0, 1, 2].map(() => {
		const g = n.skupina('paprsek', { v: skupinaP }), tyc = () => n.pridej('paprsek', new Mesh(valec, mP), null, { v: g });
		const useky = [0, 1, 2, 3].map(tyc), obaly = useky.map(() => n.pridej('paprsek', new Mesh(valec, mObal), null, { v: g })), sipky = Array.from({ length: 14 }, () => n.pridej('paprsek', new Mesh(kuzel, mP), null, { v: g }));
		// kolem paprsku ve volném prostoru jde klepnout i prstem
		const okoli = [0, 1].map(() => { const o = n.skupina('paprsek', { v: g }); n.tukaci('paprsek', new CylinderGeometry(1, 1, 1, 10), { v: o }); return o; });
		return { g, useky, obaly, sipky, okoli };
	});

	// ── kolmice dopadu a výseče úhlů ──
	const mK = mat('kolmice', '#1c4fa0', { kov: 0, drsnost: 0.6 }), skupinaK = n.skupina('kolmice');
	const mU = ['#2f6fe0', '#2b9a48'].map((color) => new MeshBasicMaterial({ color, transparent: true, opacity: 0.5, side: DoubleSide, depthWrite: false }));
	const DILKU = 14, kolmice = [0, 1, 2].map(() => ({
		tyc: n.pridej('kolmice', new Mesh(valec, mK), null, { v: skupinaK }), obal: n.pridej('kolmice', new Mesh(valec, mObal), null, { v: skupinaK }),
		vysece: mU.map((m) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(new Array((DILKU + 2) * 3).fill(0), 3)); g.setIndex(Array.from({ length: DILKU }, (_, i) => [0, i + 1, i + 2]).flat()); const q = new Mesh(g, m); q.frustumCulled = false; return n.pridej('kolmice', q, null, { v: skupinaK }); }),
	}));
	const znacka = [0, 1].map(() => n.pridej('kolmice', new Mesh(valec, mK), null, { v: skupinaK })); // značka pravého úhlu u zrcadla
	const vysec = (q, stred, a, b, r) => { // plocha mezi směry a a b, oba mají délku 1
		const p = q.geometry.attributes.position, u = Math.acos(Math.min(1, F.skal(a, b))); q.visible = u > 0.01; if (!q.visible) return;
		p.setXYZ(0, ...stred);
		for (let i = 0; i <= DILKU; i++) { const t = i / DILKU; p.setXYZ(i + 1, ...F.plus(stred, F.krat(F.plus(F.krat(a, Math.sin((1 - t) * u) / Math.sin(u)), F.krat(b, Math.sin(t * u) / Math.sin(u))), r))); }
		p.needsUpdate = true; q.geometry.computeBoundingSphere();
	};

	// ── popisky ──
	const ORANZ = '#b93c08', cely = () => deje.tece && deje.drahy.length > 0 && deje.delka >= deje.drahy[0].konce.at(-1) - 0.01;
	n.popisek('dopadající paprsek', [-4.6, 1.75, 0], ORANZ, (s) => s.varianta === 'kout' && deje.tece && deje.delka > 3);
	n.popisek('odražený paprsek', [-3.6, -1.15, 0], ORANZ, (s) => s.varianta === 'kout' && cely());
	n.popisek('dopadající paprsek', [-4.2, 0.62, 0], ORANZ, (s) => s.varianta === 'zrcadlo' && deje.tece && deje.delka > 3);
	for (let i = -F.MAX_NATOCENI; i <= F.MAX_NATOCENI; i++) { // odražený paprsek se s natočením stěhuje, popisek s ním
		if (Math.abs(i) < 10) continue;
		const { body } = F.draha('zrcadlo', i, F.STARTY.zrcadlo[0]), [a, b] = body.slice(-2);
		n.popisek('odražený paprsek', F.plus(F.plus(a, F.krat(F.minus(b, a), 0.8)), [0, i > 0 ? -0.2 : 0.62, 0]), ORANZ, (s) => s.varianta === 'zrcadlo' && cely() && Math.round(deje.nat) === i);
	}

	// ── děj ──
	let klic = '', varianta = null;
	return function obnov(s) {
		ted = s;
		const k = model.kroky[s.krok];
		if (k) s.bezi = k.svetlo; // o světle rozhoduje krok
		if (!s.bezi) s.vykon = 0;
		if (s.varianta !== varianta) { varianta = s.varianta; deje.delka = 0; }
		deje.useku = k ? k.useku : 9;

		// natočení: posuvník hned, krok plynule
		const r = deje.cil - deje.nat, kus = OTACENI * s.dt, toci = r !== 0;
		if (toci) { deje.nat = s.omezeny || Math.abs(r) <= kus ? deje.cil : deje.nat + Math.sign(r) * kus; naPosuvnik(); }
		for (const g of natacene) g.rotation.y = (deje.nat * Math.PI) / 180;

		const novy = `${varianta} ${deje.nat}`;
		if (novy !== klic) { klic = novy; deje.drahy = F.STARTY[varianta].map((z) => { const d = F.draha(varianta, deje.nat, z), konce = [0]; for (let i = 1; i < d.body.length; i++) konce.push(konce[i - 1] + F.delka(F.minus(d.body[i], d.body[i - 1]))); return { ...d, konce }; }); }

		// světlo: roste od světlometu, po zhasnutí hned zmizí
		const byla = deje.tece; deje.tece = !!s.bezi; if (!deje.tece || !byla) deje.delka = 0;
		const nejdal = Math.max(...deje.drahy.map((d) => d.konce[Math.min(deje.useku, d.konce.length - 1)]));
		if (deje.tece) { deje.delka = s.omezeny ? nejdal : Math.min(nejdal, deje.delka + RYCHLOST_SVETLA * s.dt); if (!s.omezeny) deje.posun = (deje.posun + RYCHLOST_SIPEK * s.dt) % ROZTEC_SIPEK; }

		if (s.vybrane.length) for (const [id, m] of materialy) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, id === 'paprsek' || id === 'kolmice' ? 0 : 0.3); // paprsek a kolmice zůstávají barevné
		if (deje.tece) { sklo.emissive.set('#ffd43b'); sklo.emissiveIntensity = 0.9; } else if (!s.vybrane.includes('svetlomet')) sklo.emissiveIntensity = 0;
		mP.emissiveIntensity = 0; mK.emissiveIntensity = 0;

		const R0 = varianta === 'odrazka' ? 0.042 : 0.055;
		paprsky.forEach((p, i) => {
			const d = deje.drahy[i]; p.g.visible = deje.tece && !!d; if (!p.g.visible) return;
			const L = Math.min(deje.delka, d.konce[Math.min(deje.useku, d.konce.length - 1)]), misto = (l) => { let j = 1; while (j < d.konce.length - 1 && d.konce[j] < l) j++; const a = d.body[j - 1], sm = F.krat(F.minus(d.body[j], a), 1 / (d.konce[j] - d.konce[j - 1])); return { b: F.plus(a, F.krat(sm, l - d.konce[j - 1])), sm }; };
			p.useky.forEach((u, j) => { u.visible = j < d.body.length - 1 && L > d.konce[j]; if (u.visible) nastav(u, d.body[j], L >= d.konce[j + 1] ? d.body[j + 1] : misto(L).b, R0); const o = p.obaly[j]; o.visible = u.visible; if (o.visible) { o.position.copy(u.position); o.quaternion.copy(u.quaternion); o.scale.set(varianta === 'odrazka' ? 0.08 : OBAL, u.scale.y, varianta === 'odrazka' ? 0.08 : OBAL); } });
			p.okoli.forEach((o, j) => { const q = j ? d.body.length - 2 : 0; o.visible = L > d.konce[q] + 0.1; if (o.visible) nastav(o, d.body[q], L >= d.konce[q + 1] ? d.body[q + 1] : misto(L).b, varianta === 'odrazka' ? 0.12 : 0.3); });
			p.sipky.forEach((o, j) => {
				const l = 0.5 + j * ROZTEC_SIPEK + deje.posun; o.visible = l < L - 0.2; if (!o.visible) return;
				const { b, sm } = misto(l); o.position.copy(v3(b)); o.quaternion.setFromUnitVectors(Y, v3(sm)); o.scale.setScalar(varianta === 'odrazka' ? 0.72 : 1);
			});
		});

		const d = deje.drahy[0], ukaz = deje.tece && s.proud && varianta !== 'odrazka';
		kolmice.forEach((q, i) => {
			const z = d.zasahy[i], je = !!z && ukaz && deje.delka >= d.konce[i + 1] - 0.01, r1 = varianta === 'zrcadlo' ? 1.9 : 0.5;
			q.tyc.visible = q.obal.visible = je; if (!i) znacka.forEach((x) => (x.visible = je && varianta === 'zrcadlo')); q.vysece.forEach((x) => (x.visible = je)); if (!je) return;
			nastav(q.tyc, z.bod, F.plus(z.bod, F.krat(z.n, varianta === 'zrcadlo' ? 2.4 : 0.85)), 0.035); q.obal.position.copy(q.tyc.position); q.obal.quaternion.copy(q.tyc.quaternion); q.obal.scale.set(0.09, q.tyc.scale.y, 0.09);
			if (varianta === 'zrcadlo') { const a = F.plus(z.bod, [0, 0.42, 0]), b = F.plus(z.bod, F.krat(z.n, 0.42)), c = F.plus(a, F.krat(z.n, 0.42)); nastav(znacka[0], a, c, 0.03); nastav(znacka[1], b, c, 0.03); }
			vysec(q.vysece[0], z.bod, F.krat(z.dovnitr, -1), z.n, r1);
			if (deje.useku > i + 1) vysec(q.vysece[1], z.bod, z.n, z.ven, r1); else q.vysece[1].visible = false;
		});
		return deje.nat !== deje.cil || (deje.tece && deje.delka < nejdal);
	};
}

/** Vlastní ovládání: posuvník natočení, věta s výsledkem a spuštění kroku. */
function pripoj({ koren, scena, karta }) {
	const s = scena.stav, $ = (v) => koren.querySelector(v), posuv = $('.ko-panel input'), cislo = $('.ko-cislo'), veta = $('.ko-vysledek');
	const vysledek = () => {
		const cil = Math.round(deje.cil), d = F.draha(s.varianta, cil, F.STARTY[s.varianta][0]), kam = s.varianta === 'zrcadlo' ? (!cil ? 'Paprsek se vrací stejnou cestou.' : d.trefi ? 'Paprsek už letí jiným směrem.' : 'Paprsek letí jinam, světlomet mine.') : 'Paprsek se vrací ke světlometu.'; // u koutu to pro každé natočení dokládá testy/fyzika.mjs
		cislo.textContent = `${cil}°`.replace('-', '−');
		const t = !s.bezi ? 'Klepni na Posvítit a otáčej posuvníkem.' : s.krok >= 0 && model.kroky[s.krok].useku < 9 ? 'Zatím sledujeme jen první odraz.'
			: s.varianta === 'zrcadlo' ? `Úhel dopadu ${Math.abs(cil)}°, úhel odrazu ${Math.abs(cil)}°. ${kam}` : s.varianta === 'kout' ? `Odrazů: ${d.zasahy.length}. ${kam}` : 'Každý ze tří paprsků se vrací ke světlometu.';
		if (veta.textContent !== t) veta.textContent = t;
	};
	naPosuvnik = () => { posuv.value = Math.round(deje.cil); };
	const nastav = (x) => { deje.cil = x; naPosuvnik(); vysledek(); scena.budik(); };
	posuv.addEventListener('input', () => { if (s.krok >= 0) { s.krok = -1; scena.vyber(null); } deje.nat = deje.cil = Number(posuv.value); karta(); vysledek(); scena.budik(); });
	let predtim = -1;
	koren.addEventListener('click', (e) => {
		predtim = s.krok; const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.akce === 'chod' && s.krok >= 0) scena.vyber(null);
		if (b.dataset.varianta && b.dataset.varianta !== s.varianta) { if (s.krok >= 0) scena.vyber(null); scena.vychozi(); }
	}, true);
	koren.addEventListener('click', (e) => { // až po jádru
		const b = e.target.closest('button');
		if (b && (b.dataset.krok || b.dataset.akce === 'dalsi')) {
			const k = model.kroky[s.krok]; s.bezi = k.svetlo; deje.delka = 0;
			nastav(k.natoc && predtim === s.krok && deje.cil === k.natoc ? -k.natoc : k.natoc); // tentýž krok znovu: natočit na druhou stranu
		}
		if (b && ['paprsek', 'kolmice'].includes(b.dataset.dil) && s.vybrane.length) { if (!s.bezi) scena.chod(true); if (b.dataset.dil === 'kolmice') scena.proud(true); } // co je vybrané, má být vidět
		vysledek();
	});
	vysledek();
}

const ZABER = { kout: [[-7.7, -0.75, -1.3], [1.5, 1.95, 1.3]], zrcadlo: [[-7.7, -0.4, -2.8], [0.3, 1.5, 2.8]], odrazka: [[-7.7, -1.2, -1.9], [1.8, 2.8, 1.9]] };
export const model = { ...popis, postav, pripoj, deje, rychlost: 0.2, zaber: () => ZABER[ted?.varianta ?? popis.vychoziVarianta],
	pohled: { rozlozeny: popis.pohled.rozlozeny, get slozeny() { return ted?.varianta === 'zrcadlo' ? [-28, 40] : popis.pohled.slozeny; } }, // na zrcadlo se díváme víc shora, paprsky leží vodorovně
};
