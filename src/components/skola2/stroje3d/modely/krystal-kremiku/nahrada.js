// Náhradní obrázek bez WebGL. Polohy atomů, elektronů a děr jsou z krystal.js, stejné jako v modelu.
import * as K from './krystal.js';

const INK = '#2b2a26', MODRA = '#1558b0', ZELENA = '#1b6b2d', CERV = '#c92a2a', f = (x) => x.toFixed(1);
const text = (x, y, t, b = INK, v = 24) => `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const elektron = (x, y, r = 12) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="#1c6fe0" stroke="#0b4f8a" stroke-width="2"/><path d="M${f(x - r / 2)},${f(y)}h${r}" stroke="#fff" stroke-width="3"/>`;
const dira = (x, y, r = 13) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="#fff" stroke="${ZELENA}" stroke-width="3"/><path d="M${f(x - r / 2)},${f(y)}h${r}M${f(x)},${f(y - r / 2)}v${r}" stroke="${ZELENA}" stroke-width="3"/>`;
const sipka = (x, y, s, b) => `<path d="M${f(x - 26 * s)},${f(y)}H${f(x + 14 * s)}M${f(x + 12 * s)},${f(y - 8)}L${f(x + 28 * s)},${f(y)}L${f(x + 12 * s)},${f(y + 8)}Z" fill="${b}" stroke="${b}" stroke-width="4"/>`;

/** Zdroj pod kouskem polovodiče: otoceno = kladný pól vlevo. */
function obvod(X, y0, y1, sir, otoceno) {
	const znak = (x, plus) => text(x, y1 - 16, plus ? '+' : '−', plus ? CERV : MODRA, 30);
	return `<path d="M${X - sir},${y0}V${y1}H${X + sir}V${y0}" fill="none" stroke="#d9773a" stroke-width="6" stroke-linejoin="round"/><rect x="${X - 46}" y="${y1 - 14}" width="46" height="28" fill="${otoceno ? '#d6393f' : '#2f6fbd'}"/><rect x="${X}" y="${y1 - 14}" width="46" height="28" fill="${otoceno ? '#2f6fbd' : '#d6393f'}"/>${znak(X - 66, otoceno)}${znak(X + 66, !otoceno)}`;
}
/** Krystal ve stejném natočení jako v modelu. */
function krystal(v, X, Y, m, primes, barvaPrimesi) {
	const p = (q) => { const [x, y, z] = K.doSceny(q); return [X + x * m, Y - y * m, z]; }, kusy = [];
	const zare = (z) => 0.45 + 0.55 * Math.min(1, Math.max(0, (z + 1.7) / 2.4)); // vzadu světlejší
	for (const b of K.VAZBY) { const a = p(v.atomy[b.atom]), c = b.soused >= 0 ? p(v.atomy[b.soused]) : p(v.atomy[b.atom].map((x, i) => x + 0.55 * b.smer[i])); kusy.push([(a[2] + c[2]) / 2 - 0.2, `<path d="M${f(a[0])},${f(a[1])}L${f(c[0])},${f(c[1])}" stroke="#98a2ac" stroke-width="${f(m * 0.11)}" opacity="${f(zare((a[2] + c[2]) / 2))}"/>`]); }
	v.atomy.forEach((q, i) => { const [x, y, z] = p(q); kusy.push([z, `<circle cx="${f(x)}" cy="${f(y)}" r="${f(m * K.R.atom)}" fill="${primes?.includes(i) ? barvaPrimesi : '#8fa7bf'}" stroke="${INK}" stroke-width="1.5" opacity="${f(zare(z))}"/>`]); });
	v.elektrony.forEach((e) => { if (e.chybi) return; const [x, y, z] = p(e.p); kusy.push([z + 0.1, `<circle cx="${f(x)}" cy="${f(y)}" r="${f(m * K.R.vazebny)}" fill="#5b9be6" opacity="${f(zare(z))}"/>`]); });
	for (const e of v.volne) { const [x, y] = p(e.p); kusy.push([9, elektron(x, y)]); } for (const e of v.diry) { const [x, y] = p(e.p); kusy.push([9, dira(x, y)]); }
	return kusy.sort((a, b) => a[0] - b[0]).map((k) => k[1]).join('');
}
function vlastni() {
	const d = K.dejVlastni(); d.nastav({ teplota: 'zahraty', zdroj: false }); for (let i = 0; i < 70 || d.pary.some((p) => p.stav !== 'zije' || p.q % 1); i++) d.krok(1 / 60); // okamžik, kdy nic nepřeskakuje: děr je tolik co elektronů
	const v = d.snimek(), m = 88;
	return `<svg viewBox="0 0 860 640" role="img" aria-label="Zahřátý krystal křemíku připojený ke zdroji. Volné elektrony se pohybují ke kladnému pólu, díry k zápornému.">${text(430, 32, 'Zahřátý krystal křemíku')}${obvod(430, 250, 585, 310, false)}<rect x="112" y="130" width="16" height="250" fill="#c3cad1" stroke="${INK}"/><rect x="732" y="130" width="16" height="250" fill="#c3cad1" stroke="${INK}"/>${krystal(v, 430, 265, m)}`
		+ `${sipka(270, 500, -1, ZELENA)}${text(270, 535, 'díry', ZELENA)}${sipka(590, 500, 1, '#1c6fe0')}${text(590, 535, 'volné elektrony', MODRA)}</svg>`;
}
function prechod(X, Y, otoceno, led) {
	const d = K.dejPrimesi(); d.nastav({ varianta: 'dioda', otoceno }); d.faze = 0.07; const v = d.snimek(), m = 50, uvnitr = (e) => Math.abs(e.p[0]) < 2.95 && (otoceno || Math.abs(e.p[0]) > 0.4), h = d.vrstva() * m, L = K.XK * m, V = 62;
	const r = (x, s, b) => `<rect x="${f(x)}" y="${Y - V}" width="${f(s)}" height="${2 * V}" fill="${b}" stroke="${INK}" stroke-width="2"/>`;
	return `${obvod(X, Y, Y + 125, L + 12, otoceno)}${r(X - L, L, '#ffd3dc')}${r(X, L, '#f3e6c8')}${r(X - h, 2 * h, '#adb5bd')}${v.volne.filter(uvnitr).map((e) => elektron(X + e.p[0] * m, Y - e.p[1] * 62, 10)).join('')}${v.diry.filter(uvnitr).map((e) => dira(X + e.p[0] * m, Y - e.p[1] * 62, 10)).join('')}${text(X - 110, Y - V - 10, 'typ N', '#a61e4d', 21)}${text(X + 110, Y - V - 10, 'typ P', '#6b4e16', 21)}${text(X, Y - V - 34, led, INK, 21)}`;
}
function primesi() {
	const kus = (varianta) => { const d = K.dejPrimesi(); d.nastav({ varianta: 'dioda' }); d.nastav({ varianta, zapojeno: false }); return d.snimek(); };
	return `<svg viewBox="0 0 860 720" role="img" aria-label="Nahoře krystal typu N s fosforem a typu P s hliníkem. Dole přechod PN v propustném a závěrném směru.">${text(215, 34, 'Typ N: fosfor, volné elektrony')}${text(645, 34, 'Typ P: hliník, díry')}`
		+ `${krystal(kus('n'), 215, 190, 58, K.PRIMES, '#f08c00')}${krystal(kus('p'), 645, 190, 58, K.PRIMES, '#ae3ec9')}`
		+ `${prechod(215, 520, false, 'propustný směr: proud prochází')}${prechod(645, 520, true, 'závěrný směr: proud neprochází')}</svg>`;
}
export const nahrada = (nastaveni) => (nastaveni === 'vlastni' ? vlastni() : primesi());
