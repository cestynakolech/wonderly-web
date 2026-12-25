// Povrchy těles: počítané vlastním kódem, žádné stažené obrázky. Vrací plátno pro CanvasTexture.
const W = 512, H = 256, TAU = Math.PI * 2;

const nahoda = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 61); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const hladce = (t) => t * t * (3 - 2 * t);
function sum(x, y, z) { // hladký šum 0–1 v prostoru: na kouli nemá šev
	const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = hladce(x - i), v = hladce(y - j), w = hladce(z - k);
	const q = (a, b, t) => a + (b - a) * t, r = (dz) => q(q(nahoda(i, j, k + dz), nahoda(i + 1, j, k + dz), u), q(nahoda(i, j + 1, k + dz), nahoda(i + 1, j + 1, k + dz), u), v);
	return q(r(0), r(1), w);
}
const vrstvy = (x, y, z, n = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < n; i++) { s += a * sum(x * f + i * 17, y * f, z * f); a /= 2; f *= 2; } return s / (1 - 0.5 ** n); };
const barva = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const smes = (a, b, t) => a.map((x, i) => x + (b[i] - x) * Math.min(1, Math.max(0, t)));
/** Barva podle šířky z tabulky [sin šířky, barva]. */
const pruhy = (tab) => { const q = tab.map(([y, b]) => [y, barva(b)]); return (y) => { for (let i = 1; i < q.length; i++) if (y <= q[i][0]) return smes(q[i - 1][1], q[i][1], (y - q[i - 1][0]) / (q[i][0] - q[i - 1][0])); return q[q.length - 1][1]; }; };

function plocha(f) {
	const c = document.createElement('canvas'); c.width = W; c.height = H;
	const g = c.getContext('2d', { willReadFrequently: true }), o = g.createImageData(W, H);
	for (let j = 0; j < H; j++) {
		const s = Math.PI / 2 - ((j + 0.5) / H) * Math.PI, cs = Math.cos(s), y = Math.sin(s);
		for (let i = 0; i < W; i++) { const d = ((i + 0.5) / W) * TAU, b = f(cs * Math.cos(d), y, cs * Math.sin(d), d, s), q = (j * W + i) * 4; o.data[q] = b[0]; o.data[q + 1] = b[1]; o.data[q + 2] = b[2]; o.data[q + 3] = 255; }
	}
	g.putImageData(o, 0, 0); return c;
}

// ── Země: hrubé obrysy světadílů [délka, šířka] ──
const PEVNINY = [
	[[-168, 66], [-140, 70], [-110, 73], [-80, 73], [-62, 58], [-55, 50], [-70, 43], [-76, 35], [-81, 26], [-90, 30], [-97, 26], [-95, 17], [-84, 10], [-78, 8], [-92, 14], [-105, 20], [-115, 30], [-124, 40], [-125, 49], [-140, 60], [-160, 58]],
	[[-78, 8], [-62, 10], [-50, 0], [-35, -7], [-40, -22], [-55, -35], [-66, -45], [-70, -54], [-75, -48], [-71, -30], [-71, -18], [-81, -5]],
	[[-17, 15], [-16, 27], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -5], [40, -16], [33, -26], [20, -35], [13, -20], [9, 0], [8, 5], [-8, 5]],
	[[-9, 37], [-9, 43], [-2, 44], [-4, 48], [8, 54], [10, 58], [6, 60], [14, 67], [28, 71], [45, 67], [70, 72], [105, 77], [140, 73], [178, 68], [165, 60], [156, 52], [140, 54], [130, 43], [122, 39], [121, 30], [108, 20], [106, 10], [100, 13], [103, 2], [98, 8], [94, 17], [88, 22], [80, 8], [73, 20], [62, 25], [57, 26], [48, 30], [58, 20], [44, 12], [35, 29], [36, 36], [27, 37], [22, 38], [14, 45], [18, 40], [8, 44], [3, 42], [0, 38]],
	[[114, -22], [122, -18], [131, -12], [137, -15], [142, -11], [153, -27], [149, -38], [138, -34], [125, -33], [115, -35]],
	[[-5, 50], [1, 52], [-3, 58], [-6, 57]], [[131, 32], [140, 36], [143, 43], [138, 38]], [[44, -24], [50, -16], [48, -25]], [[167, -46], [178, -38], [173, -42]], [[96, 5], [105, -5], [102, 0]], [[109, 1], [117, 6], [116, -4]], [[132, -2], [147, -6], [150, -10], [138, -8]], [[106, -6], [115, -8], [106, -8]],
];
const GRONSKO = [[-55, 60], [-43, 60], [-22, 70], [-20, 80], [-45, 83], [-65, 78]];
function zeme() {
	const m = document.createElement('canvas'); m.width = W; m.height = H;
	const g = m.getContext('2d', { willReadFrequently: true });
	const kresli = (b, f) => { g.fillStyle = f; g.beginPath(); b.forEach(([d, s], i) => g[i ? 'lineTo' : 'moveTo'](((d + 180) / 360) * W, ((90 - s) / 180) * H)); g.fill(); };
	PEVNINY.forEach((p) => kresli(p, '#ff0000')); kresli(GRONSKO, '#0000ff');
	const maska = g.getImageData(0, 0, W, H).data, more = barva('#1d5fa8'), les = barva('#4f9a4a'), poust = barva('#d3b26f'), led = barva('#f4f8fb');
	return plocha((x, y, z, d, s) => {
		const i = Math.min(W - 1, Math.floor((d / TAU) * W)), j = Math.min(H - 1, Math.floor((0.5 - s / Math.PI) * H)), q = (j * W + i) * 4, n = vrstvy(x * 3 + 9, y * 3, z * 3), st = Math.abs(s) * 57.3;
		let b = smes(more, barva('#2f7fcb'), n - 0.2);
		if (maska[q] > 100) b = smes(les, poust, (1 - Math.abs(st - 24) / 14) * 1.2 + (n - 0.5) * 1.5);
		if (maska[q + 2] > 100 || s * 57.3 < -70 + n * 5 || s * 57.3 > 80 - n * 5) b = led;
		return smes(b, barva('#ffffff'), (vrstvy(x * 2.5 + 40, y * 5, z * 2.5) - 0.56) * 4.5); // mraky
	});
}

function krater() {
	const k = []; for (let i = 0; i < 70; i++) { const u = nahoda(i, 1, 5) * 2 - 1, d = nahoda(i, 2, 5) * TAU, c = Math.sqrt(1 - u * u); k.push([c * Math.cos(d), u, c * Math.sin(d), 0.035 + 0.13 * nahoda(i, 3, 5) ** 3]); }
	const a = barva('#8d8a86'), b = barva('#bdb8b0');
	return plocha((x, y, z) => {
		let v = vrstvy(x * 4, y * 4, z * 4);
		for (const [p, q, r, R] of k) { const c = x * p + y * q + z * r; if (c < 0.98 - R * 0.6) continue; const t = Math.acos(Math.min(1, c)) / R; if (t < 0.8) v -= 0.4 * (1 - t * 0.5); else if (t < 1.1) v += 0.4; }
		return smes(a, b, v).map((q) => q * (v < 0 ? 0.75 : 1));
	});
}
const venuse = () => { const a = barva('#cf9f4e'), b = barva('#f6e3b0'); return plocha((x, y, z) => smes(a, b, vrstvy(x * 1.6 + y, y * 6 + vrstvy(x * 2, y * 2, z * 2) * 2, z * 1.6) * 1.7 - 0.35)); };
const mars = () => { const a = barva('#7d3a22'), b = barva('#d9713f'), c = barva('#eaa06a'), led = barva('#f7f1ea'); return plocha((x, y, z) => { const n = vrstvy(x * 2.2 + 3, y * 2.2, z * 2.2, 5); return y > 0.955 - n * 0.03 || y < -0.965 + n * 0.03 ? led : n < 0.5 ? smes(a, b, (n - 0.34) * 6) : smes(b, c, (n - 0.5) * 4); }); };
const jupiter = () => {
	const p = pruhy([[-1, '#9c8168'], [-0.8, '#b79a7c'], [-0.62, '#e6d3b5'], [-0.5, '#c99a6c'], [-0.42, '#f1e2c8'], [-0.3, '#a9623c'], [-0.16, '#b9744a'], [-0.09, '#f4e8d2'], [0.08, '#f6ecd9'], [0.14, '#a65c38'], [0.27, '#b87047'], [0.34, '#eedcbd'], [0.48, '#c79c72'], [0.6, '#e2cba9'], [0.8, '#b1957a'], [1, '#94806c']]);
	const ruda = barva('#c2401f'), lem = barva('#f5e6cf');
	return plocha((x, y, z, d, s) => {
		const v = vrstvy(x * 2, y * 9, z * 2) - 0.5; let b = smes(p(y + v * 0.07), barva('#ffffff'), (vrstvy(x * 5, y * 16, z * 5) - 0.5) * 0.5);
		const t = Math.hypot((d - 4.35) / 0.3, (s + 0.38) / 0.16); // Velká rudá skvrna
		if (t < 1) b = smes(ruda, barva('#d9683f'), t * 0.6); else if (t < 1.3) b = smes(lem, b, (t - 1) / 0.3); return b;
	});
};
const saturn = () => { const p = pruhy([[-1, '#b79a5e'], [-0.7, '#d3b777'], [-0.45, '#ead6a0'], [-0.25, '#d9bd7d'], [0, '#f3e4b8'], [0.22, '#dcc184'], [0.45, '#ecd9a5'], [0.7, '#cfb274'], [1, '#a98d57']]); return plocha((x, y, z) => p(y + (vrstvy(x, y * 7, z) - 0.5) * 0.05)); };
const uran = () => { const p = pruhy([[-1, '#7cc9cd'], [-0.3, '#95dcdc'], [0.4, '#a4e4e2'], [1, '#c4efec']]); return plocha((x, y) => p(y)); };
const neptun = () => { const p = pruhy([[-1, '#2f4fb4'], [-0.5, '#3f63d2'], [-0.2, '#355acb'], [0.2, '#4b74e6'], [0.6, '#3b5ecb'], [1, '#2c49a6']]); return plocha((x, y, z) => smes(p(y + (vrstvy(x, y * 6, z) - 0.5) * 0.12), barva('#dfe8ff'), (vrstvy(x * 1.6 + 5, y * 14, z * 1.6) - 0.64) * 4)); };
const slunce = () => {
	const a = barva('#ff9a1f'), b = barva('#ffd84a'), tma = barva('#a34a08'), sk = [[0.8, 0.35, 0.05], [2.2, -0.3, 0.07], [4.3, 0.2, 0.055], [4.62, 0.27, 0.035], [5.3, -0.36, 0.05], [3.4, 0.42, 0.04]];
	return plocha((x, y, z, d, s) => { const c = smes(a, b, vrstvy(x * 7, y * 7, z * 7) * 1.7 - 0.3); const t = Math.min(...sk.map(([p, q, r]) => Math.hypot((d - p) * Math.cos(s), s - q) / r)); return t < 1.4 ? smes(tma, c, (t - 0.6) / 0.8) : c; }); // tmavší sluneční skvrny
};
/** Měkká záře kolem Slunce. */
export function zare() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 14, 64, 64, 64); q.addColorStop(0, 'rgba(255,200,70,.9)'); q.addColorStop(0.35, 'rgba(255,160,40,.35)'); q.addColorStop(1, 'rgba(255,140,20,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c; }

export const POVRCHY = { merkur: krater, venuse, zeme, mars, jupiter, saturn, uran, neptun, slunce };
/** Barvy řezu od středu k okraji [poloměr, barva]; u kamenných je na okraji ostrá vrstva pevného povrchu, u plynných jen plynulý přechod. */
export const REZ = {
	merkur: ['#a08d7c', '#4b423a'], venuse: ['#c79a62', '#5d3f1c'], zeme: ['#b3855a', '#3f3020'], mars: ['#c4805a', '#5a2614'],
	jupiter: ['#a8683f', '#f0d9b5'], saturn: ['#b08a45', '#f3e4b8'], uran: ['#3f9aa3', '#c4efec'], neptun: ['#1f3a94', '#8fa9f5'],
};
