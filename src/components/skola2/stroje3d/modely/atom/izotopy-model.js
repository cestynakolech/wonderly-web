// Nastavení „izotopy“: stavba 3D dílů a kreslení. Polohy a počty počítá izotopy.js.
import { Mesh, SphereGeometry, TorusGeometry, BackSide } from 'three';
import * as F from './izotopy.js';
import { kulicky } from './kulicky.js';
import { popis, oziv, HORNI } from './izotopy-popis.js';

function postav(n, st) {
	const K = kulicky(n, { protony: F.R_NUKLEON, neutrony: F.R_NUKLEON, elektrony: F.R_ELEKTRON }), jadro = (st.jadro = F.vytvorJadro(st.neutronu));
	// ── dnešní model: jádro ze shluku protonů a neutronů, kolem něj obal ──
	const stale = F.nukleony.map((q) => ({ q, g: K.castice(q.proton ? 'protony' : 'neutrony', q.misto) })), navic = F.NAVIC.map((m) => K.castice('neutrony', m));
	const mlha = K.material('obal', '#3f8fd0', 1), koule = new SphereGeometry(F.R_OBAL, 64, 40); mlha.side = BackSide; // kreslí se jen zadní polovina, aby přes ni částice neměnily barvu
	n.pridej('obal', new Mesh(koule, mlha), null).raycast = () => {}; n.tukaci('obal', koule);
	const elektrony = Array.from({ length: F.ELEKTRONU }, () => K.castice('elektrony'));
	// ── starší modely ──
	const pudink = K.material('hmota', '#e8590c', 1), kouleHmoty = new SphereGeometry(F.R_HMOTA, 64, 40), povrch = K.material('hmota', '#ffa8a8', 0.6); pudink.side = BackSide;
	for (const m of [pudink, povrch]) n.pridej('hmota', new Mesh(kouleHmoty, m), null).raycast = () => {};
	n.tukaci('hmota', kouleHmoty);
	const male = n.skupina('jadro'); n.pridej('jadro', new Mesh(new SphereGeometry(F.R_MALE, 36, 24), K.material('jadro', '#c92a2a')), null, { v: male }).name = 'male-jadro'; K.znamenko('jadro', true, F.R_MALE, male);
	const slupka = K.material('drahy', '#e67700', 0.8);
	for (const d of F.DRAHY_BOHR) { const g = new TorusGeometry(d.r, 0.045, 12, 120).rotateX(Math.PI / 2 - F.NAKLON); n.pridej('drahy', new Mesh(g, slupka), null).name = 'draha'; }

	// ── popisky ──
	const je = (...v) => (s) => v.includes(s.varianta), INK = '#2b2a26';
	const sipka = K.sipka(); sipka.position.set(...F.VOLNO.map((x) => x * 4.1)).add({ x: 0.25, y: -0.75, z: 0 });
	n.popisek('jádro', [0, -F.VNEJSEK_JADRA - 0.2, 0], INK, (s) => s.varianta === 'dnes' && jadro.roztazeni === 0);
	n.popisek('obal', [-2.75, 2.75, 0], INK, je('dnes'));
	for (const A in HORNI) n.popisek(`uhlík ${A}`, [0, F.R_OBAL + 0.62, 0], INK, (s) => s.varianta === 'dnes' && F.PROTONU + jadro.uvnitr === Number(A));
	for (const [id, t] of [['thomson', 'Thomsonův model'], ['rutherford', 'Rutherfordův model'], ['bohr', 'Bohrův model']]) n.popisek(t, [0, F.R_OBAL + 0.62, 0], INK, je(id));
	n.popisek('kladná hmota', [0, -F.R_HMOTA - 0.05, 0], '#a61e1e', je('thomson'));
	n.popisek('malé kladné jádro', [0, -F.R_MALE - 0.12, 0], '#a61e1e', je('rutherford'));
	n.popisek('jádro', [0, -F.R_MALE - 0.12, 0], '#a61e1e', je('bohr'));
	n.popisek('dráhy elektronů', [0, 2.35, 0], INK, je('bohr'));
	let leti = 0; const uLetu = [F.VOLNO[0] * 4.3, F.VOLNO[1] * 4.3 + 0.95, F.VOLNO[2] * 4.3];
	n.popisek('neutron přilétá', uLetu, '#c2410c', () => leti === -1); n.popisek('neutron odlétá', uLetu, '#c2410c', () => leti === 1);

	let posledniKrok = null;
	st.zmen = (o) => {
		const cil = Math.min(F.NEJVICE, Math.max(F.NEJMENE, jadro.cil + o)); if (cil === jadro.cil) return;
		n.zrusKrok(); jadro.roztazeni = 0; jadro.nastav(cil, n.omezeny); if (!n.omezeny) n.rozjed(); n.zmena();
	};
	return function obnov(s) {
		const dnes = s.varianta === 'dnes';
		if (s.krok >= 0 && s.vybrane !== posledniKrok) { // každý krok začíná stejně, ať se na něj klepne kdykoli
			posledniKrok = s.vybrane; const k = popis.kroky[s.krok];
			if (dnes) { jadro.nastav(k.neutronu === 6 ? 6 : k.neutronu - 1, true); jadro.nastav(k.neutronu, n.omezeny); if (s.krok === 0 && !n.omezeny) jadro.roztazeni = 1; }
		}
		if (!dnes && !jadro.klid) jadro.dokonci();
		jadro.posun(s.dt * (s.bezi ? 1 : 4)); st.neutronu = jadro.cil; // po Zastavit neutron rychle doletí, aby počet v obrazu i v panelu platil
		const m = jadro.mira; for (const { q, g } of stale) g.position.set(...q.misto.map((x) => x * m));
		navic.forEach((g, k) => { const q = F.mistoNavic(k, jadro.p[k]); g.visible = q.velikost > 0.01; g.position.set(...q.bod); g.scale.setScalar(Math.max(0.01, q.velikost)); });
		elektrony.forEach((g, i) => g.position.set(...F.elektron(s.varianta, i, s.uhel)));
		const l = jadro.let; leti = dnes && s.bezi && l ? l.kam : 0; sipka.visible = leti !== 0; if (leti) sipka.namir(F.VOLNO.map((x) => x * leti));

		K.pruhledne(mlha, s.vybrane.includes('obal') ? 0.42 : 0.26); K.pruhledne(pudink, s.vybrane.includes('hmota') ? 0.55 : 0.42); K.pruhledne(povrch, 0.24);
		K.barvy(s.vybrane); st.naZmenu?.(jadro.uvnitr, jadro.cil, s.varianta);
		return !jadro.klid;
	};
}

export function vytvorModel() {
	const st = { neutronu: F.NEJMENE }; // přežije uspání modelu
	return {
		...popis, postav: (n) => postav(n, st), rychlost: 0.11, otacekNaCyklus: 1, stav: st,
		zaber: () => [[-3.4, -3.4, -0.6], [4.9, 4, 0.6]],
		pripoj({ koren, scena }) { const p = oziv(koren, (o) => { scena.varianta('dnes'); st.zmen(o); }); st.naZmenu = p.ukaz; st.odpoj = p.uklid; scena.budik(); },
		uklid() { st.odpoj?.(); st.naZmenu = st.zmen = null; },
	};
}
