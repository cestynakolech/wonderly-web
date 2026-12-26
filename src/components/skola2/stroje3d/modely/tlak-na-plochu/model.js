// Hřebík a lyže: stavba 3D dílů a kreslení. Tlak, hloubku otisku a pohyb lisu počítá vypocet.js. Rozměry jsou v cm, scéna má 1 jednotku = 10 cm.
import { Mesh, Group, BoxGeometry, CylinderGeometry, ConeGeometry, CircleGeometry, TorusGeometry, ExtrudeGeometry, Shape, MeshBasicMaterial, Vector3, Box3 } from 'three';
import * as V from './vypocet.js';
import { popis, BARVY, spoj } from './popis.js';

const TAU = Math.PI * 2, C = 0.1, H = V.HREBIK, L = V.LYZE;
const valec = (r, l, d = 24, r2 = r) => new CylinderGeometry(r * C, r2 * C, l * C, d);
const kvadr = (x0, x1, y0, y1, z0, z1) => new BoxGeometry((x1 - x0) * C, (y1 - y0) * C, (z1 - z0) * C).translate(((x0 + x1) / 2) * C, ((y0 + y1) / 2) * C, ((z0 + z1) / 2) * C);
const CM_NA_N = 0.05; // délka šipky: 100 N = 5 cm
/** Svislá šipka dolů, dlouhá přesně l cm od místa a. */
function sipka(n) {
	const g = n.efekt(new Group()), m = new MeshBasicMaterial({ color: BARVY.F }), t = new Mesh(new CylinderGeometry(0.055, 0.055, 1, 14).translate(0, -0.5, 0), m), h = new Mesh(new ConeGeometry(0.15, 0.3, 18).rotateX(Math.PI).translate(0, 0.15, 0), m); g.add(t, h); g.name = 'sipka';
	return (x, y, z, l, kdy) => { g.visible = kdy; if (!kdy) return; g.position.set(x * C, y * C, z * C); g.userData.l = l; h.position.y = -l * C; t.scale.y = l * C - 0.28; };
}
/** Cedulka, kterou model hýbe: dej(místo v cm, kdy). */
function cedulka(n, text, barva) { const c = { misto: [0, 0, 0], kdy: false }; n.popisek(spoj(text), c.misto, barva, function () { this.misto.set(...c.misto); return c.kdy; }); return (misto, kdy) => { c.kdy = kdy; if (kdy) c.misto.splice(0, 3, ...misto.map((q) => q * C)); }; }

/** Kus sněhu s důlkem: vrstvy, sloupce pod tělesem se snižují podle hloubky otisku. */
function blokSnehu(n, mat, tma, x0, x1, dz, sloupce) {
	const g = n.skupina('snih'), v = V.SNIH.vrstva, a = sloupce[0][0], b = sloupce[sloupce.length - 1][1], hyb = [], steny = [];
	for (let j = 0; j < V.SNIH.vrstev; j++) {
		const dole = -v * (j + 1), m = mat[j % 2];
		for (const [p, q, z0, z1] of [[x0, a, -dz, 0], [b, x1, -dz, 0], [x0, x1, -V.SNIH.hloubka, -dz]]) n.pridej('snih', kvadr(p, q, dole, dole + v, z0, z1), m, { v: g });
		for (const [p, q] of sloupce) { const k = n.pridej('snih', kvadr(p, q, 0, 1, -dz, 0), m, { v: g }); k.position.y = dole * C; hyb.push({ k, dole, x: (p + q) / 2 }); }
	}
	for (const [p, q] of sloupce) { const k = n.pridej('snih', kvadr(p, q, -1, 0, -dz, -dz + 0.05), tma, { v: g }); steny.push({ k, x: (p + q) / 2 }); }
	return { g, dej(co, otisk) {
		const d = (x) => Math.max(0, otisk - V.zvyseni(co, x));
		for (const { k, dole, x } of hyb) { const vys = Math.min(v, -d(x) - dole); k.visible = vys > 1e-3; k.scale.y = Math.max(1e-3, vys); }
		for (const { k, x } of steny) { k.visible = d(x) > 1e-3; k.scale.y = Math.max(1e-3, d(x)); }
	} };
}
const rez = (a, b, dilku) => Array.from({ length: dilku }, (_, i) => [a + ((b - a) * i) / dilku, a + ((b - a) * (i + 1)) / dilku]);

function postav(n, deje) {
	const barva = (id) => popis.dily.find((q) => q.id === id).barva, B = L.delka / 2;
	// sníh
	const mat = [n.material('snih', '#f3f9ff', { kov: 0, drsnost: 0.95 }), n.material('snih', barva('snih'), { kov: 0, drsnost: 0.95 })], tma = n.material('snih', '#5f8fbd', { kov: 0, drsnost: 1 });
	const snihL = blokSnehu(n, mat, tma, -B - 4, B + 11, L.sirka, [[-B, B], ...rez(B, B + L.spicka, 12)]), snihH = blokSnehu(n, mat, tma, -11, 11, 0.7, rez(-0.6, 0.6, 24));
	// lyže: rovná část a zvednutá špička z jednoho obrysu
	const lyze = n.skupina('lyze'), ob = new Shape(), body = rez(B, B + L.spicka, 14).map((q) => q[1]); ob.moveTo(-B * C, 0); ob.lineTo(B * C, 0); for (const x of body) ob.lineTo(x * C, V.zvyseni('lyze', x) * C); for (const x of [...body].reverse()) ob.lineTo((x - 0.5) * C, (V.zvyseni('lyze', x) + L.tloustka) * C); ob.lineTo(-B * C, L.tloustka * C); ob.closePath();
	n.pridej('lyze', new ExtrudeGeometry(ob, { depth: L.sirka * C, bevelEnabled: false }).translate(0, 0, (0.15 - L.sirka) * C), n.material('lyze', barva('lyze'), { kov: 0.1, drsnost: 0.45 }), { v: lyze });
	n.pridej('lyze', kvadr(-8, 8, L.tloustka, L.tloustka + L.vazani, -8, -2), n.material('lyze', '#2b2a26', { kov: 0.1, drsnost: 0.6 }), { v: lyze });
	// hřebík stojí na hrotu; pro hlavičku se celý překlopí
	const hrebik = n.skupina('hrebik'), telo = new Group(), ocel = n.material('hrebik', barva('hrebik'), { kov: 0.45, drsnost: 0.4 }); hrebik.add(telo);
	n.pridej('hrebik', valec(H.r, H.delka - H.kuzel - 0.4).translate(0, ((H.delka + H.kuzel - 0.4) / 2) * C, 0), ocel, { v: telo }); n.pridej('hrebik', valec(H.r, H.kuzel, 24, H.hrot).translate(0, (H.kuzel / 2) * C, 0), ocel, { v: telo }); n.pridej('hrebik', valec(H.hlava, 0.4).translate(0, (H.delka - 0.2) * C, 0), ocel, { v: telo });
	n.tukaci('hrebik', valec(1.1, H.delka - 2).translate(0, (H.delka / 2) * C, 0), { v: hrebik });
	// lisy: jeden nad lyží, druhý nad hřebíkem
	const zluta = n.material('lis', barva('lis'), { kov: 0.15, drsnost: 0.5 }), kov = n.material('lis', '#adb5bd', { kov: 0.6, drsnost: 0.3 }), tmavy = n.material('lis', '#495057', { kov: 0.4, drsnost: 0.45 });
	const lis = (z) => { const g = n.skupina('lis'), hl = n.skupina('lis', { v: g }); n.pridej('lis', kvadr(-3, 3, -20, 25, -26, -21), zluta, { v: g }); n.pridej('lis', kvadr(-3, 3, 22, 25, -21, z + 3), zluta, { v: g }); n.pridej('lis', valec(2.6, 8).translate(0, 2.9, z * C), tmavy, { v: g });
		n.pridej('lis', valec(1.7, 3).translate(0, 1.5 * C, z * C), tmavy, { v: hl }); const tyc = n.pridej('lis', valec(0.9, 1).translate(0, 0.5 * C, z * C), kov, { v: g }); return { g, dej(y) { hl.position.y = y * C; tyc.position.y = (y + 3) * C; tyc.scale.y = Math.max(0.01, 22 - y - 3); } }; };
	const lisL = lis(-5), lisH = lis(0);
	// styková plocha lyže: 10 čtverců 10 × 10 cm
	const cervena = n.material('plocha', barva('plocha'), { kov: 0, drsnost: 0.7 }), ruzova = n.material('plocha', '#ff8787', { kov: 0, drsnost: 0.7 }), plochaL = n.skupina('plocha');
	for (let i = 0; i < 10; i++) n.pridej('plocha', kvadr(-B + i * 10, -B + (i + 1) * 10, 0, 0.35, -L.sirka, 0.25), i % 2 ? ruzova : cervena, { v: plochaL });
	// lupa: čtverec 1 cm² zvětšený 11krát, v něm skutečný tvar stykové plochy
	const Z = 11, MISTO = [20, 12, 0], lupa = n.skupina('lupa'), obr = n.material('lupa', barva('lupa'), { kov: 0.3, drsnost: 0.4 }), sklo = n.material('lupa', '#ffffff', { kov: 0, drsnost: 0.9 }), cara = n.material('lupa', '#868e96', { kov: 0, drsnost: 0.9 });
	lupa.position.set(...MISTO.map((q) => q * C)); n.pridej('lupa', new TorusGeometry(8.6 * C, 0.7 * C, 12, 56), obr, { v: lupa }); n.pridej('lupa', new CircleGeometry(8.6 * C, 48), sklo, { v: lupa }); n.pridej('lupa', valec(0.9, 8).translate(0, -13 * C, 0), obr, { v: lupa });
	for (let i = 0; i <= 10; i++) { const p = (i / 10 - 0.5) * Z, t = i % 10 ? 0.045 : 0.13; n.pridej('lupa', kvadr(p - t, p + t, -Z / 2, Z / 2, 0.16, 0.2), cara, { v: lupa }); n.pridej('lupa', kvadr(-Z / 2, Z / 2, p - t, p + t, 0.16, 0.2), cara, { v: lupa }); }
	const plochaH = n.skupina('plocha-hrebiku'), cerven2 = n.material('plocha-hrebiku', barva('plocha-hrebiku'), { kov: 0, drsnost: 0.7 }); plochaH.position.copy(lupa.position); const kolo = (r) => n.pridej('plocha-hrebiku', new CircleGeometry(r * Z * C, 40).translate(0, 0, 0.012), cerven2, { v: plochaH }), kruh = { hrot: kolo(H.hrot), hlavicka: kolo(H.hlava) };
	n.tukaci('plocha-hrebiku', new CircleGeometry(1.6 * C, 16).translate(0, 0, 0.03), { v: plochaH });

	const sL = sipka(n), sH = sipka(n), cF = [0, 1].map(() => Object.fromEntries(V.SILY.map((F) => [F, cedulka(n, `F = ${F} N`, BARVY.F)])));
	const cP = Object.fromEntries(Object.keys(V.PLOCHY).map((co) => [co, Object.fromEntries(V.SILY.map((F) => [F, cedulka(n, `p = ${V.tlakText(V.tlak(F, co))}`, BARVY.p)]))])), cS = { hrot: cedulka(n, 'S = 1 mm²', BARVY.S), hlavicka: cedulka(n, 'S = 1 cm²', BARVY.S), lyze: cedulka(n, 'S = 1 000 cm²', BARVY.S) };
	const skupiny = Object.fromEntries(popis.dily.map((d) => { const g = n.skupina(d.id), k = g.parent; k.remove(g); return [d.id, k]; }));
	const koren = n.platno.closest('[data-m3]'), pole = ['hlavni', 'plocha', 'stav'].map((k) => koren.querySelector(`[data-tl=${k}]`)), tlacitka = [...koren.querySelectorAll('[data-tl-sila]')];

	function kresli(s, slozeno) {
		const F = deje.n.F, v = s.varianta, spolu = v === 'spolu', jeL = spolu || v === 'lyze', jeH = v !== 'lyze', co = v === 'hlavicka' ? 'hlavicka' : 'hrot', sip = s.proud && slozeno, xL = spolu ? -15 : 0, xH = spolu ? 57 : 0;
		const qL = V.lisVeFazi(s.faze, V.hloubka(V.tlak(F, 'lyze'))), qH = V.lisVeFazi(s.faze, V.hloubka(V.tlak(F, co)));
		deje.ted = { F, lyze: jeL ? qL : null, hrebik: jeH ? { ...qH, co } : null };
		for (const g of [snihL.g, lisL.g, lyze, plochaL]) { g.visible = jeL; g.position.x = xL * C; }
		for (const g of [snihH.g, lisH.g, hrebik]) { g.visible = jeH; g.position.x = xH * C; }
		snihL.dej('lyze', qL.otisk); lyze.position.y = qL.h * C; plochaL.position.y = -qL.otisk * C; lisL.dej(qL.h + L.tloustka + L.vazani);
		snihH.dej(co, qH.otisk); hrebik.position.y = qH.h * C; telo.rotation.z = co === 'hrot' ? 0 : Math.PI; telo.position.y = co === 'hrot' ? 0 : H.delka * C; lisH.dej(qH.h + H.delka - H.uchyt);
		plochaH.visible = jeH && !spolu; for (const [k, m] of Object.entries(kruh)) m.visible = k === co;
		const yL = qL.h + L.tloustka + L.vazani, yH = qH.h + H.delka - H.uchyt, l = F * CM_NA_N, tL = sip && jeL && qL.tlaci, tH = sip && jeH && qH.tlaci;
		sL(xL, yL, 2.2, l, tL); sH(xH - 3, yH, 2.2, l, tH);
		for (const x of V.SILY) {
			cF[0][x]([xL - 17, 11, 0], tL && x === F); cF[1][x]([xH - (spolu ? 17 : 11), spolu ? 11 : 8, 0], tH && x === F);
			cP.lyze[x]([xL - 25, -10, 0.3], tL && x === F); for (const k of ['hrot', 'hlavicka']) cP[k][x](spolu ? [xH - 19, -9, 0.3] : [-16, -11, 0.3], tH && k === co && x === F);
		}
		for (const [k, c] of Object.entries(cS)) c(k === 'lyze' ? [28, -10, 0.3] : [MISTO[0], MISTO[1] + 13, 0], slozeno && !spolu && k === (jeH ? co : 'lyze'));
		const hod = (k) => { const p = V.tlak(F, k); return `p = ${F} : ${V.PLOCHY[k].m2.replace(' m²', '')} = ${V.cislo(p)} Pa = ${V.tlakText(p)}`; };
		const K = spolu ? null : v; deje.text = [
			spolu ? `Při síle ${F} N: hrot ${V.tlakText(V.tlak(F, 'hrot'))}, lyže ${V.tlakText(V.tlak(F, 'lyze'))}` : hod(K),
			spolu ? 'Lyže má 100 000krát větší plochu, proto vyvolá 100 000krát menší tlak.' : `${{ hrot: 'Hrot', hlavicka: 'Hlavička', lyze: 'Lyže' }[K]} má plochu S = ${V.PLOCHY[K].text} = ${V.PLOCHY[K].m2}.`,
			!slozeno ? 'Model je rozložený.' : { dolu: 'Lis ještě netlačí.', tlaci: sip ? `Lis tlačí silou ${F} N${spolu ? ' na hřebík i na lyži' : ''}.` : `${{ spolu: 'Hřebík i lyže jsou zabořené', hrot: 'Hrot je zabořený', hlavicka: 'Hlavička je zabořená', lyze: 'Lyže je zabořená' }[v]} ve sněhu.`, otisk: 'Lis už netlačí. Ve sněhu zůstal otisk.', urovnani: 'Sníh urovnáme a zkusíme to znovu.' }[qL.doba]];
	}
	const box = new Box3(), kus = new Box3(), A = new Vector3(), D = new Vector3(); let krok = -1;
	/** Jmenovka patří tam, kde díl právě je, ne doprostřed celé jeho dráhy. */
	function jmenovky(s) {
		for (const d of popis.dily) {
			if (!skupiny[d.id].visible) continue;
			skupiny[d.id].updateWorldMatrix(true, true); box.makeEmpty(); (d.id === 'lis' ? skupiny.lis.children.find((q) => q.visible) : skupiny[d.id]).traverseVisible((m) => { if (!m.isMesh) return; m.geometry.boundingBox ?? m.geometry.computeBoundingBox(); box.union(kus.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); });
			const b = deje.boxDilu(d.id, s.rozlozeni); box.getCenter(A); b.getCenter(D); const y = d.stitek === 'dole' ? box.min.y - b.min.y : box.max.y - b.max.y; deje.stitky[d.id].splice(0, 3, A.x - D.x, y, A.z - D.z);
		}
	}
	return function obnov(s) {
		const K = popis.kroky[s.krok], slozeno = s.rozlozeni < 0.02; deje.rozlozeni = s.rozlozeni; deje.s = s;
		if (!slozeno && (s.bezi || K)) { s.cykly = Math.floor(s.cykly + 1e-3); s.faze = 0; } // dokud díly nejsou u sebe, děj čeká na začátku
		if (s.krok !== krok) { krok = s.krok; if (K) Object.assign(deje.n, K.nastav); }
		kresli(s, slozeno);
		if (deje.boxDilu && s.rozlozeni > 0.9) jmenovky(s);
		pole.forEach((p, i) => { const t = spoj(deje.text[i]); if (p.textContent !== t) p.textContent = t; });
		for (const b of tlacitka) { const p = String(Number(b.dataset.tlSila) === deje.n.F); if (b.getAttribute('aria-pressed') !== p) b.setAttribute('aria-pressed', p); }
		return false;
	};
}

const ZABERY = {
	spolu: [[[-6.9, -2.2, -2], [6.9, 3.3, 0.3]], [[-6.9, -3.1, -2], [6.9, 4, 0.3]]],
	lyze: [[[-5.5, -2.1, -2], [6.2, 3.3, 0.3]], [[-5.5, -3.1, -2], [6.2, 4, 0.3]]],
	hrebik: [[[-1.6, -2.1, -1], [3, 3.4, 0.3]], [[-1.6, -3.1, -1.6], [3.4, 4, 0.3]]],
};
export function vytvorModel() {
	const deje = { n: { ...popis.vychoziNastaveni }, rozlozeni: 0, text: ['', '', ''], stitky: Object.fromEntries(popis.dily.map((d) => [d.id, [0, 0, 0]])) };
	const pripoj = ({ koren, scena, karta }) => {
		const s = scena.stav, puvodni = scena.krok, rozloz = scena.rozloz, chod = scena.chod, prepni = scena.varianta, naZacatek = () => { chod(false); s.vykon = 0; s.cykly = Math.floor(s.cykly + 1e-3); s.faze = 0; };
		deje.boxDilu = scena.boxDilu;
		scena.rozloz = (t) => { if (t > 0) naZacatek(); rozloz(t); };
		scena.chod = (b) => { if (b && s.rozlozeniCil > 0) rozloz(0); chod(b); };
		scena.krok = (i) => { scena.proud(true); /* věta kroku mluví o síle, proto je vždy nakreslená */ s.cykly = Math.floor(s.cykly + 1e-3); puvodni(i); };
		scena.varianta = (id) => { const jina = id !== s.varianta; prepni(id); if (jina && s.krok < 0) naZacatek(); };
		koren.addEventListener('click', (e) => {
			const b = e.target.closest('[data-tl-sila]'); if (!b) return;
			scena.vyber(null); deje.n.F = Number(b.dataset.tlSila); naZacatek(); // nová síla se hned ukáže: lis zatlačí znovu
			if (s.omezeny) { rozloz(0); s.cykly += V.STOJ; scena.budik(); } else scena.chod(true);
			karta();
		}, true);
	};
	const zaber = () => { const v = deje.s?.varianta ?? popis.vychoziVarianta, [a, b] = ZABERY[v] ?? ZABERY.hrebik; return a.map((r, i) => r.map((x, j) => x + (b[i][j] - x) * deje.rozlozeni)); };
	return { ...popis, dily: popis.dily.map((d) => ({ ...d, stitekPosun: deje.stitky[d.id] })), deje, postav: (n) => postav(n, deje), pripoj, rychlost: 1 / V.CYKLUS, otacekNaCyklus: 1, zaber };
}
export const model = vytvorModel();
