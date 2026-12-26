// Atom a jeho jádro: stavba 3D dílů a kreslení. Počty, polohy a let elektronů počítá stavba.js.
import { Mesh, SphereGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, Group, MeshBasicMaterial, Vector3, Quaternion, Color, Matrix4, BackSide } from 'three';
import * as F from './stavba.js';
import { popis } from './popis.js';
import { oziv, STAVY } from './panel.js';
import { vytvorModel as izotopy } from './izotopy-model.js';
import { vytvorModel as treni } from './treni-model.js';

const SEDA = new Color('#ccd2d8'), BARVY = { protony: '#c92a2a', neutrony: '#adb5bd', elektrony: '#1864ab' };
let R = null; // řízení právě postaveného modelu (tlačítka panelu)

function postav(n) {
	const obal = F.vytvorObal(), hladky = { kov: 0, drsnost: 0.42 };
	const mat = Object.fromEntries(Object.entries(BARVY).map(([id, b]) => [id, n.material(id, b, hladky)]));
	const bila = { protony: n.material('protony', '#ffffff', { kov: 0, drsnost: 0.9 }), elektrony: n.material('elektrony', '#ffffff', { kov: 0, drsnost: 0.9 }) };

	// znaménko leží na povrchu kuličky a vždy je otočené ke kameře
	const kam = new Vector3(), stred = new Vector3(), kv = new Quaternion(), jedna = new Vector3(), m4 = new Matrix4();
	function znamenko(id, plus, r, rodic) {
		const d = r * 1.05, s = r * 0.26, casti = plus ? [[d, s], [s, d]] : [[d, s]];
		for (const [a, b] of casti) {
			const o = n.pridej(id, new BoxGeometry(a, b, r * 0.12).translate(0, 0, r * 0.98), bila[id], { v: rodic });
			o.raycast = () => {}; o.frustumCulled = false; o.name = 'znamenko';
			o.onBeforeRender = (_r, _s, kamera) => { // kam se dívá kamera, tam se posune i znaménko
				rodic.matrixWorld.decompose(stred, kv, jedna); kam.setFromMatrixPosition(kamera.matrixWorld);
				m4.lookAt(kam, stred, kamera.up); kv.setFromRotationMatrix(m4); o.matrixWorld.compose(stred, kv, jedna);
			};
		}
	}

	// ── jádro ──
	const koule = new SphereGeometry(F.R_NUKLEON, 36, 24);
	for (const q of F.nukleony) {
		const id = q.proton ? 'protony' : 'neutrony', g = n.skupina(id); g.position.set(...q.misto);
		n.pridej(id, new Mesh(koule, mat[id]), null, { v: g }).name = q.proton ? 'proton' : 'neutron';
		if (q.proton) znamenko(id, true, F.R_NUKLEON, g);
	}
	// ── obal: průhledná koule, klepnout na ni jde jen tam, kde není nic jiného ──
	const mlha = n.material('obal', '#3f8fd0', { kov: 0, drsnost: 1 }), kouleObalu = new SphereGeometry(F.R_OBAL, 64, 40);
	const skorapka = n.pridej('obal', new Mesh(kouleObalu, mlha), null); skorapka.raycast = () => {};
	mlha.side = BackSide; // kreslí se jen zadní polovina, aby přes ni částice neměnily barvu
	 n.tukaci('obal', kouleObalu);
	// ── elektrony ──
	const kulicka = new SphereGeometry(F.R_ELEKTRON, 32, 20);
	const elektrony = obal.mista.map((m) => { const g = n.skupina('elektrony'); n.pridej('elektrony', new Mesh(kulicka, mat.elektrony), null, { v: g }).name = 'elektron'; znamenko('elektrony', false, F.R_ELEKTRON, g); return { m, g }; });
	// ── šipka letu ──
	const sipka = n.efekt(new Group()), cerna = new MeshBasicMaterial({ color: '#e8590c' }), nahoru = new Vector3(0, 1, 0), ven = new Vector3(...F.VEN); sipka.name = 'sipka'; sipka.visible = false;
	sipka.add(new Mesh(new CylinderGeometry(0.055, 0.055, 0.8, 14).translate(0, -0.2, 0), cerna), new Mesh(new ConeGeometry(0.17, 0.4, 20).translate(0, 0.4, 0), cerna));
	sipka.position.copy(ven).multiplyScalar(4.35).add(new Vector3(0, -0.62, 0));

	// ── popisky ──
	let jede = false;
	const pocet = () => obal.uvnitr;
	n.popisek('jádro', [0, -F.VNEJSEK_JADRA - 0.12, 0], '#2b2a26', () => true);
	n.popisek('obal', [-2.75, 2.75, 0], '#2b2a26', () => true);
	for (const k of [0, 1, -1]) n.popisek(STAVY[k], [0, F.R_OBAL + 0.62, 0], ['#2b2a26', '#c92a2a', '#1864ab'][k < 0 ? 2 : k], () => F.naboj(pocet()) === k);
	const uLetu = [F.VEN[0] * 4.3, F.VEN[1] * 4.3 + 0.95, F.VEN[2] * 4.3];
	n.popisek('elektron odlétá', uLetu, '#c2410c', () => jede && obal.let === 1); n.popisek('elektron přilétá', uLetu, '#c2410c', () => jede && obal.let === -1);

	let posledniKrok = null, beziMinule = false;
	R = {
		obal, naZmenu: null,
		zmen(o) { // tlačítko v panelu
			const cil = Math.min(F.NEJVICE, Math.max(F.NEJMENE, obal.cil + o)); if (cil === obal.cil) return;
			n.zrusKrok(); obal.nastav(cil, n.omezeny); if (!n.omezeny) n.rozjed(); n.zmena();
		},
	};
	return function obnov(s) {
		if (s.krok >= 0 && s.vybrane !== posledniKrok) { // každý krok začíná neutrálním atomem
			posledniKrok = s.vybrane; obal.nastav(F.NEUTRAL, true); obal.nastav(popis.kroky[s.krok].elektronu, n.omezeny);
		}
		if (s.krok >= 0 && !s.bezi && (!n.omezeny || beziMinule)) { n.zrusKrok(); n.zmena(); } // Zastavit uprostřed kroku: nesvítí krok ani jeho díly
		beziMinule = s.bezi;
		// po Zastavit letící elektron rychle doletí, aby počet v obrazu i v panelu platil
		obal.posun(s.dt * (s.bezi ? 1 : 4), s.uhel); jede = s.bezi && obal.let !== 0;
		for (const { m, g } of elektrony) { const q = obal.misto(m); g.visible = q.velikost > 0.01; g.position.set(...q.bod); g.scale.setScalar(Math.max(0.01, q.velikost)); }
		sipka.visible = jede; if (jede) sipka.quaternion.setFromUnitVectors(nahoru, obal.let > 0 ? ven : ven.clone().negate());

		if (!mlha.transparent) { mlha.transparent = true; mlha.needsUpdate = true; }
		mlha.color.copy(mlha.userData.barva); mlha.depthWrite = false; mlha.opacity = s.vybrane.includes('obal') ? 0.42 : 0.26;
		// jádro nevybrané díly silně zešedí; tady musí zůstat poznat barva, podle které se částice rozlišují
		if (s.vybrane.length) for (const id in BARVY) if (!s.vybrane.includes(id)) mat[id].color.copy(mat[id].userData.barva).lerp(SEDA, 0.25);
		mat.elektrony.emissive.set('#339af0'); mlha.emissiveIntensity = 0; // vybrané elektrony září modře, oranžová by z nich udělala fialové
		R.naZmenu?.(pocet(), obal.cil);
		return obal.let !== 0;
	};
}

export const model = {
	...popis, postav, rychlost: 0.11, otacekNaCyklus: 1,
	zaber: () => [[-3.4, -3.4, -0.6], [5, 4, 0.6]],
	pripoj({ koren, scena, karta }) {
		const p = oziv(koren, (o) => R.zmen(o)), stop = new AbortController(); R.naZmenu = p.ukaz; R.uklid = () => { p.uklid(); stop.abort(); };
		// Zastavit zruší krok hned při stisknutí. Na telefonu bývá model v tu chvíli mimo obrazovku, a tak by se na další snímek čekalo.
		koren.addEventListener('click', (e) => { if (e.target.closest('[data-akce=chod]') && !scena.stav.bezi && scena.stav.krok >= 0) { scena.vyber(null); karta(); } }, { signal: stop.signal });
		scena.budik();
	},
	uklid() { R?.uklid?.(); R = null; },
	get rizeni() { return R; }, // pro zkoušky
};

/** Další nastavení: 'izotopy' (9. ročník), 'treni' (6. ročník). */
export const modelPro = (co) => ({ izotopy, treni })[co]();
