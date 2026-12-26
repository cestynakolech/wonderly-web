// Páky v nástrojích: stavba 3D dílů a pohyb. Čísla a průběh děje počítá mechanika.js, tady se jen kreslí.
import { Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, CapsuleGeometry, ExtrudeGeometry, Shape, CatmullRomCurve3, Vector3, MeshBasicMaterial, MeshStandardMaterial, Color, Box3 } from 'three';
import * as P from './mechanika.js';
import { popisPro, KONEC_DEJE, ZEPREDU } from './popis.js';

const TAU = Math.PI * 2, N = P.NASTROJE;
const RUKA = '#1864ab', BREMENO = '#c92a2a', TMAVA = '#2b2a26', SEDA = new Color('#ccd2d8');
const VAHY = { L: N.vahy.a * N.vahy.cm, miska: -1.95, r: 0.88, dno: -3.1 }; // délka ramene, výška misky pod závěsem, poloměr misky, výška stolu
const DOBA = 2.2, DOBA_ROVNOVAHY = 4, DOBA_PLNE = 1.7; // s na jedno závaží při chodu
/** Pole, které nejde vidět, ale jde na něj klepnout. */
const POLE = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
/** Klepnutí na šipku má přednost i tam, kde je nakreslená přes jiný díl. */
const napred = (m, k) => { m.raycast = function (r, z) { const v = []; Object.getPrototypeOf(this).raycast.call(this, r, v); for (const q of v) { q.distance *= k; z.push(q); } }; return m; };
const shoda = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

function postav(n, co, st) {
	const vazeni = co === 'vahy', koren = n.platno.closest('[data-m3]'), popis = popisPro(vazeni ? 'vahy' : 'paky'), materialy = [], popisky = {}, zem = {};
	const kov = { kov: 0.65, drsnost: 0.35 }, plast = { kov: 0.05, drsnost: 0.55 }, mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; };
	const skup = (id, v) => n.skupina(id, v && { v });
	const trubka = (body, r, dilku = 48) => new TubeGeometry(new CatmullRomCurve3(body.map((b) => new Vector3(...b))), dilku, r, 14, false);
	const obrys = (body) => { const s = new Shape(); body.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
	const deska = (body, h, z) => new ExtrudeGeometry(obrys(body), { depth: h, bevelEnabled: false }).translate(0, 0, z);
	const efekt = (klic, geo, barva, x = 0, y = 0, z = 0) => { zem[klic] ??= n.efekt(new Group()); const m = new Mesh(geo, new MeshStandardMaterial({ color: barva, roughness: 0.95 })); m.position.set(x, y, z); zem[klic].add(m); return m; };
	const popisek = (klic, barva) => { const p = (popisky[klic] = { misto: [0, 0, 0], videt: false, text: '' }); let ted = ''; n.popisek('', [0, 0, 0], barva, function () { this.misto.set(...p.misto); if (p.text !== ted) this.el.textContent = ted = p.text; return p.videt; }); };
	const ukaz = (klic, text, x, y, z = 0) => Object.assign(popisky[klic], { videt: true, text, misto: [x, y, z] });

	// ── značky: šipka síly míří dolů ze své skupiny, rameno jde z počátku doprava; kreslí se přes ostatní ──
	const pres = (id, barva) => { const m = mat(id, barva, { kov: 0, drsnost: 1 }); m.depthTest = false; m.userData.znacka = true; return m; };
	const bila = new MeshBasicMaterial({ color: '#ffffff', depthTest: false });
	const vrstvy = (id, m, v, g, vetsi) => { const o = new Mesh(vetsi, bila), a = napred(n.pridej(id, g, m, { v }), 0.02); o.renderOrder = 8; a.renderOrder = 9; v.add(o); return [a, o]; };
	const sipka = (id, m, rodic) => {
		const v = skup(id, rodic), telo = (r) => new CylinderGeometry(r, r, 1, 14).translate(0, -0.5, 0), hrot = (r) => new ConeGeometry(r, 1, 20).rotateX(Math.PI).translate(0, 0.5, 0);
		const [a, o1] = vrstvy(id, m, v, telo(0.065), telo(0.1)), [b, o2] = vrstvy(id, m, v, hrot(0.18), hrot(0.24)), [bod] = vrstvy(id, m, v, new SphereGeometry(0.1, 18, 12), new SphereGeometry(0.13, 18, 12)); bod.renderOrder = 10;
		return (L, x, y, z, nahoru) => { v.visible = L > 0.03; if (!v.visible) return; const h = Math.min(0.32, 0.6 * L); v.position.set(x, y, z); v.rotation.z = nahoru ? Math.PI : 0; a.scale.y = L - h; o1.scale.y = L - h; b.scale.y = h; b.position.y = -L; o2.scale.y = h + 0.08; o2.position.y = -L - 0.045; };
	};
	const rameno = (id, m, rodic) => {
		const v = skup(id, rodic), cara = (h) => new BoxGeometry(1, h, 0.03).translate(0.5, 0, 0), [a, o] = vrstvy(id, m, v, cara(0.1), cara(0.17)), konce = [0, 1].map(() => vrstvy(id, m, v, new BoxGeometry(0.07, 0.36, 0.03), new BoxGeometry(0.13, 0.42, 0.03)));
		return (L, x, y, z, vlevo) => { v.position.set(x, y, z); v.rotation.z = vlevo ? Math.PI : 0; a.scale.x = o.scale.x = L; for (const k of konce[1]) k.position.x = L; };
	};
	/** Naznačená ruka: čtyři prsty kolem rukojeti a hřbet z vnější strany (+y) */
	const ruka = (m, rodic, r) => { const v = skup('ruce', rodic); for (let i = 0; i < 4; i++) n.pridej('ruce', new TorusGeometry(r + 0.07, 0.1, 10, 24).rotateY(TAU / 4).translate((i - 1.5) * 0.21, 0, 0), m, { v }); n.pridej('ruce', new CapsuleGeometry(0.2, 0.56, 6, 16).rotateZ(TAU / 4).scale(1, 0.8, 1.25).translate(0, r + 0.12, 0), m, { v }); return v; };

	const osaMat = mat('osa', '#9c36b5', { kov: 0.2, drsnost: 0.45 }), osa = {}, kresli = {}, casti = {};
	const m1 = !vazeni && pres('sila1', RUKA), m2 = !vazeni && pres('sila2', BREMENO), r1 = !vazeni && pres('rameno1', RUKA), r2 = !vazeni && pres('rameno2', BREMENO);
	const cast = (nastroj, id) => { const v = skup(id); (casti[nastroj] ??= []).push(v); return v; };
	const cep = (nastroj, r, delka) => { const v = cast(nastroj, 'osa'); n.pridej('osa', new CylinderGeometry(r, r, delka, 28).rotateX(TAU / 4), osaMat, { v }); return v; };
	const znackySil = (nastroj, dvojice) => ({ F1: [0, 1].slice(0, dvojice ? 2 : 1).map(() => sipka('sila1', m1, cast(nastroj, 'sila1'))), F2: [0, 1].slice(0, dvojice ? 2 : 1).map(() => sipka('sila2', m2, cast(nastroj, 'sila2'))) });

	if (!vazeni) {
		const kuze = mat('ruce', '#e0a983', { kov: 0, drsnost: 0.8 });
		// ── kleště: druhá páka je zrcadlový obraz první ──
		{
			const C = N.kleste, konec = 12 * C.cm + 0.55, paky = ['paka1', 'paka2'].map((id, j) => {
				const v = skup(id), z = j ? -1 : 1, ocel = mat(id, '#8b949c', kov), barva = mat(id, j ? '#2f9e44' : '#e0a100', plast), y = (b) => b.map(([x, q]) => [x, q * z]);
				const oblouk = Array.from({ length: 9 }, (_, i) => { const u = Math.PI + (i / 8) * 0.8; return [0.5 * Math.cos(u), 0.5 * Math.sin(u)]; });
				n.pridej(id, deska(y([[-1.75, 0], [-1.7, -0.14], [-1.05, -0.5], ...oblouk.reverse()]), 0.44, -0.22), ocel, { v });
				n.pridej(id, new CylinderGeometry(0.5, 0.5, 0.215, 40).rotateX(TAU / 4).translate(0, 0, j ? -0.11 : 0.11), ocel, { v });
				const pas = Array.from({ length: 13 }, (_, i) => 0.15 + i * 0.17), krk = [...pas.map((x) => [x, P.rukojet(x) + 0.17]), ...pas.toReversed().map((x) => [x, P.rukojet(x) - 0.17])];
				n.pridej(id, deska(y(krk), 0.2, j ? -0.21 : 0.01), ocel, { v });
				n.pridej(id, trubka(Array.from({ length: 12 }, (_, i) => { const x = 1.75 + (i / 11) * (konec - 1.75); return [x, z * P.rukojet(x), 0]; }), 0.21), barva, { v });
				for (const x of [1.75, konec]) n.pridej(id, new SphereGeometry(0.21, 16, 12).translate(x, z * P.rukojet(x), 0), barva, { v });
				return v;
			});
			cep('kleste', 0.2, 0.56);
			const med = mat('drat', '#c46a2b', kov), drat = skup('drat'), kus = skup('drat'), valec = (z0, z1) => new CylinderGeometry(P.DRAT.r, P.DRAT.r, z1 - z0, 20).rotateX(TAU / 4).translate(P.DRAT.x, 0, (z0 + z1) / 2);
			n.pridej('drat', valec(-2.4, 1.1), med, { v: drat }); n.pridej('drat', valec(0, 1.1), med, { v: kus });
			const zadek = n.pridej('drat', valec(-1.6, 0), med);
			const ruce = [0, 1].map(() => ruka(kuze, cast('kleste', 'ruce'), 0.21)), { F1, F2 } = znackySil('kleste', true), a1 = rameno('rameno1', r1, cast('kleste', 'rameno1')), a2 = rameno('rameno2', r2, cast('kleste', 'rameno2'));
			kresli.kleste = (s, sily) => {
				const k = st.kleste, d = P.kleste(k.q), X = k.a * C.cm, F = P.silaRuky('kleste', k.a) * d.podil, [hx, hy] = P.mistoRuky(X, d.beta), odstrizeny = k.q >= 4.1;
				paky[0].rotation.z = d.beta; paky[1].rotation.z = -d.beta;
				drat.visible = !odstrizeny || d.novy > 0; drat.position.z = odstrizeny ? -1.1 * (1 - d.novy) : 0; zadek.visible = odstrizeny; kus.visible = odstrizeny && d.pad < 1; kus.position.y = -3.4 * d.pad * d.pad;
				ruce.forEach((r, j) => { const z = j ? -1 : 1; r.position.set(hx, z * hy, 0); r.rotation.set(j ? Math.PI : 0, 0, z * d.beta); });
				F1.forEach((f, j) => f(sily * F * C.N, hx, (j ? -1 : 1) * (hy - 0.2), 0.25, !!j)); F2.forEach((f, j) => f(sily * C.F2 * d.podil * C.N, P.DRAT.x, (j ? 1 : -1) * 0.12, 0.25, !!j));
				a1(X, 0, 0, 0.35); a2(-P.DRAT.x, 0, 0, 0.35, true);
				if (!sily) return;
				if (k.klid) ukaz('a1', `a₁ = ${k.a} cm`, Math.min(X * 0.55, X - vedle(10)), -0.42, 0.35);
				ukaz('a2', `a₂ = ${C.a2} cm`, P.DRAT.x - vedle(9), 0, 0.35);
				if (d.podil === 1) { if (k.klid) ukaz('F1', `F₁ = ${P.silaRuky('kleste', k.a)} N`, hx + (k.a < 7 ? 0.2 : 0), hy + 0.85); ukaz('F2', `F₂ = ${C.F2} N`, P.DRAT.x + vedle(10), 2.75); }
			};
		}
		// ── kolečko: rám se otáčí kolem osy kola, náklad i ruce jsou na přímce s osou ──
		{
			const C = N.kolecko, guma = mat('kolo', '#495057', { kov: 0, drsnost: 0.9 }), rafek = mat('kolo', '#ced4da', kov), kolo = skup('kolo'), R = P.KOLO;
			n.pridej('kolo', new TorusGeometry(R - 0.14, 0.14, 14, 48), guma, { v: kolo }); n.pridej('kolo', new TorusGeometry(R - 0.29, 0.05, 10, 40), rafek, { v: kolo }); n.pridej('kolo', new CylinderGeometry(0.17, 0.17, 0.32, 24).rotateX(TAU / 4), rafek, { v: kolo });
			for (let i = 0; i < 6; i++) n.pridej('kolo', new BoxGeometry(0.07, R - 0.3, 0.07).translate(0, (R - 0.3) / 2, 0).rotateZ((i / 6) * TAU), rafek, { v: kolo });
			cep('kolecko', 0.11, 0.86);
			const ram = skup('ram'), drevo = mat('ram', '#a0673a', { kov: 0, drsnost: 0.8 }), nohy = mat('ram', '#6c757d', kov), konec = 150 * C.cm + 0.5;
			for (const z of [-1, 1]) { n.pridej('ram', trubka([[0, 0, z * 0.32], [0.45, 0, z * 0.42], [0.95, 0, z * 0.8], [1.5, 0, z * 0.84], [4, 0, z * 0.84], [konec, 0, z * 0.84]], 0.1, 70), drevo, { v: ram }); n.pridej('ram', new CylinderGeometry(0.06, 0.06, R, 14).translate(3.45, -R / 2, z * 0.84), nohy, { v: ram }); }
			n.pridej('ram', new CylinderGeometry(0.06, 0.06, 1.68, 14).rotateX(TAU / 4).translate(3.45, -0.45, 0), nohy, { v: ram });
			const korba = skup('korba'), plech = mat('korba', '#4f7f5b', { kov: 0.3, drsnost: 0.5, oboustranny: true }), q = Math.SQRT2, trychtyr = (h, d, v, y) => new CylinderGeometry(h * q, d * q, v, 4, 1, true).rotateY(TAU / 8).scale(1, 1, 0.7).translate(40 * C.cm, y, 0);
			n.pridej('korba', trychtyr(1.05, 0.78, 0.85, -0.075).toNonIndexed(), plech, { v: korba }).geometry.computeVertexNormals(); n.pridej('korba', new BoxGeometry(1.56, 0.04, 1.09).translate(2, -0.5, 0), plech, { v: korba });
			const naklad = skup('naklad'), cihla = ['#b5533c', '#c4674c', '#a5452f'].map((b) => mat('naklad', b, { kov: 0, drsnost: 0.9 }));
			for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < 2; z++) n.pridej('naklad', new BoxGeometry(0.49, 0.25, 0.49).translate(2 + (x - 1) * 0.51, (y - 1) * 0.27, (z - 0.5) * 0.51), cihla[(x + y + z) % 3], { v: naklad });
			const ruce = [0, 1].map(() => ruka(kuze, cast('kolecko', 'ruce'), 0.1)), { F1: [F1], F2: [F2] } = znackySil('kolecko', false), a1 = rameno('rameno1', r1, cast('kolecko', 'rameno1')), a2 = rameno('rameno2', r2, cast('kolecko', 'rameno2'));
			const svisla = (id, m) => { const v = cast('kolecko', id), c = n.pridej(id, new BoxGeometry(0.035, 1, 0.02).translate(0, 0.5, 0), m, { v }); c.renderOrder = 7; return (x, y0, y1) => { v.position.set(x, y0, 0.84); c.scale.y = y1 - y0; }; };
			const s0 = svisla('rameno1', r1), s1 = svisla('rameno1', r1), s2 = svisla('rameno2', r2);
			// cesta: pruhy na zemi ujíždějí dozadu, když kolečko jede dopředu (doleva)
			const X0 = -1.5, X1 = 8.3, pruhu = 7, krokP = (X1 - X0) / pruhu; efekt('kolecko', new BoxGeometry(X1 - X0, 0.12, 2.6), '#cdb892', (X0 + X1) / 2, -R - 0.06, 0);
			const pruhy = Array.from({ length: pruhu }, () => efekt('kolecko', new BoxGeometry(0.3, 0.02, 2.4), '#a88f63', 0, -R + 0.005, 0));
			kresli.kolecko = (s, sily) => {
				const k = st.kolecko, d = P.kolecko(k.q), X = k.a * C.cm, F = P.silaRuky('kolecko', k.a) * d.podil, c = Math.cos(d.uhel), sn = Math.sin(d.uhel), B = C.a2 * C.cm;
				for (const g of [ram, korba, naklad]) g.rotation.z = d.uhel;
				kolo.rotation.z = k.draha / R; pruhy.forEach((p, i) => { p.position.x = X0 + 0.15 + (((i * krokP + k.draha) % (X1 - X0)) / (X1 - X0)) * (X1 - X0 - 0.3); });
				ruce.forEach((r, j) => { r.position.set(X * c, X * sn, j ? -0.84 : 0.84); r.rotation.set(Math.PI, 0, d.uhel); });
				F1(sily * F * C.N, X * c, X * sn + 0.1, 0.9, true); F2(sily * C.F2 * C.N, B * c, B * sn, 0.9);
				a1(X * c, 0, 2.25, 0.84); a2(B * c, 0, 1.4, 0.84); s0(0, 0, 2.25); s1(X * c, X * sn, 2.25); s2(B * c, B * sn, 1.4);
				if (!sily) return;
				if (k.klid) ukaz('a1', `a₁ = ${k.a} cm`, X * 0.62, 2.65, 0.84);
				ukaz('a2', `a₂ = ${C.a2} cm`, 1.05, 1.82, 0.84); ukaz('F2', `F₂ = ${C.F2} N`, B * c + vedle(10), -1.95, 0.84);
				if (d.podil === 1 && k.klid) ukaz('F1', `F₁ = ${P.silaRuky('kolecko', k.a)} N`, X * c + (k.a > 105 ? -1 : 1) * vedle(10), X * sn + 0.75, 0.84);
			};
		}
	}
	// ── váhy: vahadlo s osou uprostřed, misky visí vždy svisle ──
	{
		const { L, miska, r, dno } = VAHY, mosaz = { kov: 0.55, drsnost: 0.35 }, vahadlo = skup('vahadlo'), zlata = mat('vahadlo', '#c9a227', mosaz), sm = mat('stojan', '#868e96', { kov: 0.4, drsnost: 0.45 }), stojan = skup('stojan');
		n.pridej('vahadlo', deska([[-L - 0.12, 0.08], [0, 0.26], [L + 0.12, 0.08], [L + 0.12, -0.08], [0, -0.2], [-L - 0.12, -0.08]], 0.16, -0.08), zlata, { v: vahadlo });
		n.pridej('vahadlo', new ConeGeometry(0.06, 0.95, 12).rotateX(Math.PI).translate(0, -0.6, 0.16), zlata, { v: vahadlo }); // jazýček
		n.pridej('stojan', new CylinderGeometry(0.1, 0.14, -dno, 24).translate(0, dno / 2, -0.24), sm, { v: stojan }); n.pridej('stojan', new BoxGeometry(2.6, 0.18, 1.5).translate(0, dno + 0.09, -0.1), sm, { v: stojan });
		n.pridej('stojan', new BoxGeometry(0.7, 0.05, 0.05).translate(0, -1.12, 0.02), sm, { v: stojan }); n.pridej('stojan', new BoxGeometry(0.05, 0.16, 0.05).translate(0, -1.2, 0.06), sm, { v: stojan }); n.pridej('stojan', new BoxGeometry(0.12, 0.12, 0.3).translate(0, -1.12, -0.1), sm, { v: stojan });
		cep('vahy', 0.13, 0.62);
		const stribro = mat('misky', '#adb5bd', { ...kov, oboustranny: true }), misky = [-1, 1].map(() => { const v = skup('misky');
			n.pridej('misky', new SphereGeometry(r * 1.25, 40, 10, 0, TAU, Math.PI - 0.93, 0.93).scale(1, 0.5, 1).translate(0, miska + 0.37, 0), stribro, { v }); n.pridej('misky', new TorusGeometry(r * 1.0, 0.035, 8, 48).rotateX(TAU / 4).translate(0, miska + 0.04, 0), stribro, { v });
			n.pridej('misky', new CylinderGeometry(r * 0.97, r * 0.97, 0.03, 40).translate(0, miska - 0.005, 0), stribro, { v });
			for (let i = 0; i < 3; i++) { const u = (i / 3) * TAU + TAU / 12, b = [r * Math.cos(u), miska + 0.04, r * Math.sin(u)]; n.pridej('misky', trubka([[0, 0, 0], b.map((x) => x / 2), b], 0.018, 4), stribro, { v }); }
			return v; });
		const naMisce = miska + 0.01, teleso = skup('teleso'), zavazi = skup('zavazi'), zm = mat('zavazi', '#d0a72c', mosaz);
		if (vazeni) { n.pridej('teleso', new SphereGeometry(0.43, 36, 24).scale(1, 0.84, 1).translate(0, 0.36, 0), mat('teleso', '#f08c00', { kov: 0, drsnost: 0.7 }), { v: teleso }); n.pridej('teleso', new CylinderGeometry(0.025, 0.035, 0.12, 8).translate(0, 0.75, 0), mat('teleso', '#5c7a29', plast), { v: teleso }); n.pridej('teleso', new SphereGeometry(0.17, 16, 10).scale(1, 0.12, 0.5).translate(0.17, 0.78, 0), mat('teleso', '#5c9a2e', plast), { v: teleso }); }
		else n.pridej('teleso', new BoxGeometry(0.72, 0.72, 0.72).translate(0, 0.36, 0), mat('teleso', '#3b7f8c', plast), { v: teleso });
		// místa na misce: závaží mají každé své, takže se nikdy nepřekrývají
		const tvary = vazeni ? [[50, -0.36, -0.05, 0.27, 0.62], [20, 0.2, -0.36, 0.21, 0.5], [10, 0.5, 0.1, 0.17, 0.38], [5, 0.12, 0.2, 0.14, 0.3], [2, -0.12, 0.55, 0.115, 0.23], [1, 0.3, 0.5, 0.095, 0.18]] : [[100, -0.02, 0.5, 0.2, 0.42], [100, -0.5, 0.12, 0.2, 0.42], [100, 0.48, 0.12, 0.2, 0.42], [100, -0.28, -0.42, 0.2, 0.42], [100, 0.3, -0.42, 0.2, 0.42]];
		const kusy = tvary.map(([g, x, z, R, h]) => { const v = skup('zavazi', zavazi); n.pridej('zavazi', new CylinderGeometry(R, R, h, 28).translate(0, h / 2, 0), zm, { v }); n.pridej('zavazi', new CylinderGeometry(R * 0.32, R * 0.32, R * 0.6, 16).translate(0, h + R * 0.25, 0), zm, { v }); n.pridej('zavazi', new SphereGeometry(R * 0.5, 18, 12).translate(0, h + R * 0.8, 0), zm, { v }); return { g, x, z, v }; });
		efekt('vahy', new BoxGeometry(8.2, 0.14, 2.6), '#d9bd94', 0, dno - 0.07, 0);
		const zn = !vazeni && { ...znackySil('vahy', false), a1: rameno('rameno1', r1, cast('vahy', 'rameno1')), a2: rameno('rameno2', r2, cast('vahy', 'rameno2')) }, otoc = zn && ['rameno1', 'rameno2'].map((id) => casti.vahy.find((v) => v.children.length && v.children[0].children.some((m) => m.userData.dil === id)));
		kresli.vahy = (s, sily) => {
			const k = st.vahy, u = k.nak, c = Math.cos(u), sn = Math.sin(u), Y = L * sn, let_ = (p) => (1 - p) * (1 - p);
			vahadlo.rotation.z = u; misky[0].position.set(-L * c, -Y, 0); misky[1].position.set(L * c, Y, 0);
			teleso.visible = k.t > 0; teleso.position.set(-L * c - 1.1 * let_(k.t), -Y + naMisce + 1.1 * let_(k.t), 0);
			zavazi.position.set(L * c, Y + naMisce, 0); kusy.forEach((q, i) => { const p = k.p[i]; q.v.visible = p > 0; const o = p > 0 ? let_(p) : 0; q.v.position.set(q.x + 1.0 * o, 1.3 * o, q.z); });
			if (k.blizi > 0 && kusy[k.kusu] && !k.p[k.kusu]) { const q = kusy[k.kusu], o = 1 + 1.1 * (1 - k.blizi); q.v.visible = true; q.v.position.set(q.x + 1.0 * o, 1.3 * o, q.z); } // další závaží se při chodu pomalu blíží, než dosedne
			const klid = k.klid;
			if (zn) {
				const F1 = P.tiha(N.vahy.teleso), F2 = P.tiha(k.vpravo); zn.F1[0](sily * F1 * N.vahy.N, -L * c, -Y, 0.3); zn.F2[0](sily * F2 * N.vahy.N, L * c, Y, 0.3);
				zn.a1(L, 0, 0, 0.3, true); zn.a2(L, 0, 0, 0.3); for (const v of otoc) { v.rotation.z = u; v.position.set(-0.42 * sn, 0.42 * c, 0); }
				if (sily) { ukaz('a1', `a₁ = ${N.vahy.a} cm`, -1.45 * c, 1 - 1.45 * sn, 0.3); ukaz('a2', `a₂ = ${N.vahy.a} cm`, 1.45 * c, 1 + 1.45 * sn, 0.3); ukaz('F1', `F₁ = ${F1} N`, -1.3, -Y * 0.6 - 1.05, 0.3); if (F2) ukaz('F2', `F₂ = ${F2} N`, 1.3, Y * 0.6 - 1.05, 0.3); }
			} else {
				if (k.t === 1) ukaz('m1', klid && k.vpravo === N.vazeni.teleso ? `${N.vazeni.teleso} g` : '? g', -L * c, -Y + miska - 0.55);
				if (k.vpravo) ukaz('m2', `${k.vpravo} g`, L * c, Y + miska - 0.55);
			}
			if (klid && k.vlevo === k.vpravo && k.vlevo) ukaz('stav', 'rovnováha', 0, vazeni ? 0.95 : 1.56);
		};
	}
	for (const [k, b] of [['F1', RUKA], ['F2', BREMENO], ['a1', RUKA], ['a2', BREMENO], ['m1', TMAVA], ['m2', TMAVA], ['stav', '#2b8a3e']]) popisek(k, b);

	// ── záběr a rozložení ──
	const ZABER = { kleste: [[[-3.1, -3, -0.3], [6.9, 3, 0.3]], [[-4.6, -3.9, -0.5], [7, 3.9, 0.5]]], kolecko: [[[-1.4, -2.75, -0.8], [8.3, 2.95, 0.8]], [[-3.2, -2.9, -0.8], [8.8, 3.1, 0.8]]], vahy: [[[-3.7, dnoZaberu(), -0.6], [3.7, vazeni ? 1.55 : 1.7, 0.6]], [[-5.8, -4.4, -0.6], [5.8, 2.3, 0.6]]] };
	function dnoZaberu() { return VAHY.dno - 0.15; }
	function vedle(znaku) { const [a, b] = ZABER[st.nastroj][0], px = 0.92 * Math.min(n.platno.clientWidth / (b[0] - a[0]), n.platno.clientHeight / (b[1] - a[1])) || 50; return 0.3 + (6 + 4.4 * znaku) / px; } // v malém obrazu je cedulka v jednotkách modelu širší, proto se odsune dál od šipky
	const nastroj = (s) => (vazeni ? 'vahy' : s.varianta), jednotky = popis.dily.map((d) => ({ d, g: n.skupina(d.id).parent })), roh = new Box3(), ZNACKY = ['ruce', 'sila1', 'sila2', 'rameno1', 'rameno2'];
	st.zaber = () => { const [a, b] = ZABER[st.nastroj], t = st.stav?.rozlozeni ?? 0; return a.map((r, i) => r.map((x, j) => +(x + (b[i][j] - x) * t).toFixed(4))); };
	const posun = (s) => { const v = popis.varianty?.find((x) => x.id === s.varianta)?.dily; for (const { d, g } of jednotky) { const j = g.userData.jednotka; j.posun = v?.[d.id]?.rozlozeni ?? d.rozlozeni; if (d.id === 'osa' && !vazeni) d.stitek = v?.osa?.stitek; g.position.fromArray(j.posun).multiplyScalar(s.rozlozeni); if (ZNACKY.includes(d.id)) g.visible = s.rozlozeni < 0.02 && (d.id === 'ruce' ? s.varianta !== 'vahy' : s.proud); } };
	let vrstva = null;
	const jmenovky = (s) => {
		if (s.rozlozeni < 0.9) return;
		vrstva ??= koren.querySelector('.m3-popisky');
		jednotky.forEach(({ d, g }, i) => { // jmenovka se drží toho, co je z dílu právě vidět
			const b = g.userData.jednotka.box.makeEmpty(); g.updateMatrixWorld(true);
			const projdi = (o) => { if (!o.visible) return; if (o.isMesh && o.userData.dil) { o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); b.union(roh.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } o.children.forEach(projdi); };
			if (g.visible) for (const o of g.children) { projdi(o); if (d.id === 'misky' && !b.isEmpty()) break; } // dvojice misek: jmenovka je u levé
			const je = !b.isEmpty(); if (je) b.translate(g.position.clone().negate()); else b.set(new Vector3(), new Vector3());
			if (vrstva?.children[i]) vrstva.children[i].style.visibility = je ? '' : 'hidden';
		});
	};

	// ── pohyb ──
	const pg = koren.querySelector('.pk-panel'), najdi = (x) => pg.querySelector(`[data-pk=${x}]`), posuv = najdi('posuv'), udaj = najdi('udaj'), nazev = najdi('nazev'), rovnice = najdi('rovnice'), tlacitka = [...pg.querySelectorAll('[data-pk-zavazi]')];
	const zapis = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
	const k = st.vahy, gramy = (vazeni ? N.vazeni.sada : Array(N.vahy.max).fill(N.vahy.kus)), plny = vazeni ? N.vazeni.teleso : N.vahy.teleso;
	const chci = (i) => (vazeni ? k.sada.includes(gramy[i]) : i < k.kusu);
	const usadVahy = () => { k.vlevo = k.t === 1 ? plny : 0; k.vpravo = gramy.reduce((a, g, i) => a + (k.p[i] === 1 ? g : 0), 0); return P.naklon(k.vlevo, k.vpravo, plny); };
	const priblizK = (x, cil, krok) => (Math.abs(cil - x) <= krok ? cil : x + Math.sign(cil - x) * krok);

	/** Krok: nástroj se postaví na začátek a sám dojede na konec. */
	st.zahraj = ({ ruce, odRuky = ruce, od, kam, zavazi, odZavazi, sada, odSady, teleso = true, odTelesa = teleso }, co) => {
		if (ruce != null) { const q = st[co]; q.i = ruce; q.a = N[co].ruce[odRuky]; q.va = Math.abs(N[co].ruce[ruce] - q.a) / 1.3; q.q = od; q.kam = kam; q.vq = 1; return; }
		if (sada) { k.sada = [...sada]; k.p = gramy.map((g) => (odSady.includes(g) ? 1 : 0)); } else { k.kusu = zavazi; k.p = gramy.map((_, i) => (i < odZavazi ? 1 : 0)); }
		k.blizi = 0; k.teleso = teleso; k.t = odTelesa ? 1 : 0; k.nak = usadVahy();
	};
	/** Posuvník: nástroj zůstane v poloze, kdy ruce drží plnou silou. */
	st.nastav = (co, i) => {
		if (co === 'vahy') { k.kusu = i; k.blizi = 0; return; }
		const q = st[co]; q.i = i; q.va = Math.max(2, Math.abs(N[co].ruce[i] - q.a) / 0.9);
		st.drz(co);
	};
	st.drz = (co) => { const q = st[co], D = P.DEJ[co]; if (co === 'vahy' || (P.vPlneSile(co, q.q) && q.kam == null)) return; q.kam = D.drzi; const cesta = co === 'kleste' && q.q >= D.plna[1] ? D.konec - q.q + q.kam : Math.abs(q.kam - q.q); q.vq = Math.max(1, cesta / 1.2); };
	st.uklid = () => { st.konec?.abort(); };

	let krok = -1, bezel = false, poprve = true, c0 = 0;
	/** Jádro měří chod v cyklech; tady je určuje děj nástroje, aby nikde nestál. */
	const cykly = (s, f) => { let c = Math.floor(c0) + f * KONEC_DEJE; if (c < c0 - 1e-9) c += 1; s.cykly = c0 = c; s.faze = c % 1; };

	return function obnov(s) {
		st.stav = s; const co = (st.nastroj = nastroj(s)), dt = s.dt || 0, stav = st[co];
		const kr = s.krok >= 0 ? popis.kroky[s.krok] : null, silyVidet = s.proud && s.rozlozeni < 0.02;
		if (s.krok !== krok || st.znovu) { krok = s.krok; if (kr) { st.zahraj(kr.hraj, co); } st.znovu = false; }
		if (st.znovuChod) bezel = st.znovuChod = false;
		let jede = false;
		if (co !== 'vahy') {
			const D = P.DEJ[co];
			if (s.bezi) { stav.kam = null; stav.q += dt; if (stav.q >= D.konec) stav.q -= D.konec; if (co === 'kolecko') stav.draha += P.kolecko(stav.q).rychlost * dt; cykly(s, stav.q / D.konec); }
			else if (stav.kam != null) {
				const okruh = co === 'kleste' && stav.q >= D.plna[1] && stav.kam < stav.q;
				if (s.omezeny) stav.q = stav.kam; else if (okruh) { stav.q += stav.vq * dt; if (stav.q >= D.konec) stav.q -= D.konec; } else stav.q = priblizK(stav.q, stav.kam, stav.vq * dt);
				if (stav.q === stav.kam) stav.kam = null; else jede = true;
			}
			if (co === 'kolecko' && !silyVidet && (s.bezi || stav.kam != null) && !P.vPlneSile(co, stav.q)) stav.q = D.plna[0]; // tady se mění jen šipky, a ty nejsou vidět
			const cil = N[co].ruce[stav.i]; stav.a = s.omezeny ? cil : priblizK(stav.a, cil, stav.va * dt); stav.klid = stav.a === cil; if (!stav.klid) jede = true;
		} else {
			if (s.bezi) {
				const delka = vazeni ? P.VAZENI_DEJ.length : N.vahy.max + 1;
				k.cas = bezel ? k.cas + dt : 0;
				const drz = k.vlevo === k.vpravo && k.vlevo ? DOBA_ROVNOVAHY : !vazeni && k.kusu >= N.vahy.max ? DOBA_PLNE : DOBA;
				if (!bezel || k.cas >= drz) {
					k.cas = 0;
					if (vazeni) { const D = P.VAZENI_DEJ, i = D[k.i] && shoda(D[k.i], k.sada) ? k.i : D.findIndex((x) => shoda(x, k.sada)); k.i = !k.teleso && i === 0 ? 0 : (i + 1) % D.length; k.teleso = true; k.sada = [...D[k.i]]; }
					else { k.kusu = k.kusu >= N.vahy.max ? 0 : k.kusu + 1; k.i = k.kusu; } // po posledním závaží se všechna sundají a začíná se znovu
				}
				k.blizi = vazeni || s.omezeny ? 0 : Math.min(1, k.cas / (k.vlevo === k.vpravo && k.vlevo ? DOBA_ROVNOVAHY : DOBA));
				cykly(s, (k.i + Math.min(0.999, k.cas / DOBA_ROVNOVAHY)) / delka);
			} else if (k.blizi > 0) { k.blizi = Math.max(0, k.blizi - dt * 2.5); jede = true; }
			const v = dt / 0.55, letNa = (p, ano) => (s.omezeny ? +ano : priblizK(p, +ano, v));
			k.t = letNa(k.t, k.teleso); k.p = k.p.map((p, i) => letNa(p, chci(i)));
			const cil = usadVahy(), r = cil - k.nak; k.nak = s.omezeny || Math.abs(r) < 0.0015 ? cil : k.nak + r * (1 - Math.exp(-dt * (5)));
			k.klid = k.nak === cil && k.t === +k.teleso && k.p.every((p, i) => p === +chci(i)); if (!k.klid) jede = true;
		}
		if (!s.bezi) { if (s.vykon > 0) { s.cykly = c0; s.faze = ((c0 % 1) + 1) % 1; } else c0 = s.cykly; }
		bezel = s.bezi;

		// kreslení: při stavbě všechny nástroje, aby jádro znalo jejich rozměry, potom jen ten vybraný
		const slozeno = s.rozlozeni < 0.02; posun(s);
		for (const p of Object.values(popisky)) p.videt = false;
		for (const x of Object.keys(kresli)) if (x !== co && poprve) kresli[x](s, 1);
		for (const p of Object.values(popisky)) p.videt = false;
		kresli[co](s, vazeni || (s.proud && slozeno) ? 1 : 0); poprve = false;
		for (const [x, v] of Object.entries(casti)) for (const g of v) g.visible = x === co;
		for (const [x, g] of Object.entries(zem)) g.visible = x === co && slozeno;
		if (!slozeno) for (const p of Object.values(popisky)) p.videt = false;
		jmenovky(s);
		// značky barvu nemění, jinak by nešlo poznat, čí síla to je; nevybrané díly zešednou jen trochu
		if (s.vybrane.length) for (const [id, m] of materialy) { if (m.userData.znacka) { m.color.copy(m.userData.barva); m.emissiveIntensity = 0; } else if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.45); }

		// panel
		if (vazeni) {
			for (const t of tlacitka) { const je = String(k.sada.includes(Number(t.dataset.pkZavazi))); if (t.getAttribute('aria-pressed') !== je) t.setAttribute('aria-pressed', je); }
			zapis(rovnice, !k.klid ? 'Váhy se ještě hýbou, počkáme.' : !k.teleso ? (k.vpravo ? 'Vlevo nic není.' : 'Misky jsou prázdné, váhy jsou v rovnováze.') : k.vpravo === k.vlevo ? `Rovnováha: m = ${N.vazeni.teleso} g` : !k.vpravo ? 'Vpravo nic není, mandarinka klesla.' : k.vpravo < k.vlevo ? `${k.vpravo} g je málo, mandarinka má víc.` : `${k.vpravo} g je moc, mandarinka má méně.`);
		} else {
			const max = co === 'vahy' ? N.vahy.max : 3, i = co === 'vahy' ? k.kusu : stav.i, t = co === 'vahy' ? `${i * N.vahy.kus} g` : `${N[co].ruce[i]} cm`;
			if (Number(posuv.max) !== max) posuv.max = max; if (!st.drzi && Number(posuv.value) !== i) posuv.value = i; if (posuv.getAttribute('aria-valuetext') !== t) posuv.setAttribute('aria-valuetext', t);
			zapis(udaj, t); zapis(nazev, co === 'vahy' ? 'Závaží' : co === 'kleste' ? 'Ruka od osy' : 'Ruce od osy');
			if (co === 'vahy') { const a = P.tiha(k.vlevo), b = P.tiha(k.vpravo); zapis(rovnice, !k.klid ? 'Vahadlo se ustaluje…' : a === b ? `Rovnováha: ${a} N · 20 cm = ${b} N · 20 cm` : a > b ? `Těleso převáží: ${a} N je víc než ${b} N` : `Závaží převáží: ${b} N je víc než ${a} N`); }
			else {
				const F = P.silaRuky(co, N[co].ruce[i]), plna = P.vPlneSile(co, stav.q), sila = silyVidet && plna, hybe = s.bezi || stav.kam != null; // o síle, která se mění, mluví jen tehdy, když je vidět
				zapis(rovnice, !stav.klid ? (stav.a > N[co].ruce[i] ? `Rameno se zkracuje${sila ? ', síla roste' : ''}.` : `Rameno se prodlužuje${sila ? ', síla klesá' : ''}.`) : plna ? `Rovnováha: ${F} N · ${N[co].ruce[i]} cm = ${N[co].F2} N · ${N[co].a2} cm` : co === 'kolecko' ? 'Kolečko stojí na nožkách.' : stav.q < 1 ? (hybe ? 'Čelisti se svírají.' : 'Drát je celý.') : stav.q < 1.6 ? silyVidet && stav.q > 1.1 && hybe ? 'Ruka tlačí čím dál víc.' : 'Čelisti se dotýkají drátu.' : stav.q < 5.3 ? 'Drát je přestřižený.' : 'Drát je celý.');
			}
		}
		return jede;
	};
}

function pripoj({ koren, scena, karta }, st) {
	const s = scena.stav, signal = (st.konec = new AbortController()).signal, posuv = koren.querySelector('[data-pk=posuv]');
	const rucne = () => { if (s.krok >= 0) scena.vyber(null); scena.chod(false); s.vykon = 0; };
	posuv?.addEventListener('input', () => { rucne(); st.nastav(st.nastroj, Number(posuv.value)); scena.budik(); karta(); }, { signal });
	posuv?.addEventListener('pointerdown', () => { st.drzi = true; }, { signal });
	for (const t of ['pointerup', 'pointercancel', 'blur']) posuv?.addEventListener(t, () => { st.drzi = false; scena.budik(); }, { signal });
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.krok) { st.znovu = true; scena.budik(); } // stejný krok podruhé se přehraje znovu
		if (b.dataset.akce === 'chod') st.znovuChod = true;
		if (b.dataset.varianta) scena.vychozi();
		if (b.dataset.pkZavazi) { const g = Number(b.dataset.pkZavazi), k = st.vahy; rucne(); k.teleso = true; k.sada = k.sada.includes(g) ? k.sada.filter((x) => x !== g) : [...k.sada, g]; scena.budik(); karta(); }
		// šipky, ramena a ruce jsou vidět jen na složeném nástroji, proto se při výběru ze seznamu složí a ruka přitlačí
		const d = b.dataset.dil;
		if (d && /^(sila|rameno|ruce)/.test(d) && s.vybrane.includes(d)) { if (s.rozlozeniCil > 0) scena.rozloz(0); if (d !== 'ruce' && !s.proud) scena.proud(true); if (!s.bezi) st.drz(st.nastroj); scena.budik(); karta(); }
	}, { signal });
}

export function modelPro(co = 'paky') {
	const paka = (x) => ({ i: N[x].zacatek, a: N[x].ruce[N[x].zacatek], va: 5, q: P.DEJ[x].drzi, kam: null, vq: 1, klid: true, draha: 0 });
	const vazeni = co === 'vahy', vahy = { kusu: N.vahy.zacatek, sada: [], teleso: true, t: 1, p: vazeni ? N.vazeni.sada.map(() => 0) : Array.from({ length: N.vahy.max }, (_, i) => +(i < N.vahy.zacatek)), nak: 0.2, vlevo: 0, vpravo: 0, blizi: 0, i: 0, cas: 0, klid: false };
	const st = { kleste: paka('kleste'), kolecko: paka('kolecko'), vahy, nastroj: vazeni ? 'vahy' : 'kleste' }; // st přežije uspání modelu a je vidět i pro zkoušky
	const popis = popisPro(co), pohled = { get slozeny() { return (st.nastroj === 'vahy' ? ZEPREDU : popis.pohled).slozeny; }, get rozlozeny() { return (st.nastroj === 'vahy' ? ZEPREDU : popis.pohled).rozlozeny; } };
	return { ...popis, pohled, postav: (n) => postav(n, co, st), pripoj: (o) => pripoj(o, st), uklid: () => st.uklid?.(), deje: st, rychlost: 0.1, zaber: () => st.zaber() };
}
export const model = modelPro('paky');
