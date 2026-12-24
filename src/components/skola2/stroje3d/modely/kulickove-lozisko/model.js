// Kuličkové ložisko: stavba 3D dílů a pohyb. Rozměry a úhly jsou ve fyzika.js.
import { InstancedMesh, SphereGeometry, BoxGeometry, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, Mesh, Matrix4, Sphere, Vector3, Color, DoubleSide } from 'three';
import { TAU } from '../../jadro/tvary.js';
import * as F from './fyzika.js';
import { popis } from './popis.js';

/** Plochá oblouková šipka v rovině x, od úhlu a do b. */
function sipka(x, r, sirka, a, b, barva) {
	const s = Math.sign(b - a), pos = [], idx = [], kroku = Math.max(4, Math.ceil(Math.abs(b - a) * 12)), bod = (q, u) => pos.push(x, q * Math.cos(u), q * Math.sin(u));
	for (let i = 0; i <= kroku; i++) { const u = a + ((b - a) * i) / kroku; bod(r - sirka / 2, u); bod(r + sirka / 2, u); if (i) { const q = 2 * i; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
	const z = pos.length / 3; // hrot
	bod(r - sirka * 1.15, b); bod(r + sirka * 1.15, b); bod(r, b + (s * sirka * 2) / r); idx.push(z, z + 1, z + 2);
	const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx);
	return new Mesh(g, new MeshBasicMaterial({ color: barva, side: DoubleSide }));
}

function postav(n) {
	const P = F.profily(), ocel = { kov: 0.8, drsnost: 0.32 }, barevna = { kov: 0.55, drsnost: 0.42 }, znacka = { kov: 0, drsnost: 0.55 };
	const tocny = {}; for (const id of ['hridel', 'vnitrni', 'klec']) tocny[id] = n.skupina(id);

	// hřídel; značka na čele i po délce ukazuje otáčení
	const vh = { v: tocny.hridel };
	n.rotacni('hridel', P.hridel, n.material('hridel', '#c5cbd1', ocel), { ...vh, dilku: 96 });
	const oranz = n.material('hridel', '#f76707', znacka);
	n.rotacni('hridel', [[-1.112, 0], [-1.1, 0], [-1.1, 0.8], [-1.112, 0.8]], oranz, { ...vh, od: -0.13, do: 0.13, cela: false });
	for (const [a, b] of [[-1.03, -0.63], [0.63, 2.33]]) n.rotacni('hridel', [[a, 0.84], [a, 0.858], [b, 0.858], [b, 0.84]], oranz, { ...vh, od: -0.13, do: 0.13, cela: false });

	// vnitřní prstenec: stejný úhel jako hřídel
	const vv = { v: tocny.vnitrni };
	n.rotacni('vnitrni', P.vnitrni, n.material('vnitrni', '#4c8fd0', barevna), { ...vv, dilku: 144 });
	const oranz2 = n.material('vnitrni', '#f76707', znacka);
	for (const x of [-F.PUL - 0.01, F.PUL]) n.rotacni('vnitrni', [[x, 0.86], [x + 0.01, 0.86], [x + 0.01, 1.26], [x, 1.26]], oranz2, { ...vv, od: -0.08, do: 0.08, cela: false });

	// vnější prstenec a pouzdro stojí, v řezu se otevřou; tmavá značka je na nich pro srovnání
	for (const [id, barva, r0, r1] of [['vnejsi', '#8d7fc7', 1.95, 2.28], ['pouzdro', '#c98f5a', 0.9, 1.35]]) {
		n.rotacni(id, P[id], n.material(id, barva, barevna), { rez: true, dilku: 144 });
		const x = -F.PUL - 0.01, u = TAU - 0.35, w = 0.08 / r0;
		n.rotacni(id, [[x, r0], [x + 0.01, r0], [x + 0.01, r1], [x, r1]], n.material(id, '#2b2a26', znacka), { od: u - w, do: u + w, cela: false });
	}

	// klec: zadní kroužek a můstky mezi kuličkami
	const K = F.KLEC, zelena = n.material('klec', '#5fae7b', { kov: 0.1, drsnost: 0.5 }), vk = { v: tocny.klec };
	n.rotacni('klec', [[K.x1, K.r0], [K.x2, K.r0], [K.x2, K.r1], [K.x1, K.r1]], zelena, { ...vk, dilku: 96 });
	for (let k = 0; k < F.POCET; k++) {
		const u = ((k + 0.5) * TAU) / F.POCET;
		const g = new BoxGeometry(1, 1, 1, 1, 1, 4), a = g.attributes.position; // kvádr ohnutý do oblouku
		for (let i = 0; i < a.count; i++) { const r = K.r0 + (a.getY(i) + 0.5) * (K.r1 - K.r0), q = u + a.getZ(i) * 2 * K.prst; a.setXYZ(i, K.x0 + (a.getX(i) + 0.5) * (K.x1 + 0.01 - K.x0), r * Math.cos(q), r * Math.sin(q)); }
		g.computeVertexNormals();
		n.pridej('klec', g, zelena, vk);
	}

	// kuličky: ocelová část a barevný klín, oba ze stejné koule
	const KLIN = 0.95, koule = (od, delka, dil) => new SphereGeometry(F.KULICKA, dil, 24, od, delka).rotateZ(Math.PI / 2);
	const casti = [[koule(KLIN, TAU - KLIN, 34), '#e9edf1', { kov: 0.75, drsnost: 0.22 }], [koule(0, KLIN, 6), '#ffffff', znacka]].map(([g, b, v]) => {
		const sit = new InstancedMesh(g, n.material('kulicky', b, v), F.POCET);
		sit.frustumCulled = false; sit.boundingSphere = new Sphere(new Vector3(), F.OBVOD);
		return n.pridej('kulicky', sit, null);
	});
	for (let k = 0; k < F.POCET; k++) casti[1].setColorAt(k, new Color(k ? '#f76707' : '#1864ab'));

	// šipky na čele hřídele: modrá = otáčení, červená = třecí síla, která na hřídel působí
	const jede = (s) => s.rozlozeni < 0.02 && (s.vykon > 0.02 || (s.omezeny && s.krok >= 0)), kluzne = (s) => s.varianta === 'kluzne';
	const smer = n.efekt(sipka(-1.13, 0.33, 0.1, -2, 1.7, '#1971c2'));
	const treni = { kluzne: n.efekt(sipka(-1.13, 0.67, 0.12, 1.9, -1.5, '#c92a2a')), lozisko: n.efekt(sipka(-1.13, 0.67, 0.12, 0.25, -0.15, '#c92a2a')) };
	n.popisek('smykové tření: větší třecí síla', [-1.1, -2.6, 0], '#c92a2a', (s) => jede(s) && kluzne(s));
	n.popisek('valivé tření: menší třecí síla', [-1.1, -2.6, 0], '#c92a2a', (s) => jede(s) && !kluzne(s));

	// zahřátí smýkajících se ploch: záře kolem dotyku hřídele s pouzdrem
	const zare = [[0.03, 0.75], [0.1, 0.4], [0.2, 0.2]].map(([w, o]) => {
		const pos = [], idx = [], x = -F.PUL - 0.004 - w * 0.01;
		for (let i = 0; i <= 96; i++) { const u = Math.PI + (i * TAU) / 96; for (const r of [F.HRIDEL, F.HRIDEL + w]) pos.push(x, r * Math.cos(u), r * Math.sin(u)); if (i) { const q = 2 * i; idx.push(q - 2, q, q - 1, q - 1, q, q + 1); } }
		const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx);
		const z = n.efekt(new Mesh(g, new MeshBasicMaterial({ color: '#ff5a1f', transparent: true, opacity: o, depthWrite: false, side: DoubleSide }))); z.userData.sytost = o; z.userData.bodu = idx.length; // první polovina = zadní půlka, ta v řezu zůstává
		return z;
	});

	const m = new Matrix4(), posun = new Matrix4();
	return model.obnov = function obnov(s) { // model.obnov čte zkouška fyziky
		tocny.hridel.rotation.x = tocny.vnitrni.rotation.x = s.uhel;
		tocny.klec.rotation.x = F.uhelKlece(s.uhel);
		for (let k = 0; k < F.POCET; k++) {
			const a = F.polohaKulicky(k, s.uhel);
			m.makeRotationX(F.uhelKulicky(k, s.uhel)).premultiply(posun.makeTranslation(0, F.ROZTEC * Math.cos(a), F.ROZTEC * Math.sin(a)));
			for (const c of casti) c.setMatrixAt(k, m);
		}
		for (const c of casti) c.instanceMatrix.needsUpdate = true;
		casti[1].material.emissiveIntensity = 0; // značky si při výběru nechají svou barvu

		smer.visible = jede(s);
		for (const v in treni) treni[v].visible = jede(s) && s.varianta === v;
		for (const z of zare) { const sila = s.omezeny && s.krok === 1 ? 1 : s.vykon; z.visible = jede(s) && kluzne(s); z.material.opacity = z.userData.sytost * sila; z.geometry.setDrawRange(0, s.rez ? z.userData.bodu / 2 : Infinity); }
	};
}

export const model = { ...popis, rychlost: 0.28, otacekNaCyklus: 1, postav };
