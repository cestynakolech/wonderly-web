// Kladky: stavba 3D dílů, lana a šipek. Všechny polohy a úhly počítá mechanika.js.
import { BufferGeometry, Float32BufferAttribute, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry, Mesh, Group, MeshBasicMaterial } from 'three';
import { TAU } from '../../jadro/tvary.js';
import * as F from './mechanika.js';
import { popisPro } from './popis.js';

const PI = Math.PI, K = F.KOLO, PLECH = 0.23, REZ = '#b2503a';
const kvadr = (x0, x1, y0, y1, z0, z1) => new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

// Rozložení: kam odjede každý díl sestavy [x, y]. Obě kladky se rozloží na stejná místa, jmenovky pak sedí u obou.
const ROZLOZENI = {
	pevna: { lano: [-2.5, 0.1], kladka: [0, -0.5], osa: [1.6, -0.5], zaves: [3.1, -0.85], zavazi: [0.62, 0.8], drzadlo: [1.68, -1.23], strop: [1.4, 0.15] },
	volna: { lano: [-2.5, -0.2], kladka: [0, 2.05], osa: [1.6, 2.05], zaves: [3.1, 2.42], zavazi: [0, 1.3], drzadlo: [2.92, -0.57], strop: [0.59, 0.15] },
	kladkostroj: { lano: [-3, -0.2], pevna: [-1.32, -0.55], volna: [-0.08, 0.2], 'osa-pevna': [0.88, -0.55], 'osa-volna': [2.12, 0.2], 'zaves-pevna': [2.28, -0.9], 'zaves-volna': [3.52, 0.57], zavazi: [5.47, 3.3], drzadlo: [3.61, -1.43], strop: [1.4, 0.1] },
};
// záběr [složený, rozložený], každý jako dva protější rohy
const ZABER = {
	kladka: [[[-1.7, -6.25, -0.45], [2.1, 0.35, 0.45]], [[-3.2, -4.4, -0.45], [3.4, 0.4, 0.45]]],
	ucinnost: [[[-1.9, -6, -0.45], [3.6, 0.3, 0.45]], [[-4.3, -4.4, -0.45], [5.35, 0.35, 0.45]]],
};

function postavPro(nastaveni, model) {
	const ucinnost = nastaveni === 'ucinnost', sestavy = ucinnost ? ['kladkostroj'] : ['pevna', 'volna'];
	return function postav(n) {
		const plast = { kov: 0.1, drsnost: 0.5 }, kov = { kov: 0.55, drsnost: 0.4 };
		const mat = {}, material = (id, klic, barva, vlastnosti) => (mat[id + klic] ??= n.material(id, barva, vlastnosti));
		const rezMat = (id, barva = REZ) => material(id, 'rez', barva, { kov: 0, drsnost: 0.8, oboustranny: true });

		/** Rotační těleso kolem osy kladky ze zadní a přední půlky (z = 0 je rovina řezu); přední v řezu zmizí. pul = [[z, r], …] pro z ≥ 0. */
		const kolem = (id, pul, r0, r1, m, v, barvaRezu) => {
			const osa = n.skupina(id, { v }); osa.rotation.y = -PI / 2; // osa x tělesa míří k divákovi
			n.rotacni(id, pul, m, { v: osa, predni: true }); n.rotacni(id, pul.map(([z, r]) => [-z, r]), m, { v: osa });
			n.rotacni(id, [[-0.001, r0], [0.002, r0], [0.002, r1], [-0.001, r1]], rezMat(id, barvaRezu), { v: osa });
		};
		/** Kolo s drážkou, loukotěmi a jednou červenou loukotí, na které je vidět otáčení. */
		function kolo(id, barva, v) {
			const g = n.skupina(id, { v }), m = material(id, 'kolo', barva, { kov: 0.25, drsnost: 0.45 }), cervena = material(id, 'znacka', '#d6263c', plast), s = K.sirka;
			kolem(id, [[0, K.vnitrek], [0, K.drazka], [0.06, K.drazka], [0.115, K.okraj], [s, K.okraj], [s, K.vnitrek]], K.vnitrek, K.drazka, m, g);
			kolem(id, [[0, K.dira], [0, K.hlava], [s + 0.01, K.hlava], [s + 0.01, K.dira]], K.dira, K.hlava, m, g);
			for (let i = 0; i < 5; i++) for (const predni of [false, true]) n.pridej(id, kvadr(K.hlava - 0.02, K.vnitrek + 0.02, -0.06, 0.06, predni ? 0 : -0.06, predni ? 0.06 : 0).rotateZ((i * TAU) / 5 + PI / 2), i ? m : cervena, { v: g, predni });
			return g;
		}
		/** Osa s hlavami na koncích a dva plechy závěsu; smer 1 = závěs jde nahoru ke stropu, -1 = dolů k břemenu. */
		function zaves(smer, vOsa, v) {
			const g = n.skupina('zaves', { v }), m = material('zaves', '', '#93a1ad', kov), tyc = (a, b) => [Math.min(a * smer, b * smer), Math.max(a * smer, b * smer)];
			kolem('osa', [[0, 0], [0, K.osa], [0.285, K.osa], [0.285, 0.165], [0.345, 0.165], [0.345, 0]], 0, K.osa, material('osa', '', '#5c6770', kov), n.skupina('osa', { v: vOsa }), '#4f5a64');
			const [y0, y1] = tyc(-0.17, F.ZAVES), [p0, p1] = tyc(0.79, F.ZAVES);
			n.pridej('zaves', kvadr(-0.1, 0.1, y0, y1, PLECH, PLECH + 0.045), m, { v: g, predni: true }); n.pridej('zaves', kvadr(-0.1, 0.1, y0, y1, -PLECH - 0.045, -PLECH), m, { v: g });
			n.pridej('zaves', kvadr(-0.1, 0.1, p0, p1, -PLECH, 0), m, { v: g }); n.pridej('zaves', kvadr(-0.1, 0.1, p0, p1, 0, PLECH), m, { v: g, predni: true });
			return g;
		}
		/** Lano: hadice po střednici. Prstence drží na stejném místě lana, takže se pruhy posouvají s ním. */
		function lano(id, v) {
			const PRUH = F.METR / 4, N = Math.round((F.DELKA[id] / PRUH) * 12), O = 10, g = new BufferGeometry(), pos = new Float32Array((N + 1) * O * 3), nor = new Float32Array(pos.length), bar = [], idx = [];
			for (let i = 0; i <= N; i++) {
				const s = (i / N) * F.DELKA[id], svetla = Math.floor(s / PRUH + 1e-6) % 2;
				for (let j = 0; j < O; j++) { bar.push(...(svetla ? [0.95, 0.8, 0.56] : [0.5, 0.24, 0.09])); if (i < N) { const a = i * O + j, b = i * O + ((j + 1) % O); idx.push(a, b, a + O, b, b + O, a + O); } }
			}
			g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); g.setAttribute('color', new Float32BufferAttribute(bar, 3)); g.setIndex(idx);
			const m = material('lano', '', '#ffffff', { kov: 0, drsnost: 0.85, oboustranny: true }); m.vertexColors = true;
			const sit = n.pridej('lano', g, m, { v }); sit.name = 'lano-' + id; sit.frustumCulled = false;
			return (cesta) => {
				const p = g.attributes.position, q = g.attributes.normal;
				for (let i = 0; i <= N; i++) {
					const [x, y, tx, ty] = F.bodLana(cesta, (i / N) * F.DELKA[id]);
					for (let j = 0; j < O; j++) { const c = Math.cos((j / O) * TAU), s = Math.sin((j / O) * TAU); p.setXYZ(i * O + j, x - ty * c * F.LANO, y + tx * c * F.LANO, s * F.LANO); q.setXYZ(i * O + j, -ty * c, tx * c, s); }
				}
				p.needsUpdate = q.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox();
			};
		}
		function zavazi(v) {
			const g = n.skupina('zavazi', { v }), m = material('zavazi', '', '#4a6fa5', { kov: 0.35, drsnost: 0.4 }), svisle = n.skupina('zavazi', { v: g }); svisle.rotation.z = PI / 2; // osa x tělesa míří nahoru
			n.rotacni('zavazi', [[-0.95, 0], [-0.95, 0.38], [-0.91, 0.42], [-0.32, 0.42], [-0.27, 0.37], [-0.24, 0.08], [-0.15, 0.06], [-0.15, 0]], m, { v: svisle });
			n.pridej('zavazi', new TorusGeometry(0.075, 0.03, 12, 32).translate(0, -0.085, 0), m, { v: g });
			return g;
		}
		function drzadlo(smer, v) {
			const g = n.skupina('drzadlo', { v }), m = material('drzadlo', '', '#d6453d', plast), y = smer * 0.07;
			n.pridej('drzadlo', new CylinderGeometry(0.075, 0.075, 0.56, 24).rotateZ(PI / 2).translate(0, y, 0), m, { v: g });
			for (const x of [-0.28, 0.28]) n.pridej('drzadlo', new SphereGeometry(0.095, 20, 14).translate(x, y, 0), m, { v: g });
			return g;
		}

		// ── sestavy: v nastavení Kladka dvě, vidět je vždy jen jedna ──
		const S = {}, sedy = material('strop', '', '#9aa3ab', { kov: 0, drsnost: 0.8 }), STROP = { pevna: [-1.1, 1.1], volna: [0.12, 1.5], kladkostroj: [-1.65, 1.3] };
		for (const id of sestavy) {
			const q = F.SESTAVY[id], skupiny = [], sk = (dil, misto = dil) => { const g = n.skupina(dil, { rozlozeni: [...ROZLOZENI[id][misto], 0] }); skupiny.push(g); return g; }, p = F.poloha(id, 0);
			n.pridej('strop', kvadr(...STROP[id], 0, 0.22, -0.45, 0.45), sedy, { v: sk('strop') });
			const kola = p.kola.map((k) => {
				const dil = ucinnost ? k.druh : 'kladka', kde = (x) => (ucinnost ? `${x}-${k.druh}` : x), v = sk(dil), o = sk('osa', kde('osa')), h = sk('zaves', kde('zaves'));
				const vec = kolo(dil, ucinnost && k.druh === 'volna' ? '#8fb339' : '#e0a526', v); vec.name = `kolo-${id}-${k.druh}`;
				zaves(k.druh === 'pevna' ? 1 : -1, o, h);
				return { posun: [v, o, h], vec };
			});
			const gl = sk('lano'), tvar = lano(id, gl), z = sk('zavazi'), d = sk('drzadlo');
			zavazi(z).name = 'zavazi-' + id; drzadlo(q.smer, d).name = 'drzadlo-' + id;
			if (q.zacatekStoji) n.pridej('lano', new SphereGeometry(0.1, 16, 10, 0, TAU, PI / 2, PI / 2).translate(p.cesta[0].x, 0, 0), material('lano', 'uzel', '#8a4b1f', plast), { v: gl });
			S[id] = { skupiny, kola, tvar, z, d };
		}

		// ── šipky, měřítka dráhy a záře tření ──
		const barva = (b, navic) => new MeshBasicMaterial({ color: b, ...navic }), cervena = barva('#d6263c'), oranzova = barva('#d9480f'), zelena = barva('#2b8a3e');
		const sipka = (jmeno, m) => {
			const g = n.efekt(new Group()), h = 0.2, t = new Mesh(new CylinderGeometry(0.05, 0.05, 1, 14).translate(0, 0.5, 0), m), o = new Mesh(new ConeGeometry(0.125, h, 20).translate(0, -h / 2, 0), m);
			g.add(t, o); g.name = jmeno;
			g.dej = (x, y, delka) => { g.position.set(x, y, 0); g.rotation.z = delka < 0 ? PI : 0; const l = Math.abs(delka); t.scale.y = l - h * 0.9; o.position.y = l; g.userData.delka = delka; };
			return g;
		};
		const N1 = 0.04; // délka šipky na 1 N
		const s = { tiha: sipka('tiha', cervena), tah: sipka('tah', cervena), cast: sipka('cast', cervena), prikon: sipka('prikon', oranzova), vykon: sipka('vykon', zelena) };
		const meritko = (jmeno) => {
			const g = n.efekt(new Group()), kus = (m, sx, z) => { const o = new Mesh(new BoxGeometry(1, 1, 0.02), m); o.scale.x = sx; o.position.z = z; g.add(o); return o; };
			const podklad = kus(barva('#fffaf0'), 0.16, 0), pas = kus(barva('#ff922b'), 0.16, 0.01), cary = [0, 1, 2].map(() => kus(barva('#2b2a26'), 0.26, 0.02));
			g.name = jmeno;
			g.dej = (x, y0, smer, metru, ted) => { // y0 = kde se začínalo, metru = celá dráha, ted = kolik už je za námi
				g.position.set(x, y0, 0); const L = metru * F.METR; podklad.scale.y = L; podklad.position.y = (smer * L) / 2;
				pas.visible = ted > 1e-3; pas.scale.y = Math.max(ted * F.METR, 1e-3); pas.position.y = (smer * ted * F.METR) / 2; g.userData.metru = ted; g.userData.konec = smer * L;
				cary.forEach((c, i) => { c.visible = i <= metru; c.scale.y = 0.03; c.position.y = smer * i * F.METR; });
			};
			return g;
		};
		const mZ = meritko('draha-zavazi'), mL = meritko('draha-lana');
		const zar = barva('#ff6b00', { transparent: true, opacity: 0.8, depthWrite: false }), zare = { kola: [], lano: [] };
		if (ucinnost) for (let i = 0; i < 2; i++) {
			const a = n.efekt(new Group()), b = n.efekt(new Group()); a.name = 'teplo-osa-' + i; b.name = 'teplo-lano-' + i;
			// mezera mezi osou a kolem v rovině řezu a po obou stranách hlavy kola
			for (const z of [-0.2, 0.012, 0.2]) a.add(new Mesh(new TorusGeometry(z === 0.012 ? 0.125 : 0.17, z === 0.012 ? 0.03 : 0.045, 10, 40).translate(0, 0, z), zar));
			b.add(new Mesh(new TorusGeometry(F.R, 0.072, 10, 48, PI).rotateZ(i ? 0 : PI), zar)); // volná kladka má lano dole, pevná nahoře
			zare.kola.push(a); zare.lano.push(b);
		}

		// ── popisky: místo se bere z právě vypočítané polohy ──
		let ted = null, videt = new Set();
		const popisek = (co, text, b, misto, kdy = () => true) => n.popisek(text, [0, 0, 0], b, function (st) { if (!ted || !videt.has(co) || !kdy(st)) return false; const [x, y] = misto(ted); this.misto.set(x, y, 0); return true; });
		const C = '#b3122a', H = '#a84300', Z = '#1f6b30';
		if (ucinnost) {
			popisek('prikon', 'příkon P₀: 100 %', H, (p) => [p.drzadlo[0] + 1.75, p.drzadlo[1] + 0.05]);
			popisek('vykon', 'výkon P: asi 83 %', Z, (p) => [p.bremeno[0], p.bremeno[1] - 1.3]);
			popisek('ztraty', 'ztráty: asi 17 %', C, () => [F.R + 2.05, F.PEVNA_Y - 0.1]);
		} else {
			popisek('sily', 'tíha 20 N', C, (p) => [p.bremeno[0] - 1.2, p.bremeno[1] - 1.5]);
			popisek('sily', 'lano nese 20 N', C, (p) => [p.bremeno[0] - 1.55, p.bremeno[1] + 0.7], (st) => st.varianta === 'pevna' && !mZ.visible);
			popisek('sily', 'táhneme 20 N', C, (p) => [p.drzadlo[0] + 2.15, p.drzadlo[1] - 0.6], (st) => st.varianta === 'pevna');
			popisek('sily', 'strop drží 10 N', C, (p) => [F.R + 1.65, p.kola[0].y + 1], (st) => st.varianta === 'volna');
			popisek('sily', 'táhneme 10 N', C, (p) => [-F.R - (mL.visible ? 1.95 : 1.4), p.drzadlo[1] + 0.35], (st) => st.varianta === 'volna');
			const nahore = (st) => ted.zdvih > F.ZDVIH - 1e-3;
			popisek('drahy', 'závaží o 1 m', H, (p) => [mZ.position.x + (p.id === 'pevna' ? -1.35 : 1.45), mZ.position.y + F.METR * 0.55], nahore);
			popisek('drahy', 'lano o 1 m', H, () => [mL.position.x + 1.3, mL.position.y - F.METR * 0.45], (st) => st.varianta === 'pevna' && nahore(st));
			popisek('drahy', 'lano o 2 m', H, () => [mL.position.x - 1.25, mL.position.y + F.METR * 0.9], (st) => st.varianta === 'volna' && nahore(st));
		}

		let minulyKrok = -1, bezel = false;
		return model.obnov = function obnov(st) { // model.obnov čte zkouška fyziky
			const id = ucinnost ? 'kladkostroj' : st.varianta, q = F.SESTAVY[id], k = model.kroky[st.krok], rozlozeno = st.rozlozeni > 0.02;
			// rozložený stroj stojí: díly se vrátí do výchozí polohy; meri = jádro si při startu měří rozměry, ke stránce model připojí až potom
			// Spustit ve stání začne rovnou pohybem; v běžném cyklu závaží nahoře chvíli stojí
			if (st.bezi && !bezel) { const f = F.hnedPohyb(st.faze); if (f !== st.faze) { st.cykly += f - st.faze; st.faze = f % 1; } }
			const meri = !model.scena && st.rozlozeniCil === 0, zdvih = meri ? 0 : F.zdvih(st.faze) * (1 - st.rozlozeni), p = F.poloha(id, zdvih);
			ted = { ...p, id, zdvih }; model.rozlozeno = st.rozlozeni;
			// Spustit rozložený stroj nejdřív složí, rozložení jedoucí stroj zastaví
			if (st.bezi && st.rozlozeniCil > 0) { if (bezel) model.scena?.chod(false); else model.scena?.rozloz(0); }
			bezel = st.bezi;
			// krok, který o silách nebo teple mluví, je sám zapne
			if (st.krok !== minulyKrok) { minulyKrok = st.krok; if (k && model.proudJde({ ...st, rozlozeni: 0 })) st.proud = true; }
			for (const x of sestavy) for (const g of S[x].skupiny) g.visible = x === id;
			// při měření rozměrů musí být na svém místě i sestava, která právě není vidět
			for (const x of meri ? sestavy : [id]) {
				const T = S[x], r = x === id ? p : F.poloha(x, 0);
				T.tvar(r.cesta); T.z.position.set(...r.bremeno, 0); T.d.position.set(...r.drzadlo, 0);
				r.kola.forEach((o, i) => { for (const g of T.kola[i].posun) g.position.set(o.x, o.y, 0); T.kola[i].vec.rotation.z = o.uhel; });
			}

			// co je vidět: v kroku podle předpisu, jinak všechno, co v tu chvíli platí
			const zveda = F.zvedaSe(st.faze) && st.vykon > 0;
			videt = new Set(k ? k.ukaz : ucinnost ? (zveda ? ['prikon', 'vykon', 'ztraty', 'kola', 'lano'] : []) : ['sily', 'drahy']);
			if (rozlozeno || (ucinnost && st.vykon > 0 && !zveda)) videt.clear(); // za jízdy dolů se o příkonu a výkonu nemluví ani po kroku
			if (!st.proud) for (const x of ['sily', 'kola', 'lano']) videt.delete(x);
			const sily = videt.has('sily'), F1 = F.tah(id) * N1;
			s.tiha.visible = sily; s.tiha.dej(p.bremeno[0], p.bremeno[1] - 0.95, -F.TIHA * N1);
			s.tah.visible = sily; s.tah.dej(p.drzadlo[0], p.drzadlo[1] + q.smer * 0.17, q.smer * F1);
			// druhá část lana: u pevné kladky ta se závažím, u volné ta u stropu
			s.cast.visible = sily; s.cast.dej(...(id === 'pevna' ? [p.bremeno[0] + 0.2, p.bremeno[1] + 0.12] : [F.R + 0.2, p.kola[0].y + 0.75]), F1);
			s.prikon.visible = videt.has('prikon'); s.prikon.dej(p.drzadlo[0], p.drzadlo[1] - 0.17, -1);
			s.vykon.visible = videt.has('vykon'); s.vykon.dej(p.bremeno[0] - 0.65, p.bremeno[1] - 0.9, 0.83);
			mZ.visible = mL.visible = videt.has('drahy') && zdvih > 1e-3; // dokud se nic nehnulo, není co měřit
			if (!ucinnost) { const a = F.poloha(id, 0); mZ.dej(id === 'pevna' ? -1.35 : 0.85, a.bremeno[1], 1, 1, zdvih); mL.dej(id === 'pevna' ? 1.2 : -1.25, a.drzadlo[1], q.smer, q.nosne, p.vytazeno); }
			for (const co of ['kola', 'lano']) zare[co].forEach((g, i) => { g.visible = videt.has(co); g.position.set(p.kola[i].x, p.kola[i].y, 0); });
			zar.opacity = 0.75 + (st.omezeny ? 0 : 0.2 * Math.sin(st.cas * 5));
		};
	};
}

export function modelPro(nastaveni = 'kladka') {
	const model = { ...popisPro(nastaveni), rychlost: 0.11, otacekNaCyklus: 1, rozlozeno: 0, 
		pripoj({ koren, scena }) { model.scena = scena; koren.querySelectorAll('.m3-jmeno i').forEach((e, i) => { e.textContent = scena.dil(model.dily[i]).nazev; }); },
		zaber: () => { const [a, b] = ZABER[nastaveni], t = model.rozlozeno; return a.map((roh, i) => roh.map((x, j) => x + (b[i][j] - x) * t)); } };
	model.postav = postavPro(nastaveni, model);
	return model;
}
export const model = modelPro('kladka');
