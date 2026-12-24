// Částice nad hladinou: kreslení a ovládání. Pohyb počítá pohyb.js, texty a panel jsou v popis.js.
import { InstancedMesh, Mesh, SphereGeometry, CylinderGeometry, TorusGeometry, BoxGeometry, ConeGeometry, MeshBasicMaterial, Matrix4, Vector3, Quaternion, Sphere, Color, BackSide } from 'three';
import { popisPro } from './popis.js';
import { nalij, vlhkyVzduch, SVETY, POLOMER, KROK, POCET, PARY } from './pohyb.js';

const TEMPO = 2.5; // jednotek modelu za sekundu
const OKNO = 10 * TEMPO; // 10 sekund
const VITR = 6; // rychlost větru v jednotkách modelu; stejně rychle letí i šipky
const RYCHLA = 3, POMALA = 1.2; // od jaké pohybové energie je částice obarvená jako rychlejší a kdy už zase není
const kTvody = (t) => 0.73 + 0.23 * t, kTsteny = (t) => 0.58 + 0.77 * t;
const OBLOHA = new Color('#e4f0f3'), BILA = new Color('#ffffff');

export function modelPro(nastaveni = 'vyparovani') {
	const popis = popisPro(nastaveni), voda = nastaveni === 'vyparovani', pocet = voda ? POCET : PARY;
	const R = { varianta: voda ? popis.varianty[0].id : null, t: voda ? 0.5 : 1, vitr: false, bezTepla: false, cisty: false, srovnani: {}, od: -1, ochlazeno: 0 };
	let P = null, historie = [], verze = 0;

	function priprav() { // nový začátek
		P = voda ? nalij(R.varianta, kTvody(R.t), 7 + verze++) : vlhkyVzduch({ semeno: 11 });
		historie = [[0, 0]]; nastavPohyb();
	}
	function nastavPohyb() { if (voda) { P.kT = kTvody(R.t); P.vitr = R.vitr ? VITR : 0; P.topi = !R.bezTepla; } else P.kTsteny = kTsteny(R.t); }
	const odparilo = () => POCET - P.vKapaline;
	function jed(n) { // posun času a zápis, kolik se zatím odpařilo
		while (n > 0) {
			const k = Math.min(n, 25); P.jed(k); n -= k;
			if (!voda) continue;
			historie.push([P.cas, odparilo()]); while (historie.length > 2 && historie[1][0] <= P.cas - OKNO) historie.shift();
			if (R.cisty !== false && P.cas >= OKNO - KROK / 2) { R.srovnani[R.cisty] = odparilo(); R.cisty = false; }
		}
	}

	function postav(n) {
		const omezeny = n.omezeny, m = new Matrix4(), v = new Vector3(), mer = new Vector3(), kv = new Quaternion(), osaZ = new Vector3(0, 0, 1), osaX = new Vector3(1, 0, 0), c = new Color(), daleko = new Sphere(new Vector3(4, 6, 2), 60);
		const barva = (id) => popis.dily.find((d) => d.id === id).barva;
		const hromada = (id, tvar, mat, kolik) => { const h = new InstancedMesh(tvar, mat, kolik); h.frustumCulled = false; h.boundingSphere = daleko; for (let i = 0; i < kolik; i++) h.setMatrixAt(i, m.makeScale(0, 0, 0)); return id ? n.pridej(id, h, null) : n.efekt(h); };
		const koule = () => new SphereGeometry(POLOMER, 18, 12), kule = {};
		for (const id of voda ? ['kapalina', 'rychle', 'para'] : ['para', 'kapalina']) kule[id] = hromada(id, koule(), n.material(id, barva(id), { kov: 0, drsnost: 0.42 }), pocet);
		for (let i = 0; i < pocet; i++) kule.para.setColorAt(i, BILA);

		let sipky = null, plat = null; const TEPLA = new Color('#f3b795'), STUDENA = new Color('#cfe8f7');
		if (voda) {
			const { vyska } = SVETY.hrnecek.nadoba, r = SVETY.hrnecek.nadoba.r - 0.45, bile = n.material('nadoba', barva('nadoba'), { kov: 0.1, drsnost: 0.4 });
			// hrneček z průhledného skla: dno, okraj, ouško a zadní stěna
			n.pridej('nadoba', new CylinderGeometry(r + 0.2, r + 0.2, 0.3, 56).translate(0, -0.05, 0), bile);
			for (const y of [0.2, vyska]) n.pridej('nadoba', new TorusGeometry(r + 0.1, 0.11, 8, 72).rotateX(Math.PI / 2).translate(0, y, 0), bile);
			n.pridej('nadoba', new TorusGeometry(2.3, 0.26, 10, 40, Math.PI).rotateZ(-Math.PI / 2).translate(r + 0.1, vyska * 0.52, 0), bile);
			const sklo = n.pridej('nadoba', new CylinderGeometry(r + 0.1, r + 0.1, vyska, 56, 1, true).translate(0, vyska / 2, 0), new MeshBasicMaterial({ color: '#8fb8d8', transparent: true, opacity: 0.2, side: BackSide, depthWrite: false }));
			sklo.userData.neviditelny = false; sklo.raycast = () => {}; // klepnutí obslouží pomocný válec
			n.tukaci('nadoba', new CylinderGeometry(r + 0.2, r + 0.2, vyska, 24).translate(0, vyska / 2, 0));
			n.pridej('podlaha', new CylinderGeometry(9.4, 9.4, 0.3, 64).translate(0, -0.05, 0), n.material('podlaha', barva('podlaha'), { kov: 0, drsnost: 0.8 }));
			sipky = { hrot: hromada(null, new ConeGeometry(0.26, 0.8, 12).rotateZ(-Math.PI / 2), new MeshBasicMaterial({ color: '#1971c2' }), 9), dr: hromada(null, new BoxGeometry(1.5, 0.12, 0.12), new MeshBasicMaterial({ color: '#1971c2' }), 9) };
			n.popisek('vítr', [-6.5, 13.6, 0], '#1864ab', () => R.vitr);
		} else {
			const [a, b, h] = SVETY.stena.rozmer;
			plat = n.material('stena', barva('stena'), { kov: 0.1, drsnost: 0.35 });
			n.pridej('stena', new BoxGeometry(0.6, b, h).translate(-0.12, b / 2, h / 2), plat);
			const hrany = hromada(null, new CylinderGeometry(0.035, 0.035, 1, 6), new MeshBasicMaterial({ color: '#868e96' }), 12); let i = 0;
			for (const [y, z] of [[0, 0], [0, h], [b, 0], [b, h]]) hrany.setMatrixAt(i++, m.compose(v.set(a / 2, y, z), kv.setFromAxisAngle(osaZ, Math.PI / 2), mer.set(1, a, 1)));
			for (const z of [0, h]) hrany.setMatrixAt(i++, m.compose(v.set(a, b / 2, z), kv.identity(), mer.set(1, b, 1)));
			for (const y of [0, b]) hrany.setMatrixAt(i++, m.compose(v.set(a, y, h / 2), kv.setFromAxisAngle(osaX, Math.PI / 2), mer.set(1, h, 1)));
		}

		// ── panel ──
		const koren = n.platno.closest('[data-m3]'), $ = (q) => koren?.querySelector(q), vstup = $('[data-hl=teplota]'), tlVitr = $('[data-hl=vitr]'), cisla = $('.hl-cisla'), sloupec = $('.hl-sloupec b'), srovnani = $('.hl-srovnani');
		const pis = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
		function tlacitka(hned) { if (vstup && (hned || document.activeElement !== vstup)) vstup.value = Math.round(R.t * 100); tlVitr?.setAttribute('aria-pressed', String(R.vitr)); }
		/** Omezený pohyb: rovnou výsledek po deseti sekundách, bez animace. */
		const dokonci = () => { if (omezeny) jed(Math.round(OKNO / KROK)); };
		function rucne() { R.cisty = false; R.bezTepla = false; nastavPohyb(); tlacitka(); n.zrusKrok(); if (omezeny) dokonci(); else n.rozjed(); n.zmena(); }
		// prst na posuvníku: teplota se změní až po pohybu do strany nebo po klepnutí; svislý tah posouvá stránku a nic nepřestaví
		let prst = null;
		const nastav = () => { R.t = vstup.value / 100; rucne(); };
		vstup?.addEventListener('pointerdown', (e) => { prst = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY, tahne: false }; });
		vstup?.addEventListener('pointermove', (e) => { if (!prst || prst.tahne) return; const x = Math.abs(e.clientX - prst.x); if (x > 8 && x > Math.abs(e.clientY - prst.y)) { prst.tahne = true; nastav(); } });
		vstup?.addEventListener('input', () => { if (!prst || prst.tahne) nastav(); });
		vstup?.addEventListener('pointerup', () => { const p = prst; prst = null; if (p && !p.tahne) nastav(); });
		vstup?.addEventListener('pointercancel', () => { prst = null; vstup.value = Math.round(R.t * 100); });
		tlVitr?.addEventListener('click', () => { R.vitr = !R.vitr; rucne(); });
		$('[data-hl=znovu]')?.addEventListener('click', () => { if (!voda) R.t = 1; R.bezTepla = false; priprav(); tlacitka(true); rucne(); });

		function naKrok(i) {
			const k = popis.kroky[i], q = k.stav;
			if (voda) { Object.assign(R, { varianta: k.varianta, t: q.t, vitr: !!q.vitr, bezTepla: !!q.bezTepla, cisty: i }); priprav(); }
			else {
				// kroky na sebe navazují; když se přeskočí, dopočítá se, co jim předcházelo
				const navazuje = R.od >= 0 && q.od > R.od && P.kTsteny < 0.6;
				if (!navazuje) { priprav(); R.ochlazeno = P.cas; }
				if (q.od >= 0) { R.t = 0; nastavPohyb(); if (q.od === 0) R.ochlazeno = P.cas; const chybi = q.od - (P.cas - R.ochlazeno); if (chybi > 0) jed(Math.round(chybi / KROK)); }
				if (q.od < 0 || q.hrej) R.t = 1;
				R.od = q.hrej ? -1 : q.od; nastavPohyb();
			}
			tlacitka(true); dokonci();
		}
		priprav(); tlacitka(true);

		let posledniKrok = null, cas = 0, zbytek = 0, mereno = -1, teplota = 0, vKapkach = 0, kapky = null, kapkyCas = -1;
		const rychla = new Uint8Array(pocet);
		return function obnov(s) {
			if (s.krok >= 0 && s.vybrane !== posledniKrok) { posledniKrok = s.vybrane; naKrok(s.krok); mereno = -1; teplota = 0; }
			else if (voda && s.varianta !== R.varianta) { R.varianta = s.varianta; R.cisty = false; R.bezTepla = false; priprav(); dokonci(); mereno = -1; teplota = 0; }
			const dt = Math.max(0, s.cas - cas); cas = s.cas;
			zbytek += (dt * TEMPO) / KROK; const kroku = Math.min(14, Math.floor(zbytek)); zbytek = Math.min(1, zbytek - kroku);
			if (kroku > 0) jed(kroku);

			if (!voda && (!kapky || Math.abs(P.cas - kapkyCas) > 0.2)) { kapky = P.kapky(); kapkyCas = P.cas; }
			const X = P.X, kolik = { kapalina: 0, rychle: 0, para: 0 };
			for (let i = 0; i < P.N; i++) {
				if (!P.zije[i]) continue;
				const x = X[3 * i], y = X[3 * i + 1], z = X[3 * i + 2];
				rychla[i] = P.E[i] > (rychla[i] ? POMALA : RYCHLA) ? 1 : 0;
				const druh = !(voda ? P.vKap[i] : kapky.kdo[i]) ? 'para' : voda && rychla[i] ? 'rychle' : 'kapalina', h = kule[druh], j = kolik[druh]++;
				h.setMatrixAt(j, m.makeTranslation(x, y, z));
				if (voda && druh === 'para') { // u okraje pára zbledne, velikost má pořád stejnou
					const [a, b, d] = P.svet.meze, kraj = Math.min(a - 0.5 - Math.abs(x), b - 0.5 - y, d - 0.5 - Math.abs(z)); h.setColorAt(j, c.copy(BILA).lerp(OBLOHA, 0.75 * (1 - Math.min(1, Math.max(0, kraj / 2.5)))));
				}
			}
			for (const [id, h] of Object.entries(kule)) { h.count = Math.max(1, kolik[id]); if (!kolik[id]) h.setMatrixAt(0, m.makeScale(0, 0, 0)); h.instanceMatrix.needsUpdate = true; if (h.instanceColor) h.instanceColor.needsUpdate = true; }

			if (sipky) {
				for (let i = 0; i < 9; i++) {
					const f = ((s.cas * VITR * TEMPO) / 18 + i * 0.377) % 1, x = -9 + 18 * f, y = P.hladina + 2.2 + (i % 3) * 1.7, z = -4 + Math.floor(i / 3) * 4, r = R.vitr ? Math.min(1, 6 * f, 6 * (1 - f)) : 0;
					sipky.dr.setMatrixAt(i, m.makeScale(r, r, r).setPosition(x, y, z)); sipky.hrot.setMatrixAt(i, m.makeScale(r, r, r).setPosition(x + 1 * r, y, z));
				}
				sipky.dr.instanceMatrix.needsUpdate = sipky.hrot.instanceMatrix.needsUpdate = true;
			}
			if (plat) plat.userData.barva.copy(STUDENA).lerp(TEPLA, R.t), !s.vybrane.length && plat.color.copy(plat.userData.barva);

			if (cisla && (mereno < 0 || P.cas - mereno > 0.5)) { // čísla stačí přepsat asi pětkrát za sekundu
				mereno = P.cas;
				if (voda) {
					const T = P.vKapaline > 9 ? P.teplota() : teplota; teplota = teplota ? teplota + (T - teplota) * 0.12 : T;
					sloupec.style.width = Math.min(100, Math.max(4, ((teplota - 0.55) / 0.45) * 100)).toFixed(1) + '%';
					const za = P.cas >= OKNO && s.krok < 0 ? Math.max(0, odparilo() - historie[0][1]) : null;
					pis(cisla, P.vKapaline === 0 ? 'Voda se vypařila.' : `Odpařilo se ${odparilo()} z ${POCET}.`);
					const h = Object.entries(R.srovnani); pis(srovnani, za !== null ? `Za posledních 10 s: ${za}.` : h.length ? 'Za 10 s: ' + h.map(([i, x]) => `${'①②③④⑤⑥'[i]}\u2009${x}`).join(' ') : s.krok < 0 ? '' : 'Počítám, kolik se jich odpaří za 10 s.');
				} else {
					vKapkach = kapky.velke.reduce((a, b) => a + b, 0);
					sloupec.style.width = ((100 * vKapkach) / PARY).toFixed(1) + '%'; pis(cisla, `${vKapkach} ze ${PARY} částic`);
				}
			}
		};
	}
	const zaber = () => (voda ? [[-8.6, -0.6, -6], [8.6, 14, 6]] : [[-0.4, 0, 0], SVETY.stena.rozmer]);
	return { ...popis, rychlost: 0.5, otacekNaCyklus: 1, postav, zaber, get pohyb() { return P; }, get rizeni() { return R; } };
}
export const model = modelPro('vyparovani');
