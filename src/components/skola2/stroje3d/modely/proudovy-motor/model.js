// Proudový motor: stavba 3D dílů a jejich pohyb. Ovládání, kameru, řez i rozložení řeší jádro.
import { InstancedMesh, ConeGeometry, CylinderGeometry, CircleGeometry, SphereGeometry, TorusGeometry, MeshBasicMaterial, PointLight, Matrix4, Vector3, Color, Mesh, Group, AdditiveBlending } from 'three';
import { TAU, venec, mezi } from '../../jadro/tvary.js';
import { PROFILY as P, STUPNE, KANAL_HORKY, KANAL_STUDENY } from './profily.js';
import { popis } from './popis.js';

const PI = Math.PI;

function postav(n) {
	const kov = { kov: 0.85, drsnost: 0.36 };

	// ── 1 plášť ──
	const bila = n.material('plast', '#e9eef2', { kov: 0.15, drsnost: 0.38 });
	n.rotacni('plast', P.plast, bila, { rez: true, dilku: 112 });
	n.rotacni('plast', P.nabeh, n.material('plast', '#c3cad1', { kov: 1, drsnost: 0.2 }), { rez: true, dilku: 112 });
	n.rotacni('plast', P.pruh, n.material('plast', '#e8590c', { kov: 0.1, drsnost: 0.5 }), { rez: true, dilku: 112, cela: false });

	// ── 8 vnitřní skříň: horní a dolní půlka se od sebe rozestoupí ──
	const skrinM = n.material('skrin', '#b7c6bd', { kov: 0.7, drsnost: 0.42 });
	for (const [smer, a] of [[1, -PI / 2], [-1, PI / 2]]) {
		const g = n.skupina('skrin', { rozlozeni: [0, 0.75 * smer, 0] });
		const zadni = smer > 0 ? [a, 0] : [PI, 1.5 * PI], predni = smer > 0 ? [0, PI / 2] : [PI / 2, PI];
		n.rotacni('skrin', P.skrin, skrinM, { od: zadni[0], do: zadni[1], v: g });
		n.rotacni('skrin', P.skrin, skrinM, { od: predni[0], do: predni[1], v: g, predni: true });
		// šrouby na přírubách
		for (const [u0, vpredu] of [[zadni[0], false], [predni[0], true]]) {
			const s = new InstancedMesh(new CylinderGeometry(0.022, 0.022, 0.05, 6).rotateZ(PI / 2), skrinM, 24);
			const m = new Matrix4();
			let i = 0;
			for (const x of [0.87, 1.96, 2.49]) for (let k = 0; k < 8; k++) { const u = u0 + ((k + 0.5) * PI) / 16, r = x > 2.4 ? 1.28 : 1.3; s.setMatrixAt(i++, m.makeTranslation(x, r * Math.cos(u), r * Math.sin(u))); }
			n.pridej('skrin', s, null, { v: g, predni: vpredu });
		}
	}

	// ── otáčivé díly: každý má vlastní skupinu, všechny dostávají stejný úhel (jedna hřídel) ──
	const rotory = {};
	for (const id of ['dmychadlo', 'kompresor', 'turbina', 'hridel']) rotory[id] = n.skupina(id);

	// 2 dmychadlo
	const v = { v: rotory.dmychadlo };
	const titan = n.material('dmychadlo', '#7f93a8', { kov: 0.85, drsnost: 0.3 });
	const kuzelM = n.material('dmychadlo', '#3d4a57', { kov: 0.4, drsnost: 0.45 });
	n.rotacni('dmychadlo', P.kuzelVpredu, kuzelM, v);
	n.rotacni('dmychadlo', P.nabojDmychadla, titan, v);
	n.pridej('dmychadlo', venec({ x: -1.68, r0: 0.53, r1: 2.02, tetiva0: 0.42, tetiva1: 0.8, uhel0: 28, uhel1: 60, prohnuti: -0.07, tloustka: 0.07, pocet: 18, vysky: 10, obrys: 8 }), titan, v);
	// bílá spirála na kuželu: je na ní vidět otáčení
	const spir = { pos: [], nor: [], idx: [] };
	for (let i = 0; i <= 40; i++) {
		const k = i / 40, x = -2.76 + 0.72 * k, u = 4.2 * k;
		for (const du of [0, 0.5]) { const uu = u + du * (1 - 0.25 * k), r = mezi(P.kuzelVpredu.slice(0, 7), x, 1) + 0.012; spir.pos.push(x - 0.006, r * Math.cos(uu), r * Math.sin(uu)); spir.nor.push(-0.5, 0.86 * Math.cos(uu), 0.86 * Math.sin(uu)); }
		if (i < 40) { const q = 2 * i; spir.idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
	}
	n.pridej('dmychadlo', spir, n.material('dmychadlo', '#f8f9fa', { kov: 0, drsnost: 0.5, oboustranny: true }), v);
	n.tukaci('dmychadlo', [[-1.85, 0.5], [-1.85, 2.0], [-1.5, 2.0], [-1.5, 0.5]], v);

	// 3 kompresor
	const vk = { v: rotory.kompresor };
	const modra = n.material('kompresor', '#6aa5dd', kov);
	n.rotacni('kompresor', P.bubenKompresoru, n.material('kompresor', '#44698c', kov), vk);
	for (const [i, s] of STUPNE.entries()) n.pridej('kompresor', venec({ x: s.x, r0: s.r0 - 0.03, r1: s.r1, tetiva0: s.tetiva, tetiva1: s.tetiva, uhel0: 40, uhel1: 56, prohnuti: -0.08, tloustka: 0.09, pocet: s.pocet, vysky: 3, obrys: 5, posun: i * 0.37 }), modra, vk);
	n.tukaci('kompresor', [[-0.95, 0.4], [-0.9, 1.1], [0.72, 0.82], [0.78, 0.4]], vk);

	// 5 turbína
	const vt = { v: rotory.turbina };
	const fialova = n.material('turbina', '#a48be6', kov);
	const disk = n.material('turbina', '#6e5fa0', kov);
	n.rotacni('turbina', P.diskTurbiny1, disk, vt);
	n.rotacni('turbina', P.diskTurbiny2, disk, vt);
	for (const [x, r1, pocet] of [[2.11, 1.09, 34], [2.44, 1.12, 32]]) n.pridej('turbina', venec({ x, r0: 0.58, r1, tetiva0: 0.27, tetiva1: 0.25, uhel0: 26, uhel1: 44, prohnuti: 0.2, tloustka: 0.13, pocet, vysky: 4, obrys: 6 }), fialova, vt);
	n.tukaci('turbina', [[1.99, 0.3], [1.99, 1.08], [2.56, 1.08], [2.56, 0.3]], vt);

	// 7 hřídel s oranžovou ryskou, na které je vidět otáčení
	const vh = { v: rotory.hridel };
	n.rotacni('hridel', P.hridel, n.material('hridel', '#c5cbd1', { kov: 1, drsnost: 0.25 }), { ...vh, dilku: 40 });
	const ryska = n.material('hridel', '#e8590c', { kov: 0.1, drsnost: 0.5 });
	for (const u of [0, PI]) for (const [a, b] of [[-1.26, 0.84], [1.0, 2.58]]) n.rotacni('hridel', [[a, 0.155], [a, 0.172], [b, 0.172], [b, 0.155]], ryska, { ...vh, od: u, do: u + 0.45, cela: false });

	// ── 4 spalovací komora: vnitřní vložka zůstává celá, vnější se v řezu otevře ──
	const plech = n.material('komora', '#d9924f', { kov: 0.75, drsnost: 0.42 });
	n.rotacni('komora', P.vlozkaVnejsi, plech, { rez: true });
	n.rotacni('komora', P.vlozkaVnitrni, plech);
	const dira = n.material('komora', '#4a2a16', { kov: 0, drsnost: 1 });
	const m = new Matrix4(), osaY = new Vector3(), osaX = new Vector3(1, 0, 0), osaZ = new Vector3();
	const radialne = (x, r, u) => { osaY.set(0, Math.cos(u), Math.sin(u)); osaZ.crossVectors(osaX, osaY); return m.makeBasis(osaX, osaY, osaZ).setPosition(x, r * osaY.y, r * osaY.z); };
	for (const vpredu of [false, true]) {
		const d = new InstancedMesh(new CircleGeometry(0.032, 10).rotateX(-PI / 2), dira, 48);
		const t = new InstancedMesh(new CylinderGeometry(0.02, 0.02, 0.24, 8), plech, 8);
		let i = 0;
		for (const x of [1.26, 1.4, 1.54]) for (let k = 0; k < 16; k++) d.setMatrixAt(i++, radialne(x, 1.049, (vpredu ? 0 : PI) + ((k + 0.5) * PI) / 16));
		for (let k = 0; k < 8; k++) t.setMatrixAt(k, radialne(0.95, 1.0, (vpredu ? 0 : PI) + ((k + 0.5) * PI) / 8));
		n.pridej('komora', d, null, { predni: vpredu });
		n.pridej('komora', t, null, { predni: vpredu });
		n.pridej('komora', new TorusGeometry(1.115, 0.026, 8, 40, PI).rotateY(PI / 2).rotateX(vpredu ? PI / 2 : -PI / 2).translate(0.95, 0, 0), n.material('komora', '#b8c0c8', kov), { predni: vpredu });
	}

	// ── 6 tryska s kuželem uprostřed ──
	const tmava = n.material('tryska', '#9c8578', { kov: 0.85, drsnost: 0.4 });
	n.rotacni('tryska', P.tryska, tmava, { rez: true, dilku: 88 });
	n.rotacni('tryska', P.kuzelVzadu, tmava);
	n.pridej('tryska', venec({ x: 2.86, r0: 0.55, r1: 1.1, tetiva0: 0.2, tetiva1: 0.2, uhel0: 0, uhel1: 0, prohnuti: 0, tloustka: 0.1, pocet: 6, vysky: 1, obrys: 5, posun: 0.5 }), tmava);

	// ── plameny a jejich světlo ──
	const plamen = (r, d, barva, sytost) => {
		const p = new InstancedMesh(new SphereGeometry(1, 10, 8).scale(d, r, r).translate(d * 0.9, 0, 0), new MeshBasicMaterial({ color: barva, transparent: true, opacity: sytost, depthWrite: false }), 16);
		p.frustumCulled = false; p.renderOrder = 3;
		return n.efekt(p);
	};
	const ohen = [plamen(0.125, 0.4, '#ff8c1a', 0.75), plamen(0.07, 0.27, '#ffe066', 0.95)];
	const svetlo = n.efekt(new PointLight('#ff8c2a', 0, 4, 1.6));
	svetlo.position.set(1.45, 0.1, 1.25);

	// ── proud vzduchu: šipky, které plynou kanálem ──
	const proudy = [
		{ kanal: KANAL_STUDENY, pocet: 90, barvy: [[-5, '#74c0fc'], [6.6, '#74c0fc']] },
		{ kanal: KANAL_HORKY, pocet: 100, barvy: [[-5, '#74c0fc'], [-1, '#339af0'], [0.75, '#1864ab'], [1.0, '#1864ab'], [1.35, '#ff922b'], [2.6, '#f76707'], [6.6, '#e8590c']] },
	].map((p) => {
		const sit = n.efekt(new InstancedMesh(new ConeGeometry(0.052, 0.3, 6).rotateZ(-PI / 2), new MeshBasicMaterial({ color: '#ffffff' }), p.pocet));
		sit.frustumCulled = false;
		// tabulka poloha(čas): kde je proud rychlejší, tam jsou šipky dál od sebe
		const draha = []; let x = -5;
		while (x < 6.6) { draha.push(x); x += mezi(p.kanal, x, 3) * 0.02; }
		const sipky = Array.from({ length: p.pocet }, (_, i) => ({ faze: (i * 0.8192) % 1, uhel: ((i * 0.6711) % 1) * TAU, vrstva: 0.12 + 0.76 * ((i * 0.5497) % 1) }));
		for (let i = 0; i < p.pocet; i++) sit.setColorAt(i, new Color('#fff'));
		return { ...p, sit, draha, sipky, barvy: p.barvy.map(([bx, b]) => [bx, new Color(b)]) };
	});
	const smer = new Vector3(), nah = new Vector3(), bok = new Vector3(), barva = new Color();

	// ── síly v posledním kroku ──
	const silovka = (x0, x1, b) => {
		const g = new Group(), mat = new MeshBasicMaterial({ color: b }), s = Math.sign(x1 - x0), d = Math.abs(x1 - x0);
		const tyc = new Mesh(new CylinderGeometry(0.1, 0.1, d - 0.5, 12).rotateZ(PI / 2), mat), hrot = new Mesh(new ConeGeometry(0.26, 0.55, 16).rotateZ((-s * PI) / 2), mat);
		tyc.position.set(x0 + (s * (d - 0.5)) / 2, -2.85, 0); hrot.position.set(x1 - s * 0.27, -2.85, 0);
		g.add(tyc, hrot);
		return n.efekt(g);
	};
	const sily = [silovka(1.2, 4.2, '#d9480f'), silovka(-0.6, -3.6, '#2f9e44')];
	const jenSily = (s) => s.krok === 4 && s.rozlozeni < 0.02;
	n.popisek('akce: vzduch a plyny dozadu', [2.7, -3.45, 0], '#c2410c', jenSily);
	n.popisek('reakce: tah dopředu', [-2.1, -3.45, 0], '#237a35', jenSily);

	return function obnov(s) {
		for (const id in rotory) rotory[id].rotation.x = s.uhel;

		const slozeno = s.rozlozeni < 0.02, hori = slozeno && (s.vykon > 0.02 || s.krok >= 2);
		const zar = s.krok >= 2 ? Math.max(s.vykon, 0.8) : s.vykon;
		svetlo.intensity = hori ? 5 * zar : 0;
		ohen.forEach((p, q) => {
			p.visible = hori;
			if (hori) for (let k = 0; k < 16; k++) {
				const u = ((k + 0.5) * TAU) / 16, c = zar * (1 + 0.16 * Math.sin(s.cas * 17 + k * 2.4 + q));
				p.setMatrixAt(k, m.makeScale(c, 0.5 + 0.5 * zar, 0.5 + 0.5 * zar).setPosition(1.0, 0.785 * Math.cos(u), 0.785 * Math.sin(u)));
			}
			p.instanceMatrix.needsUpdate = true;
		});

		const tece = s.proud && popis.proudJde(s);
		for (const p of proudy) {
			p.sit.visible = tece;
			if (!tece) continue;
			p.sipky.forEach((q, i) => {
				const f = (q.faze + s.cas / (p.draha.length * 0.02)) % 1;
				const x = p.draha[Math.floor(f * (p.draha.length - 1))];
				const rr = (xx) => { const a = mezi(p.kanal, xx, 1); return a + (mezi(p.kanal, xx, 2) - a) * q.vrstva; };
				const r = rr(x), dr = (rr(x + 0.1) - rr(x - 0.1)) / 0.2, c = Math.cos(q.uhel), z = Math.sin(q.uhel);
				smer.set(1, dr * c, dr * z).normalize(); nah.set(0, c, z).addScaledVector(smer, -(smer.y * c + smer.z * z)).normalize(); bok.crossVectors(smer, nah);
				const okraj = Math.min(1, f * 12, (1 - f) * 12), delka = okraj * (0.7 + 0.16 * mezi(p.kanal, x, 3));
				m.makeBasis(smer.multiplyScalar(delka), nah.multiplyScalar(okraj), bok.multiplyScalar(okraj)).setPosition(x, r * c, r * z);
				p.sit.setMatrixAt(i, m);
				let j = 1; while (j < p.barvy.length - 1 && x > p.barvy[j][0]) j++;
				const [xa, ba] = p.barvy[j - 1], [xb, bb] = p.barvy[j];
				p.sit.setColorAt(i, barva.lerpColors(ba, bb, Math.min(1, Math.max(0, (x - xa) / (xb - xa)))));
			});
			p.sit.instanceMatrix.needsUpdate = true;
			p.sit.instanceColor.needsUpdate = true;
		}
		sily.forEach((g) => { g.visible = jenSily(s); });
	};
}

export const model = { ...popis, rychlost: 0.45, otacekNaCyklus: 1, postav };
