// Tvar krajiny: jen výpočty, bez three.js. Hladina moře je y = 0, moře je vlevo, hora vpravo.
export const MEZE = { x0: -7, x1: 7, z0: -4, z1: 4, dno: -1.2 };
export const JEZERO = { x: 1.5, z: 1.5, r: 1.15, y: 0.42 };
export const OBLAK = { x0: -3.2, x1: 6, y0: 4.55, y1: 5.15, z0: -2.4, z1: 1.6 };
export const HORA = { x: 4.7, z: -1.5 };
const smes = (a, b, k) => a + (b - a) * k, mez = (x, a, b) => Math.min(b, Math.max(a, x)), hladce = (k) => { k = mez(k, 0, 1); return k * k * (3 - 2 * k); };

export const pobrezi = (z) => -1.9 + 0.35 * Math.sin(z * 0.9 + 0.6);
/** Terén bez koryta a jezera. */
function hruby(x, z) {
	const t = x - pobrezi(z);
	const breh = t < 0 ? Math.max(MEZE.dno + 0.05, 1.3 * t) : 0.27 * (1 - Math.exp(-2.2 * t)) + 0.085 * t;
	const hora = (sx, sz, v, r) => v * Math.max(0, 1 - Math.hypot(x - sx, z - sz) / r) ** 1.25;
	const drsne = 0.1 * Math.sin(3.1 * x + 1.7 * z) * Math.sin(2.3 * z - 1.1 * x) * hladce((x - 2.2) / 1.5);
	return breh + Math.max(hora(HORA.x, HORA.z, 3.2, 2.9), hora(6.3, 0.9, 1.7, 1.9), hora(6.2, -3.1, 2.0, 2.0)) + drsne;
}

// ── řeka: osa [x, z] od hory přes jezero k moři; výška jen klesá ──
const OSA = [[4.55, 0.35], [3.9, 0.95], [3.2, 1.05], [2.6, 1.4], [1.5, 1.5], [0.4, 1.75], [-0.35, 1.35], [-1.05, 1.6], [-1.6, 2.0], [-2.3, 2.1]];
function krivka(k) { // Catmullova-Romova křivka, k = 0 až 1
	const n = OSA.length - 1, u = mez(k, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), t = u - i, b = (j) => OSA[mez(j, 0, n)];
	return [0, 1].map((o) => { const [p, q, r, s] = [b(i - 1)[o], b(i)[o], b(i + 1)[o], b(i + 2)[o]]; return 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3); });
}
/** Body řeky [x, y, z] po stejných kouscích; vJezere = úsek uvnitř jezera. */
export const REKA = (() => {
	const h = []; let d = 0, p = krivka(0); const syrove = [[...p, 0]];
	for (let i = 1; i <= 600; i++) { const q = krivka(i / 600); d += Math.hypot(q[0] - p[0], q[1] - p[1]); syrove.push([...q, d]); p = q; }
	const n = 120; let j = 0, y = 9, delka = d;
	for (let i = 0; i <= n; i++) {
		const c = (delka * i) / n; while (j < 599 && syrove[j + 1][2] < c) j++;
		const a = syrove[j], b = syrove[j + 1], k = mez((c - a[2]) / (b[2] - a[2] || 1), 0, 1), x = smes(a[0], b[0], k), z = smes(a[1], b[1], k);
		h.push([x, 0, z]);
	}
	const uvnitr = h.map(([x, , z]) => Math.hypot(x - JEZERO.x, z - JEZERO.z) < JEZERO.r), vtok = uvnitr.indexOf(true), vytok = uvnitr.lastIndexOf(true), usti = h.findIndex(([x, , z], i) => i > vytok && x < pobrezi(z) - 0.05);
	h.forEach((b, i) => {
		const teren = hruby(b[0], b[2]) - 0.05;
		if (i < vtok) y = Math.max(JEZERO.y + 0.004 * (vtok - i), Math.min(y - 0.004, teren)); // k jezeru
		else if (i <= vytok) y = JEZERO.y; else if (i < usti) y = JEZERO.y * (1 - (i - vytok) / (usti - vytok)); else y = 0;
		b[1] = y;
	});
	return { body: h, vtok, vytok, usti, delka };
})();
export function rekaV(u) { const f = mez(u, 0, REKA.body.length - 1), i = Math.min(REKA.body.length - 2, Math.floor(f)), a = REKA.body[i], b = REKA.body[i + 1]; return [0, 1, 2].map((o) => smes(a[o], b[o], f - i)); }
export function nejblizReky(x, z) { let n = 0, v = 1e9; REKA.body.forEach((b, i) => { const d = Math.hypot(b[0] - x, b[2] - z); if (d < v) { v = d; n = i; } }); return [n, v]; }

/** Výška povrchu země (dno jezera i koryto jsou vyhloubené). */
export function teren(x, z) {
	let h = hruby(x, z);
	const dj = Math.hypot(x - JEZERO.x, z - JEZERO.z), breh = JEZERO.y + 0.05;
	if (dj < JEZERO.r + 0.7) h = dj < JEZERO.r ? JEZERO.y - 0.3 * hladce((JEZERO.r - dj) / 0.5) - 0.01 : smes(breh, Math.max(breh, h), hladce((dj - JEZERO.r) / 0.7));
	const [i, d] = nejblizReky(x, z), y = REKA.body[i][1];
	if (d < 0.55 && i < REKA.usti + 4 && dj > JEZERO.r - 0.1) h = Math.min(h, d < 0.24 ? y - 0.09 : smes(y + 0.05, Math.max(h, y + 0.05), hladce((d - 0.24) / 0.31)));
	return h;
}
export const jeMore = (x, z) => x < pobrezi(z) - 0.1;
export const jeJezero = (x, z) => Math.hypot(x - JEZERO.x, z - JEZERO.z) < JEZERO.r - 0.05;
export const jeHora = (x, z) => teren(x, z) > 1.15;

// trsy trávy vpředu na louce: konce stébel, kde se sráží pára
export const TRAVA = [[-0.25, 3.05], [0.55, 3.3], [1.4, 3.15]].flatMap(([x, z], t) => Array.from({ length: 9 }, (_, i) => {
	const u = (i / 9) * Math.PI * 2 + t, r = i ? 0.16 + 0.05 * (i % 3) : 0, v = 0.42 + 0.1 * ((i * 5 + t) % 4) / 3, px = x + r * 0.5 * Math.cos(u), pz = z + r * 0.5 * Math.sin(u);
	return { pata: [px, teren(px, pz) - 0.03, pz], spicka: [x + r * 1.5 * Math.cos(u), teren(px, pz) + v, z + r * 1.5 * Math.sin(u)] };
}));
export const STROMY = [[-0.6, -0.4], [0.1, -1.3], [0.8, -0.6], [-0.9, -2.4], [1.5, -2.7], [2.5, 2.9], [3.3, 2.5], [-0.2, -3.1]].map(([x, z], i) => ({ x, z, y: teren(x, z), v: 0.75 + 0.12 * (i % 3) }));
