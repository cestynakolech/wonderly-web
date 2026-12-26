// Elektrické pole v prostoru: stavba 3D dílů a ovládání. Pole, siločáry a dráhu náboje počítá pole.js.
import { BufferGeometry, BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, TubeGeometry, CatmullRomCurve3, LineCurve3, Vector2, Vector3, Matrix4, Quaternion, Color, Raycaster, Plane } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as F from './pole.js';
import { popis, POHLED_DESEK } from './popis.js';

const CYKLUS = 9; // sekund na jednu cestu malého náboje
const SEDA = new Color('#ccd2d8'), NAHORU = new Vector3(0, 1, 0);
const barva = (id) => popis.dily.find((d) => d.id === id).barva, vec = (p) => new Vector3(...p);

function vytvor() {
	let ted = null, n = null, panel = () => {};
	// nastavení, které mění žák nebo krok; zKroku = nastavil ho krok, ne žák
	const v = { znam: 1, vRovine: false, zKroku: false, body: null, najizdi: null };
	const vRovineLi = ([x, y, z]) => [x, y, v.vRovine ? 0 : z];
	const vychozi = (id) => { v.body = F.draha(id, vRovineLi(F.POLE[id].start[v.znam]), v.znam).body; };

	function postav(nn) {
		n = nn; const materialy = [], mat = (id, b, o) => { const m = nn.material(id, b, { kov: 0, drsnost: 0.55, ...o }); materialy.push([id, m]); return m; };
		const pojmenuj = (nazev, m) => { m.name = nazev; return m; };

		// ── znaménka: čárky otočené ke kameře, aby byly čitelné z každé strany ──
		const znamenko = (q, a) => { const k = [new BoxGeometry(a, a * 0.26, 0.02)]; if (q > 0) k.push(new BoxGeometry(a * 0.26, a, 0.02)); return mergeGeometries(k); };
		const kKamere = (m, stred, polomer) => {
			const o = new Matrix4(), t = new Matrix4(), c = new Vector3(), s = new Vector3();
			m.raycast = () => {}; m.frustumCulled = false;
			m.onBeforeRender = (r, sc, kam) => { c.setFromMatrixPosition(stred.matrixWorld); s.setFromMatrixScale(stred.matrixWorld); o.lookAt(kam.position, c, kam.up); m.matrixWorld.copy(t.makeTranslation(c.x, c.y, c.z)).multiply(o).scale(s).multiply(t.makeTranslation(0, 0, polomer)); };
			return m;
		};

		// ── kuličky ──
		const kulicky = {};
		for (const [id, q] of [['plus', 1], ['minus', -1]]) {
			const g = n.skupina(id), m = mat(id, barva(id), { drsnost: 0.35 });
			pojmenuj('kulicka-' + id, n.pridej(id, new SphereGeometry(F.R, 48, 32), m, { v: g }));
			kKamere(n.pridej(id, znamenko(q, 0.46), mat(id, '#ffffff'), { v: g }), g, F.R + 0.02); kulicky[id] = g;
		}
		// ── desky se znaménky na čelní hraně i na obou plochách ──
		const { x: DX, pul, hloubka, tl } = F.DESKA;
		for (const [id, q] of [['deskaPlus', 1], ['deskaMinus', -1]]) {
			const x = -q * (DX + tl / 2), bily = mat(id, '#ffffff'), a = 0.3, kusy = [];
			pojmenuj(id, n.pridej(id, new BoxGeometry(tl, 2 * pul, 2 * hloubka).translate(x, 0, 0), mat(id, barva(id))));
			for (const y of [-1.5, 0, 1.5]) {
				kusy.push(znamenko(q, 0.2).translate(x, y, hloubka)); // čelní hrana
				for (const z of [-1.3, 0, 1.3]) for (const s of [-1, 1]) kusy.push(znamenko(q, a).rotateY(Math.PI / 2).translate(x + (s * tl) / 2, y + (s * -q < 0 ? 0 : 0.35), z + (s * -q < 0 ? 0 : 0.22))); // uvnitř mimo siločáry
			}
			n.pridej(id, mergeGeometries(kusy), bily).raycast = () => {};
		}

		// ── siločáry: zvlášť ty v rovině a ostatní ──
		const cary = {}, carM = mat('silocary', barva('silocary'));
		for (const id of Object.keys(F.POLE)) {
			const kusy = { rovina: [], prostor: [] };
			for (const { body, vRovine } of F.silocary(id)) {
				const kam = kusy[vRovine ? 'rovina' : 'prostor'], rovna = body.length === 2;
				const krivka = rovna ? new LineCurve3(vec(body[0]), vec(body[1])) : new CatmullRomCurve3(body.filter((_, i) => i % 5 === 0 || i === body.length - 1).map(vec));
				kam.push(new TubeGeometry(krivka, rovna ? 1 : 60, 0.022, 8));
				for (const t of id === 'dve' && body.length > 150 ? [0.25, 0.75] : [id === 'kladna' ? 0.55 : id === 'zaporna' ? 0.45 : 0.5]) { // šipka po směru pole
					const p = F.naDraze(body, t); kam.push(new ConeGeometry(0.085, 0.24, 14).applyQuaternion(new Quaternion().setFromUnitVectors(NAHORU, vec(F.smer(id, p)))).translate(...p));
				}
			}
			const g = n.skupina('silocary'); cary[id] = { g };
			for (const k of ['rovina', 'prostor']) { const m = pojmenuj(`silocary-${id}-${k}`, n.pridej('silocary', mergeGeometries(kusy[k].map((x) => { x.deleteAttribute('uv'); return x; })), carM, { v: g })); m.raycast = () => {}; cary[id][k] = m; } // klepnutí na čáru patří poli za ní
		}

		// ── malý náboj a šipka síly ──
		const naboj = n.skupina('naboj'), tmavy = mat('naboj', '#2b2a26');
		pojmenuj('naboj', n.pridej('naboj', new SphereGeometry(F.RN, 32, 20), mat('naboj', barva('naboj'), { drsnost: 0.4 }), { v: naboj }));
		const znak = { 1: kKamere(n.pridej('naboj', znamenko(1, 0.24), tmavy, { v: naboj }), naboj, F.RN + 0.015), '-1': kKamere(n.pridej('naboj', znamenko(-1, 0.24), tmavy, { v: naboj }), naboj, F.RN + 0.015) };
		const sila = n.skupina('sila'), silaM = mat('sila', barva('sila'));
		const drik = pojmenuj('sila-drik', n.pridej('sila', new CylinderGeometry(0.055, 0.055, 1, 16).translate(0, 0.5, 0), silaM, { v: sila })), hrot = pojmenuj('sila-hrot', n.pridej('sila', new ConeGeometry(0.15, 1, 20).translate(0, -0.5, 0), silaM, { v: sila }));

		let varianta = null, krok = -1;
		return function obnov(s) {
			if (s.bezi) s.vykon = 1; // náboj jede pořád stejně rychle, i hned po Spustit a po probuzení; pomalý rozjezd jádra by pohyb o vteřinu zdržel
			ted = s; const id = s.varianta, k = popis.kroky[s.krok], zrusenKrok = krok >= 0 && s.krok < 0;
			if (s.krok !== krok) { // začal krok, nebo skončil
				krok = s.krok; v.najizdi = null;
				if (k) { v.znam = k.znam; v.vRovine = k.vRovine; v.zKroku = true; varianta = id; vychozi(id); if (!s.omezeny) v.najizdi = Math.ceil(s.cykly - 1e-6); }
			}
			if (varianta !== id) { // žák přepnul obrázek: začíná se znovu, nastavení z přerušeného kroku neplatí
				varianta = id; if (v.zKroku) { v.znam = 1; v.vRovine = false; v.zKroku = false; }
				vychozi(id); s.cykly = s.faze = s.uhel = 0;
				if (zrusenKrok) { n.zrusKrok(); n.zmena(); } // jádro by nechalo svítit díly přerušeného kroku
			}
			if (v.najizdi !== null && s.cykly >= v.najizdi - 1e-6) v.najizdi = null;
			for (const [d, m] of materialy) if (s.vybrane.length && !s.vybrane.includes(d)) m.color.copy(m.userData.barva).lerp(SEDA, d === 'silocary' ? 0.15 : 0.2); // jádro šedí silněji, siločáry by zmizely

			kulicky.plus.position.x = id === 'dve' ? -F.D : 0; kulicky.minus.position.x = id === 'dve' ? F.D : 0;
			for (const [j, c] of Object.entries(cary)) { c.g.visible = j === id; c.prostor.visible = !v.vRovine; }

			const { t, velikost } = F.dej(s.faze), p = F.naDraze(v.body, t), f = F.sila(id, p, v.znam), d = Math.hypot(...f), L = d * F.POLE[id].meritko;
			const videt = v.najizdi === null && velikost > 0.001, smer = vec(f).normalize();
			naboj.visible = videt; naboj.position.set(...p); naboj.scale.setScalar(Math.max(0.001, velikost)); znak[1].visible = v.znam > 0; znak[-1].visible = v.znam < 0;
			sila.visible = videt && velikost === 1; // šipka jen u celého náboje; délka je přímo úměrná síle
			sila.position.set(...p).addScaledVector(smer, F.RN); sila.quaternion.setFromUnitVectors(NAHORU, smer);
			const h = Math.min(0.3, L * 0.6); drik.scale.y = L - h * 0.9; hrot.position.y = L; hrot.scale.set(Math.min(1, h / 0.22), h, Math.min(1, h / 0.22));
			panel();
		};
	}

	/** Přesune malý náboj, děj pokračuje z nového místa; rozběhnutý krok zruší. */
	function presun(p) { n.zrusKrok(); v.najizdi = null; v.zKroku = false; const d = F.draha(ted.varianta, vRovineLi(p), v.znam); v.body = d.body; ted.cykly = ted.faze = F.fazeMista(d.t0); n.zmena(); }
	const kdeJe = () => F.naDraze(v.body, F.dej(ted.faze).t);

	function pripoj({ koren, scena }) {
		const $$ = (q) => [...koren.querySelectorAll(q)], platno = koren.querySelector('canvas');
		panel = () => { for (const b of $$('[data-znam]')) { const x = String(Number(b.dataset.znam) === v.znam); if (b.getAttribute('aria-pressed') !== x) b.setAttribute('aria-pressed', x); } for (const b of $$('[data-cary]')) { const x = String((b.dataset.cary === 'rovina') === v.vRovine); if (b.getAttribute('aria-pressed') !== x) b.setAttribute('aria-pressed', x); } };
		koren.addEventListener('click', (e) => { if (e.target.closest('[data-varianta]')) scena.vychozi(); }); // klepnutí do pole není natočení: každý obrázek začíná svým pohledem
		koren.addEventListener('click', (e) => {
			const b = e.target.closest('[data-znam], [data-cary]'); if (!b) return;
			const p = kdeJe();
			if (b.dataset.znam) { if (Number(b.dataset.znam) === v.znam) return; v.znam = Number(b.dataset.znam); } else { if ((b.dataset.cary === 'rovina') === v.vRovine) return; v.vRovine = b.dataset.cary === 'rovina'; }
			presun(p);
		});
		// krátké klepnutí mimo díly přesune náboj; stejná pravidla jako výběr dílu v jádru
		const paprsek = new Raycaster(), bod = new Vector3(), pohled = new Vector3(), rovina = new Plane(); let dole = null, prstu = 0;
		platno.addEventListener('pointerdown', (e) => { prstu++; dole = prstu === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; });
		platno.addEventListener('pointercancel', () => { prstu = Math.max(0, prstu - 1); dole = null; });
		platno.addEventListener('pointerup', (e) => {
			prstu = Math.max(0, prstu - 1);
			if (!dole || Math.hypot(e.clientX - dole.x, e.clientY - dole.y) > (e.pointerType === 'mouse' ? 5 : 10) || e.timeStamp - dole.t > 600) return;
			const r = platno.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
			if (scena.dilNa(x, y)) return;
			paprsek.setFromCamera(new Vector2((x / r.width) * 2 - 1, 1 - (y / r.height) * 2), scena.kamera);
			// hloubka: rovina siločar, jinak rovina středem modelu kolmá k pohledu
			scena.kamera.getWorldDirection(pohled); if (v.vRovine && Math.abs(pohled.z) > 0.2) pohled.set(0, 0, 1);
			if (paprsek.ray.intersectPlane(rovina.set(pohled, 0), bod)) presun(bod.toArray());
		});
		panel();
	}
	const X = F.DESKA.x + F.DESKA.tl, jedna = [[-2.6, -2.75, -0.3], [2.6, 2.75, 0.3]];
	const ZABER = { kladna: jedna, zaporna: jedna, dve: [[-3.9, -2.4, -0.6], [3.9, 2.4, 0.6]], desky: [[-X, -F.DESKA.pul, -F.DESKA.hloubka], [X, F.DESKA.pul, F.DESKA.hloubka]] };
	return { ...popis, postav, pripoj, get pohled() { return ted?.varianta === 'desky' ? POHLED_DESEK : popis.pohled; }, rychlost: 1 / CYKLUS, zaber: () => ZABER[ted?.varianta ?? popis.vychoziVarianta], ep: { v, F, kdeJe } }; // ep = pro zkoušky
}
export const model = vytvor();
