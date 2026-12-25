// Tvary: magnet s písmeny, vinutí, drát, šipky, indukční čáry, magnetka, baterie. Vrací {pos, nor, idx} nebo díly přidané přes n.
import { Group, Mesh, InstancedMesh, MeshStandardMaterial, MeshBasicMaterial, BoxGeometry, CylinderGeometry, SphereGeometry, Matrix4, Vector3, Quaternion } from 'three';
import { geometrie } from '../../jadro/scena.js';
import { cara, MAGNET, CIVKA } from './fyzika.js';

export const BARVY = { N: '#e03131', S: '#1971c2', med: '#b5622a', cara: '#7048e8', drat: '#495057', proud: '#ffd43b', plast: '#f1f3f5', ocel: '#adb5bd' }; // N, S, měď, plast a ocel jako v simulacích webu
const TAU = Math.PI * 2;

// ── obecné ───────────────────────────────────────────────────────────────
export function slouc(casti) {
	const v = { pos: [], nor: [], idx: [] };
	for (const c of casti) { const z = v.pos.length / 3; for (const x of c.pos) v.pos.push(x); for (const x of c.nor) v.nor.push(x); for (const i of c.idx) v.idx.push(i + z); }
	return v;
}
/** Tvar posunutý a otočený maticí (jen otočení a posun). */
export function posad(c, { p = [0, 0, 0], r = [0, 0, 0] } = {}) {
	const g = new Group(); g.position.set(...p); g.rotation.set(...r); g.updateMatrix();
	const t = new Vector3(), v = { pos: [], nor: [], idx: c.idx };
	for (let i = 0; i < c.pos.length; i += 3) { t.set(c.pos[i], c.pos[i + 1], c.pos[i + 2]).applyMatrix4(g.matrix); v.pos.push(t.x, t.y, t.z); t.set(c.nor[i], c.nor[i + 1], c.nor[i + 2]).transformDirection(g.matrix); v.nor.push(t.x, t.y, t.z); }
	return v;
}
export function zTvaru(g) { // three.js geometrie → {pos, nor, idx}
	return { pos: [...g.attributes.position.array], nor: [...g.attributes.normal.array], idx: g.index ? [...g.index.array] : [...Array(g.attributes.position.count).keys()] };
}
export const kvadr = (a, b, c, u) => posad(zTvaru(new BoxGeometry(a, b, c)), u);
export const valec = (r0, r1, d, u, dilku = 24) => posad(zTvaru(new CylinderGeometry(r1, r0, d, dilku)), u); // osa y, r0 dole
export const koule = (r, u, dilku = 24) => posad(zTvaru(new SphereGeometry(r, dilku, Math.round(dilku / 2))), u);

/** Trubka podél lomené čáry [[x,y,z]…]; konce uzavřené. */
export function trubka(body, r, stran = 7) {
	const P = body.map((b) => new Vector3(...b)).filter((b, i, a) => !i || b.distanceToSquared(a[i - 1]) > 1e-10), n = P.length, v = { pos: [], nor: [], idx: [] };
	const T = P.map((_, i) => P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
	let u = new Vector3(Math.abs(T[0].x) < 0.8 ? 1 : 0, Math.abs(T[0].x) < 0.8 ? 0 : 1, 0); u.addScaledVector(T[0], -u.dot(T[0])).normalize();
	const w = new Vector3(), k = new Vector3();
	for (let i = 0; i < n; i++) {
		u.addScaledVector(T[i], -u.dot(T[i])).normalize(); w.crossVectors(T[i], u);
		for (let j = 0; j < stran; j++) { const a = (TAU * j) / stran; k.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); v.pos.push(P[i].x + r * k.x, P[i].y + r * k.y, P[i].z + r * k.z); v.nor.push(k.x, k.y, k.z); }
		if (i) for (let j = 0; j < stran; j++) { const a = (i - 1) * stran + j, b = (i - 1) * stran + ((j + 1) % stran); v.idx.push(a, b, a + stran, b, b + stran, a + stran); }
	}
	for (const [i, s] of [[0, -1], [n - 1, 1]]) { const z = v.pos.length / 3; for (let j = 0; j < stran; j++) { v.pos.push(...v.pos.slice((i * stran + j) * 3, (i * stran + j) * 3 + 3)); v.nor.push(s * T[i].x, s * T[i].y, s * T[i].z); } for (let j = 1; j < stran - 1; j++) v.idx.push(z, z + (s > 0 ? j : j + 1), z + (s > 0 ? j + 1 : j)); }
	return v;
}
/** Zaoblí rohy lomené čáry. */
export function zaobli(body, r = 0.18) {
	const v = [body[0]];
	for (let i = 1; i < body.length - 1; i++) {
		const [a, b, c] = [body[i - 1], body[i], body[i + 1]].map((q) => new Vector3(...q)), d1 = a.clone().sub(b), d2 = c.clone().sub(b), k = Math.min(r, d1.length() / 2, d2.length() / 2);
		const p = b.clone().addScaledVector(d1.normalize(), k), q = b.clone().addScaledVector(d2.normalize(), k);
		for (let j = 0; j <= 5; j++) { const t = j / 5; v.push(p.clone().multiplyScalar((1 - t) ** 2).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(q, t * t).toArray()); }
	}
	return [...v, body.at(-1)];
}

/** Kužel (hrot šipky) v bodě p ve směru s. */
export function hrot(p, s, r = 0.07, d = 0.2) {
	const c = zTvaru(new CylinderGeometry(0, r, d, 10)), q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...s).normalize()), m = new Matrix4().compose(new Vector3(...p), q, new Vector3(1, 1, 1)), t = new Vector3(), v = { pos: [], nor: [], idx: c.idx };
	for (let i = 0; i < c.pos.length; i += 3) { t.set(c.pos[i], c.pos[i + 1], c.pos[i + 2]).applyMatrix4(m); v.pos.push(t.x, t.y, t.z); t.set(c.nor[i], c.nor[i + 1], c.nor[i + 2]).transformDirection(m); v.nor.push(t.x, t.y, t.z); }
	return v;
}

// ── písmena z pásků ──────────────────────────────────────────────────────
const oblouk = (x, y, r, a, b, k = 9) => Array.from({ length: k }, (_, i) => { const u = a + ((b - a) * i) / (k - 1); return [x + r * 1.15 * Math.cos(u), y + r * Math.sin(u)]; });
const TAHY = {
	N: [[[-0.32, -0.5], [-0.32, 0.5], [0.32, -0.5], [0.32, 0.5]]],
	S: [[...oblouk(0, 0.25, 0.25, 0.5, Math.PI * 1.5), ...oblouk(0, -0.25, 0.25, Math.PI * 0.5, -Math.PI + 0.5).slice(1)]],
	V: [[[-0.36, 0.5], [0, -0.5], [0.36, 0.5]]], '+': [[[-0.4, 0], [0.4, 0]], [[0, -0.4], [0, 0.4]]], '-': [[[-0.4, 0], [0.4, 0]]], 0: [oblouk(0, 0, 0.42, 0, TAU, 17).map(([x, y]) => [x * 0.62, y * 1.15])],
};
/** Ploché písmeno výšky h v rovině z = 0, čitelné ze směru +z. */
export function pismeno(znak, h, sila = 0.17) {
	const v = { pos: [], nor: [], idx: [] };
	for (const t of TAHY[znak]) for (let i = 1; i < t.length; i++) {
		const [a, b] = [t[i - 1], t[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, w = sila / 2, p = t.length > 5 ? 0.02 : w * 0.75, z = v.pos.length / 3;
		for (const [q, s, o] of [[a, -1, -1], [a, -1, 1], [b, 1, -1], [b, 1, 1]]) { v.pos.push((q[0] + s * ux * p - o * uy * w) * h, (q[1] + s * uy * p + o * ux * w) * h, 0); v.nor.push(0, 0, 1); }
		v.idx.push(z, z + 2, z + 1, z + 2, z + 3, z + 1);
	}
	return v;
}
const NA_STENY = (d) => [[[0, 0, d], [0, 0, 0]], [[0, 0, -d], [0, Math.PI, 0]], [[0, d, 0], [-Math.PI / 2, 0, 0]], [[0, -d, 0], [Math.PI / 2, 0, 0]]];

/** Tyčový magnet podél x, severní pól vpravo. */
export function tycovyMagnet(n, dil, v) {
	const L = MAGNET.pul, a = MAGNET.strana, sever = n.material(dil, BARVY.N, { kov: 0.1, drsnost: 0.45 }), jih = n.material(dil, BARVY.S, { kov: 0.1, drsnost: 0.45 }), bila = n.material(dil, '#ffffff', { kov: 0, drsnost: 0.6 });
	n.pridej(dil, kvadr(L, a, a, { p: [L / 2, 0, 0] }), sever, { v }); n.pridej(dil, kvadr(L, a, a, { p: [-L / 2, 0, 0] }), jih, { v });
	n.pridej(dil, slouc([['N', 0.68], ['S', -0.68]].flatMap(([z, x]) => NA_STENY(a / 2 + 0.006).map(([p, r]) => posad(pismeno(z, 0.46), { p: [p[0] + x, p[1], p[2]], r })))), bila, { v });
}

// ── cívka ────────────────────────────────────────────────────────────────
/** Bod šroubovice, t = 0 vlevo až 1 vpravo. sigma +1 = pravotočivá kolem +x. a0 = počáteční úhel (0 nahoře, PI dole). */
export const sroubovice = (N, sigma, a0, t, R = CIVKA.polomer) => { const u = a0 + sigma * TAU * N * t; return [CIVKA.pul * (2 * t - 1), R * Math.cos(u), R * Math.sin(u)]; };
/** Vinutí rozdělené na zadní a přední polovinu (kvůli řezu). */
export function vinuti(N, sigma, a0, r) {
	const casti = [[], []], k = 14;
	for (let i = 0; i < 2 * N; i++) { const b = Array.from({ length: k + 1 }, (_, j) => sroubovice(N, sigma, a0, (i + j / k) / (2 * N))); casti[b[k / 2][2] > 0 ? 1 : 0].push(trubka(b, r, 8)); }
	return { zadni: slouc(casti[0]), predni: slouc(casti[1]) };
}
/** Válec (trubka z plastu) s okraji: profil [x, r] pro rotační těleso. */
export const profilValce = (() => { const R = CIVKA.polomer, P = CIVKA.pul; return [[-P - 0.14, 0.6], [-P - 0.14, R + 0.2], [-P - 0.06, R + 0.2], [-P - 0.06, 0.67], [P + 0.06, 0.67], [P + 0.06, R + 0.2], [P + 0.14, R + 0.2], [P + 0.14, 0.6]]; })();

// ── indukční čáry ────────────────────────────────────────────────────────
export const latka = (barva, svit = 0.35) => new MeshStandardMaterial({ color: barva, roughness: 0.6, metalness: 0, emissive: barva, emissiveIntensity: svit });
/** Čáry [[x, r]…] otočené do několika rovin kolem osy x, se šipkami ve směru pole. */
export function plochaCar(cary, { rovin = 6, sila = 0.017, posun = 0.5, sipek = 1, uvnitr = null } = {}) {
	const casti = [];
	for (const c of cary) for (let k = 0; k < rovin; k++) {
		const u = (TAU * (k + posun)) / rovin, B = c.map(([x, r]) => [x, r * Math.cos(u), r * Math.sin(u)]);
		if (B.length < 4) continue;
		casti.push(trubka(B.filter((_, i) => i % 2 === 0 || i === B.length - 1), sila, 5));
		// šipky tam, kde je čára nejdál od osy (uprostřed vnější části)
		const venku = c.map((b, i) => [i, b]).filter(([i, b]) => i > 1 && i < c.length - 2 && (!uvnitr || !uvnitr(b)));
		for (let j = 1; j <= sipek; j++) { const q = venku[Math.round((venku.length * j) / (sipek + 1))]; if (q) { const [a, b] = [B[q[0] - 1], B[q[0] + 1]]; casti.push(hrot(B[q[0]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]], sila * 4.2, sila * 13)); } }
	}
	return slouc(casti.length ? casti : [{ pos: [0, 0, 0], nor: [0, 0, 1], idx: [0, 0, 0] }]);
}
export const zdrojMagnet = (x = 0, znam = 1, smycek = 16) => ({ x, pul: MAGNET.pul, a: MAGNET.polomer, znam, smycek });
export const zdrojCivka = { x: 0, pul: CIVKA.pul, a: CIVKA.polomer, znam: 1, smycek: 40 };
export const carySamotnehoMagnetu = (polomery = [0.75, 1.15, 1.7], meze = [3.6, 2.5]) => polomery.map((r) => cara([zdrojMagnet(0, 1, 40)], 0, r, { meze }).body);
/** Čáry cívky: uzavřené smyčky venku a otevřené čáry poblíž osy. Cívka je dutá, čáry vedou i vnitřkem. */
export function caryCivky(kolik) {
	const pul = (r) => { const c = cara([zdrojCivka], 0, r, { stop: false, krok: 0.03, meze: [3.4, 2.9], delka: 900 }).body, v = [[0, r]]; for (const b of c.slice(c.findIndex((q) => q[0] === 0 && q[1] === r) + 1)) { if (b[1] < r * 0.75 && v.at(-1)[0] * b[0] <= 0) { v.push([0, b[1]]); break; } v.push(b); } return v; };
	const ven = kolik === 1 ? [1.6] : Array.from({ length: kolik }, (_, i) => 1.25 + (0.95 * i) / (kolik - 1));
	// pole cívky je souměrné: spočte se polovina čáry a zrcadlí se, takže smyčka je přesně uzavřená
	const v = ven.map((r) => { const h = pul(r).filter((_, j, q) => j % 2 === 0 || j === q.length - 1); return [...h.slice().reverse().map(([x, y]) => [-x, y]), ...h.slice(1)]; });
	for (const r of [0.16, 0.36].slice(0, kolik > 2 ? 2 : 1)) v.push(cara([zdrojCivka], 0, r, { stop: false, meze: [2.5, 1.9] }).body);
	return v;
}
export function polozkaCar(n, tvar) { const g = new Group(), m = new Mesh(geometrie(tvar), latka(BARVY.cara)); g.add(m); n.efekt(g); g.userData.nastav = (t) => { m.geometry.dispose(); m.geometry = geometrie(t); }; return g; }

// ── proud ────────────────────────────────────────────────────────────────
/** Šipky dohodnutého směru proudu, které putují po uzavřené cestě. */
export function sipkyProudu(n, pocet) {
	const m = new InstancedMesh(new CylinderGeometry(0, 0.115, 0.3, 12), latka(BARVY.proud, 0.6), pocet); m.frustumCulled = false; n.efekt(m);
	const M = new Matrix4(), q = new Quaternion(), a = new Vector3(), b = new Vector3(), nahoru = new Vector3(0, 1, 0), jedna = new Vector3(1, 1, 1);
	let cesta = null, delky = null;
	m.userData.cesta = (body) => { cesta = body; delky = [0]; for (let i = 1; i < body.length; i++) delky.push(delky[i - 1] + Math.hypot(...body[i].map((x, k) => x - body[i - 1][k]))); };
	m.userData.krok = (posun, smer) => {
		const L = delky.at(-1); let i = 0;
		const mista = Array.from({ length: pocet }, (_, k) => ((((posun + k / pocet) % 1) + 1) % 1) * L).sort((x, y) => x - y);
		mista.forEach((d, k) => { while (i < delky.length - 2 && delky[i + 1] < d) i++; a.set(...cesta[i]); b.set(...cesta[i + 1]).sub(a); const t = (d - delky[i]) / (delky[i + 1] - delky[i] || 1); a.addScaledVector(b, t); q.setFromUnitVectors(nahoru, b.normalize().multiplyScalar(smer)); m.setMatrixAt(k, M.compose(a, q, jedna)); });
		m.instanceMatrix.needsUpdate = true;
	};
	return m;
}
export const dratEfekt = (n) => { const m = new Mesh(geometrie(trubka([[0, 0, 0], [0.1, 0, 0]], 0.04)), new MeshStandardMaterial({ color: BARVY.med, roughness: 0.4, metalness: 0.45 })); n.efekt(m); m.userData.nastav = (cary) => { m.geometry.dispose(); m.geometry = geometrie(slouc(cary.map((c) => trubka(c, 0.045, 8)))); }; return m; };

/** Baterie podél x, + vpravo. */
export function baterie(n, dil, v) {
	const tmava = n.material(dil, '#343a40', { kov: 0.2, drsnost: 0.5 }), zluta = n.material(dil, '#ffd43b', { kov: 0.1, drsnost: 0.5 }), kov = n.material(dil, '#ced4da', { kov: 0.8, drsnost: 0.35 }), bila = n.material(dil, '#ffffff', { kov: 0, drsnost: 0.6 }), r = [0, 0, -Math.PI / 2];
	n.pridej(dil, valec(0.36, 0.36, 0.95, { p: [-0.3, 0, 0], r }), tmava, { v }); n.pridej(dil, valec(0.36, 0.36, 0.55, { p: [0.45, 0, 0], r }), zluta, { v });
	n.pridej(dil, slouc([valec(0.14, 0.14, 0.12, { p: [0.78, 0, 0], r }), valec(0.3, 0.3, 0.05, { p: [-0.8, 0, 0], r })]), kov, { v });
	const steny = NA_STENY(0.37);
	n.pridej(dil, slouc(steny.map(([p, q]) => posad(pismeno('-', 0.42), { p: [p[0] - 0.35, p[1], p[2]], r: q }))), bila, { v });
	n.pridej(dil, slouc(steny.map(([p, q]) => posad(pismeno('+', 0.42), { p: [p[0] + 0.45, p[1], p[2]], r: q }))), tmava, { v });
}

/** Magnetka: podložka, čep a střelka. Místní soustava: střelka severem k +x, osa otáčení +y. */
export function magnetka(n, dil, v) {
	const deska = n.material(dil, '#fff9db', { kov: 0, drsnost: 0.7 }), okraj = n.material(dil, '#495057', { kov: 0.4, drsnost: 0.5 }), N = n.material(dil, BARVY.N, { kov: 0.1, drsnost: 0.4 }), S = n.material(dil, BARVY.S, { kov: 0.1, drsnost: 0.4 });
	n.pridej(dil, valec(0.4, 0.4, 0.05, { p: [0, -0.1, 0] }, 40), deska, { v }); n.pridej(dil, slouc([valec(0.45, 0.45, 0.05, { p: [0, -0.13, 0] }, 40), valec(0.05, 0.03, 0.2, { p: [0, 0.02, 0] })]), okraj, { v });
	const strelka = n.skupina(dil, { v });
	const pul = (s) => { const v2 = { pos: [], nor: [], idx: [] }, h = 0.05, d = 0.36 * s, w = 0.11; const T = (a, b, c) => { const z = v2.pos.length / 3, A = new Vector3(...a), k = new Vector3(...b).sub(A).cross(new Vector3(...c).sub(A)).normalize(); for (const p of [a, b, c]) { v2.pos.push(...p); v2.nor.push(k.x, k.y, k.z); } v2.idx.push(z, z + 1, z + 2); };
		for (const y of [1, -1]) for (const z of [1, -1]) { const t = [[d, 0, 0], [0, 0, z * w], [0, y * h, 0]]; if (y * z * s > 0) T(t[0], t[2], t[1]); else T(...t); } return v2; };
	n.pridej(dil, posad(pul(1), { p: [0, 0.08, 0] }), N, { v: strelka }); n.pridej(dil, posad(pul(-1), { p: [0, 0.08, 0] }), S, { v: strelka });
	n.tukaci(dil, geometrie(valec(0.62, 0.62, 0.3, {}, 16)), { v });
	return strelka;
}

/** Tabulky pólů (N, S) vedle konců cívky; při změně proudu si vymění místo. */
export function tabulkyPolu(n) {
	const jedna = (z) => { const g = new Group(); g.add(new Mesh(geometrie(slouc([kvadr(0.44, 0.44, 0.06)])), latka(BARVY[z], 0.15))); g.add(new Mesh(geometrie(slouc([posad(pismeno(z, 0.3), { p: [0, 0, 0.036] }), posad(pismeno(z, 0.3), { p: [0, 0, -0.036], r: [0, Math.PI, 0] })])), new MeshBasicMaterial({ color: '#ffffff' }))); n.efekt(g); return g; };
	return { N: jedna('N'), S: jedna('S') };
}
/** Skrytý díl není vidět ani na něj nejde klepnout (vrstva 1 kameru ani paprsek nezajímá). */
export function ukaz(objekt, ano) { const v = ano ? 0 : 1; if (objekt.userData.vrstva !== v) { objekt.userData.vrstva = v; objekt.traverse((o) => o.layers.set(v)); } }

/** Díly, jejichž barva nese význam (póly, voltmetr), při výběru jiného dílu nezešednou. */
export function staleBarvy(material) { const v = []; return { m: (...a) => { const x = material(...a); v.push(x); return x; }, obnov: () => { for (const x of v) x.color.copy(x.userData.barva); } }; }
/** Záběr podle právě ukázané části modelu; null = původní rozměry dílů (kvůli rozložení), { id: Box3 } = jiný rozměr některého dílu. */
export function ramec(scena, box) {
	for (const j of scena.jednotky) { j.puvodni ??= j.box.clone(); if (Array.isArray(box)) { j.box.min.set(...box[0]); j.box.max.set(...box[1]); } else j.box.copy(box?.[j.dil] ?? j.puvodni); }
	scena.vychozi();
}
