// Vlna a ladička: kreslení a ovládání. Výpočty jsou ve vlna.js, texty v popis.js.
import { InstancedMesh, Mesh, Group, SphereGeometry, CylinderGeometry, BoxGeometry, ConeGeometry, TorusGeometry, TubeGeometry, Curve, MeshBasicMaterial, Matrix4, Vector3, Quaternion, Color, Sphere } from 'three';
import { popisPro } from './popis.js';
import { TAU, ZAVAZI, SVETY, TONY, MISTO, Zavazi, Vlna, casticePodelne, casticeVzduchu } from './vlna.js';

const RIDKE = new Color('#b9dcf7'), HUSTE = new Color('#0a3f8f'), CERV = '#c92a2a', INK = '#2b2a26';
const Y0 = -0.75; // střed závaží v rovnovážné poloze
const X0 = -6; // levý konec lana a řady částic
const osaY = new Vector3(0, 1, 0);

export function modelPro(nastaveni = 'zvuk') {
	const popis = popisPro(nastaveni), zvuk = nastaveni === 'zvuk';
	// ── děj: co se právě hraje ──
	const D = {
		varianta: popis.vychoziVarianta, ton: 1, zavazi: new Zavazi(), vlna: new Vlna(zvuk ? SVETY.vzduch : SVETY.pricne),
		cil: null, znacka: null, // cil = kde se má obraz sám zastavit; znacka = popisky zastaveného obrazu
		stoji: false, jelo: false,
	};
	const svet = () => (zvuk ? TONY[D.ton] : SVETY[D.varianta]), jeZavazi = () => D.varianta === 'zavazi';

	/** Nový začátek: všechno je v klidu. */
	function odZacatku() { D.cil = D.znacka = null; D.stoji = false; D.zavazi.klid(true); D.vlna.vycisti(); D.jelo = false; }
	function zacniKrok(k, s) {
		const q = k.stav, zmenaVarianty = D.varianta !== s.varianta, jinyTon = zvuk && q.ton !== D.ton;
		D.varianta = s.varianta; if (zvuk) D.ton = s.rychlost = q.ton;
		D.cil = D.znacka = null; D.stoji = false; s.bezi = false;
		if (zmenaVarianty) { D.zavazi.klid(true); D.vlna.vycisti(); }
		if (q.jak === 'klid') { D.zavazi.klid(s.omezeny); D.cil = { klid: true }; }
		else if (q.jak === 'kmit' || q.jak === 'kmita') {
			// amplituda navazuje na dolní krajní polohu, ve které skončil kmit
			const dole = D.zavazi.kmita && !D.zavazi.tlumi && D.zavazi.prejezd >= 1 && Math.abs(D.zavazi.y + ZAVAZI.A) < 1e-6;
			D.zavazi.pust(!!q.tlumi); if (dole || s.omezeny) D.zavazi.prejezd = 1;
			if (q.doT) { D.cil = { doT: q.doT, tempo: q.tempo, znacka: q.znacka }; if (s.omezeny) { D.zavazi.t = q.doT; D.cil = null; D.znacka = q.znacka ?? null; } } else s.bezi = !s.omezeny;
		} else {
			const { f, A } = svet();
			if (s.omezeny) { D.vlna.ustal(f, A, q.faze ? 3 + q.faze : 2.75); D.stoji = true; D.znacka = q.znacka ?? (q.jak === 'drz' ? 'hustota' : null); return; }
			if (q.jak === 'zacatek') D.vlna.vycisti();
			else if (!D.vlna.ustalena && !(jinyTon && D.vlna.a > 0)) D.vlna.ustal(f, A, 2);
			if (q.jak === 'drz') D.cil = { faze: q.faze, znacka: q.znacka ?? 'hustota' }; else s.bezi = true;
		}
	}
	/** Posune děj o čas dt; vrátí true, když se model ještě hýbe. */
	function jed(s, dt) {
		if (s.bezi && (D.znacka || D.stoji)) { D.znacka = null; D.stoji = false; }
		if (jeZavazi()) {
			const z = D.zavazi;
			if (s.bezi && !D.jelo && !z.kmita) z.pust();
			D.jelo = s.bezi;
			if (!s.bezi && !D.cil) return false;
			const hotovo = z.jed(dt, D.cil?.doT, s.bezi ? 1 : D.cil?.tempo);
			if (hotovo) { if (D.cil) { D.znacka = D.cil.znacka ?? null; D.cil = null; } s.bezi = false; }
			return !hotovo;
		}
		const { f, A } = svet(), v = D.vlna; v.nabeh = (zvuk ? SVETY.vzduch : SVETY[D.varianta]).nabeh;
		if (D.cil) { // dojet do daného okamžiku a zastavit obraz
			const zbyva = ((((D.cil.faze - v.faze) % 1) + 1) % 1) / f || 1 / f;
			if (zbyva <= dt) { v.jed(zbyva, f, A); D.znacka = D.cil.znacka; D.cil = null; D.stoji = true; return false; }
			v.jed(dt, f, A); return true;
		}
		if (D.stoji || (!s.bezi && (!zvuk || v.ticho))) return false;
		v.jed(dt, f, s.bezi ? A : 0, A); // chycená ladička utichne, vlna, která už vyšla, jde dál
		return true;
	}

	function postav(n) {
		const m = new Matrix4(), p = new Vector3(), q = new Quaternion(), mer = new Vector3(1, 1, 1), barva = new Color();
		const barvaDilu = (id) => popis.dily.find((d) => d.id === id).barva;
		const mat = (id, b = barvaDilu(id), kov = 0, drsnost = 0.5) => n.material(id, b, { kov, drsnost });
		const stale = []; // odstín částic znamená hustotu a červená je značka: výběr dílu je nepřebarví
		const box = (x, y, z, sx, sy, sz) => new BoxGeometry(sx, sy, sz).translate(x, y, z);
		const daleko = new Sphere(new Vector3(), 30);
		const hromada = (id, tvar, material, pocet) => { const h = new InstancedMesh(tvar, material, pocet); h.frustumCulled = false; h.boundingSphere = daleko; h.name = id; return n.pridej(id, h, null); };
		const efekt = (nazev, ...casti) => { const g = n.efekt(new Group()); g.add(...casti); g.name = nazev; g.visible = false; return g; };
		const plocha = (b) => new MeshBasicMaterial({ color: b });
		const CERNA = plocha(INK);
		/** Tyčka, po které označená částice kmitá; uprostřed je kroužek na klidovém místě. */
		const tycka = (id, stred, smer, delka) => {
			const g = new Group(), mt = mat(id, '#3a3936', 0, 0.8); stale.push(mt);
			n.pridej(id, new CylinderGeometry(0.035, 0.035, delka, 10), mt, { v: g });
			for (const y of [-delka / 2, delka / 2]) n.pridej(id, new CylinderGeometry(0.1, 0.1, 0.05, 16).translate(0, y, 0), mt, { v: g });
			g.position.set(...stred); g.quaternion.setFromUnitVectors(osaY, new Vector3(...smer)); n.skupina(id).add(g); return g;
		};
		const cervena = (id, r, dotyk) => { const g = n.skupina(id), mt = mat(id, '#e03131', 0, 0.4); stale.push(mt); g.name = 'cervena'; n.pridej(id, new SphereGeometry(r, 28, 18), mt, { v: g }); n.tukaci(id, new SphereGeometry(dotyk, 12, 8), { v: g }); return g; };
		const sipka = (od, ke, b, r = 0.05, obe = false) => {
			const a = new Vector3(...od), c = new Vector3(...ke), g = new Group(), d = a.distanceTo(c), h = 0.3, mt = plocha(b);
			g.add(new Mesh(new CylinderGeometry(r, r, d - h * (obe ? 2 : 1), 12).translate(0, obe ? d / 2 : (d - h) / 2, 0), mt), new Mesh(new ConeGeometry(0.14, h, 18).translate(0, d - h / 2, 0), mt));
			if (obe) g.add(new Mesh(new ConeGeometry(0.14, h, 18).rotateX(Math.PI).translate(0, h / 2, 0), mt));
			g.position.copy(a); g.quaternion.setFromUnitVectors(osaY, c.sub(a).normalize()); return g;
		};
		const obarvi = (h, i, hustota) => h.setColorAt(i, barva.copy(RIDKE).lerp(HUSTE, Math.min(1, Math.max(0, (hustota - 0.7) / 0.9))));
		const kresli = [];

		if (zvuk) {
			// ── ladičky: dvě, každá pro svůj tón; ramena se prohýbají, nejvíc na konci ──
			const kov = mat('ladicka', '#c3cbd3', 0.75, 0.3), S = SVETY.vzduch, DNO = -3.45;
			const ladicky = Object.entries(TONY).map(([ton, { pata }]) => {
				const g = n.skupina('ladicka'), stred = S.r0 - 0.14; g.name = 'ladicka-' + ton;
				const ramena = [-1, 1].map((strana) => { const t = new BoxGeometry(0.28, 0.55 - pata, 0.36, 1, 24, 1).translate(strana * stred, (0.55 + pata) / 2, 0); const r = n.pridej('ladicka', t, kov, { v: g }); r.name = 'rameno'; return { r, strana, klid: t.attributes.position.array.slice() }; });
				n.pridej('ladicka', new TorusGeometry(stred, 0.16, 14, 32, Math.PI).rotateZ(Math.PI).translate(0, pata, 0), kov, { v: g });
				n.pridej('ladicka', new CylinderGeometry(0.13, 0.13, pata - stred - DNO, 20).translate(0, (pata - stred + DNO) / 2, 0), kov, { v: g });
				n.tukaci('ladicka', box(0, (0.55 + pata) / 2, 0, 1.3, 0.8 - pata, 0.5), { v: g });
				return { ton: Number(ton), g, ramena, pata };
			});
			n.pridej('podstavec', box(0, DNO - 0.12, 0, 2.2, 0.3, 1.5), mat('podstavec', undefined, 0, 0.7));
			// ── vzduch ──
			const klid = casticeVzduchu().map(([x, y, z]) => { const r = Math.hypot(x, z); return { x: x / r, z: z / r, y, r }; });
			const koule = hromada('vzduch', new SphereGeometry(0.085, 10, 8), mat('vzduch', '#ffffff', 0, 0.55), klid.length);
			koule.userData.klid = klid; stale.push(koule.material);
			const smer = new Vector3(MISTO.vzduch[0], 0, MISTO.vzduch[2]).normalize(), rO = S.r0 + S.oznacene[0];
			tycka('castice', MISTO.vzduch, smer.toArray(), 0.95); const cerv = cervena('castice', 0.23, 0.44);
			n.popisek('označená částice', [MISTO.vzduch[0], 1.05, MISTO.vzduch[2]], CERV, (s) => D.varianta === 'vzduch' && s.vybrane.includes('castice'));
			n.popisek('zhuštění', [-(S.r0 + 3.6) * 0.56, -0.5, (S.r0 + 3.6) * 0.83], '#0a3f8f', () => D.znacka === 'hustota'); n.popisek('zředění', [(S.r0 + 2.4) * 0.8, 0.35, -(S.r0 + 2.4) * 0.6], '#1558b0', () => D.znacka === 'hustota');
			n.popisek('vakuum: žádné částice', [2.6, 0.9, 0], INK, () => D.varianta === 'vakuum');
			kresli.push(() => {
				const v = D.vlna, u0 = v.vychylka(0);
				for (const { ton, g, ramena, pata } of ladicky) {
					g.visible = ton === D.ton; if (!g.visible) continue;
					for (const { r, strana, klid: k } of ramena) { const a = r.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setX(i, k[3 * i] + strana * u0 * Math.max(0, (k[3 * i + 1] - pata) / -pata) ** 2); a.needsUpdate = true; }
				}
				if (D.varianta !== 'vzduch') return;
				klid.forEach(({ x, y, z, r }, i) => { const R = r + v.vychylka(r - S.r0); koule.setMatrixAt(i, m.makeTranslation(x * R, y, z * R)); obarvi(koule, i, v.hustota(r - S.r0)); });
				koule.instanceMatrix.needsUpdate = koule.instanceColor.needsUpdate = true;
				const R = rO + v.vychylka(S.oznacene[0]); cerv.position.set(smer.x * R, MISTO.vzduch[1], smer.z * R);
			});
		} else {
			// ── závaží na pružině ──
			const kov = mat('stojan', undefined, 0.5, 0.4), NAHORE = 2.75, A = ZAVAZI.A, HAK = 0.62, DELKA = NAHORE - Y0 - HAK; // délka pružiny v rovnovážné poloze
			n.pridej('stojan', box(-0.3, -2.75, 0, 3.6, 0.25, 1.8), kov); n.pridej('stojan', new CylinderGeometry(0.1, 0.1, 5.7, 20).translate(-1.75, 0.15, 0), kov); n.pridej('stojan', box(-0.75, NAHORE + 0.1, 0, 2.2, 0.2, 0.3), kov);
			const deska = mat('deska', undefined, 0, 0.85); n.pridej('deska', box(0.35, Y0, -0.75, 2.5, 2.7, 0.1), deska);
			const cary = [-A, 0, A].map((y) => { const c = n.pridej('deska', box(0.35, Y0 + y, -0.68, 2.5, y ? 0.05 : 0.08, 0.04), n.material('deska', y ? CERV : INK, { kov: 0, drsnost: 0.8 })); return { c, y }; });
			class Sroubovice extends Curve { getPoint(t, o = new Vector3()) { return o.set(0.3 * Math.sin(t * TAU * 11), t * DELKA, 0.3 * Math.cos(t * TAU * 11)); } }
			const pruzina = n.skupina('pruzina'); pruzina.position.y = NAHORE; pruzina.scale.y = -1; n.pridej('pruzina', new TubeGeometry(new Sroubovice(), 330, 0.05, 8), mat('pruzina', '#98a2ad', 0.6, 0.35), { v: pruzina }); n.tukaci('pruzina', new CylinderGeometry(0.38, 0.38, DELKA * 0.96, 16).translate(0, DELKA * 0.48, 0), { v: pruzina });
			const zav = n.skupina('zavazi'), mz = mat('zavazi', undefined, 0.15, 0.45); zav.name = 'zavazi';
			n.pridej('zavazi', new CylinderGeometry(0.52, 0.52, 0.8, 40), mz, { v: zav }); n.pridej('zavazi', new CylinderGeometry(0.07, 0.07, HAK - 0.4, 12).translate(0, HAK / 2 + 0.2, 0), mz, { v: zav }); n.pridej('zavazi', new CylinderGeometry(0.535, 0.535, 0.06, 40), n.material('zavazi', '#ffffff', { kov: 0, drsnost: 0.6 }), { v: zav });
			const ampl = efekt('amplituda', sipka([0.8, Y0, 0.1], [0.8, Y0 + A, 0.1], '#e03131', 0.05));
			const klidne = () => jeZavazi(), krajni = () => jeZavazi() && !D.zavazi.tlumi;
			n.popisek('rovnovážná poloha', [2.75, Y0, -0.7], INK, klidne); n.popisek('krajní poloha', [2.6, Y0 + A + 0.04, -0.7], CERV, (s) => krajni() && D.znacka !== 'amplituda'); n.popisek('krajní poloha', [2.6, Y0 - A - 0.04, -0.7], CERV, krajni); n.popisek('amplituda', [2.2, Y0 + A, 0.1], CERV, () => D.znacka === 'amplituda');

			// ── příčné vlnění: lano z částic ──
			const L = SVETY.pricne, pocet = Math.round(L.delka / L.roztec) + 1, mist = Array.from({ length: pocet }, (_, i) => i * L.roztec), modre = mist.filter((d) => d && !L.oznacene.includes(d));
			const ml = mat('lano', undefined, 0, 0.45), kulicky = hromada('lano', new SphereGeometry(0.17, 18, 12), ml, modre.length), spoje = hromada('lano', new CylinderGeometry(0.05, 0.05, 1, 8), n.material('lano', '#7fa8cc', { kov: 0, drsnost: 0.6 }), pocet - 1); spoje.name = 'spoje';
			kulicky.userData.klid = modre;
			const zdroj = n.skupina('zdroj'), mzd = mat('zdroj', undefined, 0.1, 0.45); n.pridej('zdroj', new SphereGeometry(0.3, 28, 18), mzd, { v: zdroj }); n.pridej('zdroj', new CylinderGeometry(0.12, 0.12, 0.7, 16).rotateZ(TAU / 4).translate(-0.4, 0, 0), mzd, { v: zdroj });
			n.pridej('zdroj', box(X0 - 0.85, 0, 0, 0.16, 3, 0.3), n.material('zdroj', '#8a6d3b', { kov: 0, drsnost: 0.7 }));
			for (const d of L.oznacene) tycka('castice', [X0 + d, 0, 0], [0, 1, 0], 2 * L.A + 0.9);
			const cervene = L.oznacene.map((d) => ({ d, g: cervena('castice', 0.29, 0.42) }));
			const smerP = efekt('smer', sipka([1.6, -1.95, 0], [4.6, -1.95, 0], '#e8590c', 0.06)); const vlnova = efekt('lambda', sipka([X0 + L.oznacene[0], 1.75, 0], [X0 + L.oznacene[1], 1.75, 0], '#e03131', 0.05, true));
			const jeVlna = () => !jeZavazi();
			n.popisek('směr šíření', [-0.9, -1.95, 0], '#b93c08', jeVlna); n.popisek('λ = 6 m', [X0 + (L.oznacene[0] + L.oznacene[1]) / 2, 2.5, 0], CERV, () => D.znacka === 'lambda');

			// ── podélné vlnění: deska a částice před ní ──
			const Q = SVETY.podelne, klid = casticePodelne(), rada = hromada('rada', new SphereGeometry(0.1, 10, 8), mat('rada', '#ffffff', 0, 0.55), klid.length); rada.userData.klid = klid; stale.push(rada.material);
			const pist = n.skupina('pist'), mp = mat('pist', undefined, 0.1, 0.5); n.pridej('pist', box(-0.1, 0, 0, 0.2, 2 * Q.vyska + 0.2, 2 * Q.hloubka + 0.3), mp, { v: pist }); n.pridej('pist', new CylinderGeometry(0.1, 0.1, 1, 16).rotateZ(TAU / 4).translate(-0.7, 0, 0), mp, { v: pist });
			tycka('jedna', [X0 + MISTO.podelne[0], MISTO.podelne[1], MISTO.podelne[2]], [1, 0, 0], 2 * Q.A + 0.9); const jedna = cervena('jedna', 0.26, 0.45);

			const koren = n.platno.closest('[data-m3]'), cas = koren?.querySelector('[data-zv=cas]'), kmitu = koren?.querySelector('[data-zv=kmitu]'), pis = (e, t) => { if (e && e.textContent !== t) e.textContent = t; };
			kresli.push(() => {
				const v = D.vlna, z = D.zavazi;
				ampl.visible = D.znacka === 'amplituda'; vlnova.visible = D.znacka === 'lambda'; smerP.visible = jeVlna();
				const sekund = jeZavazi() ? z.t : v.faze / svet().f; pis(cas, `Čas: ${Math.floor(sekund + 1e-6)} s`); pis(kmitu, `${jeZavazi() ? 'Počet kmitů' : 'Kmitů zdroje'}: ${jeZavazi() ? z.kmitu : Math.floor(v.faze + 1e-6)}`);
				if (D.varianta === 'zavazi') {
					zav.position.y = Y0 + z.y; pruzina.scale.y = -(NAHORE - (zav.position.y + HAK)) / DELKA; for (const { c, y } of cary) c.visible = !y || !z.tlumi;
				} else if (D.varianta === 'pricne') {
					const y = mist.map((d) => v.vychylka(d)), kde = (d) => y[Math.round(d / L.roztec)];
					modre.forEach((d, i) => kulicky.setMatrixAt(i, m.makeTranslation(X0 + d, kde(d), 0)));
					for (let i = 0; i < pocet - 1; i++) { p.set(L.roztec, y[i + 1] - y[i], 0); const l = p.length(); q.setFromUnitVectors(osaY, p.divideScalar(l)); spoje.setMatrixAt(i, m.compose(p.set(X0 + (i + 0.5) * L.roztec, (y[i] + y[i + 1]) / 2, 0), q, mer.set(1, l, 1))); }
					kulicky.instanceMatrix.needsUpdate = spoje.instanceMatrix.needsUpdate = true;
					zdroj.position.set(X0, y[0], 0); for (const { d, g } of cervene) g.position.set(X0 + d, kde(d), 0);
				} else {
					klid.forEach(([d, y, z1], i) => { rada.setMatrixAt(i, m.makeTranslation(X0 + d + v.vychylka(d), y, z1)); obarvi(rada, i, v.hustota(d)); });
					rada.instanceMatrix.needsUpdate = rada.instanceColor.needsUpdate = true;
					pist.position.x = X0 + v.vychylka(0); jedna.position.set(X0 + MISTO.podelne[0] + v.vychylka(MISTO.podelne[0]), MISTO.podelne[1], MISTO.podelne[2]);
				}
			});
		}
		return function obnov(s) {
			if (zvuk && s.rychlost !== D.ton) { D.ton = s.rychlost; if (!s.bezi) odZacatku(); }
			const dal = jed(s, s.dt || 0);
			for (const f of kresli) f();
			for (const x of stale) { x.emissiveIntensity = 0; x.color.copy(x.userData.barva); }
			return dal;
		};
	}

	/** Kroky a přepínače navazují na jádro: po jeho práci se nastaví děj modelu. */
	function pripoj({ scena }) {
		const { krok, varianta, rychlost, chod } = scena, s = scena.stav;
		scena.krok = (i) => { krok(i); zacniKrok(popis.kroky[i], s); };
		scena.varianta = (id) => { if (id === s.varianta) return; varianta(id); scena.vyber(null); D.varianta = id; odZacatku(); scena.vychozi(); };
		scena.rychlost = (r) => { if (r !== s.rychlost && s.krok >= 0) scena.vyber(null); rychlost(r); };
		// krok se zastaveným obrazem po spuštění už neplatí
		scena.chod = (b) => { if (b && s.krok >= 0 && ['klid', 'kmit', 'drz'].includes(popis.kroky[s.krok].stav.jak)) scena.vyber(null); D.cil = null; chod(b); };
	}
	const ZABER = { zavazi: [[-2.1, -2.9, -0.9], [3.1, 3, 0.9]], pricne: [[-7, -2.2, -0.4], [6.3, 2.7, 0.4]], podelne: [[-7.3, -2.2, -0.8], [6.4, 1.4, 0.9]], vzduch: [[-5.1, -3.65, -5], [5.1, 0.9, 1.2]] };
	return { ...popis, postav, pripoj, deje: D, rychlost: 0.2, zaber: () => ZABER[D.varianta] ?? ZABER.vzduch };
}
export const model = modelPro('zvuk');
