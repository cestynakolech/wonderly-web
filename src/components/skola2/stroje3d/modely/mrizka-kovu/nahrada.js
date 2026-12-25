// Náhradní obrázek bez WebGL: podélný řez drátem v obvodu. Rozměry jsou z rozmery.js.
import * as Z from './rozmery.js';

const INK = '#2b2a26', M = 50, X = (x) => 430 + x * M, f = (n) => n.toFixed(1);
const text = (x, y, t, b = INK, v = 24) => `<text x="${f(x)}" y="${f(y)}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const cislo = (n, x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="15" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="${f(x)}" y="${f(y + 7)}" text-anchor="middle" font-size="19" font-weight="bold" fill="${INK}">${n}</text>`;
const sipka = (x0, x1, y, b, w = 9) => { const s = Math.sign(x1 - x0); return `<path d="M${f(x0)},${f(y)}H${f(x1 - s * w * 2)}" stroke="${b}" stroke-width="${w}"/><path d="M${f(x1)},${f(y)}l${f(-s * w * 2.4)},${f(-w * 1.5)}v${f(w * 3)}z" fill="${b}"/>`; };

/** Kousek drátu v řezu: řady atomů, elektrony se šipkou doprava. */
function drat(L, vysky, Y, slitina, elektrony) {
	const r = Math.max(...vysky) + 0.62, x0 = X(-L / 2), s = L * M;
	let o = `<rect x="${f(x0)}" y="${f(Y - r * M)}" width="${f(s)}" height="${f(2 * r * M)}" fill="${slitina ? '#e3e8ea' : '#f7e3cf'}" stroke="${INK}" stroke-width="3"/>`;
	for (let i = 0; i < L; i++) for (const y of vysky) o += `<circle cx="${f(X(i + 0.5 - L / 2))}" cy="${f(Y - y * M)}" r="13" fill="${slitina && (i * 7 + Math.round(y * 3 + 9)) % 5 < 2 ? '#8b9aa5' : '#d9773a'}" stroke="${INK}" stroke-width="1.5"/>`;
	for (const [x, y] of elektrony) o += sipka(X(x) + 6, X(x) + 34, Y - y * M, '#1c6fe0', 4) + `<circle cx="${f(X(x))}" cy="${f(Y - y * M)}" r="8" fill="#1c6fe0"/>`;
	return o;
}
function obvod(L, r, Y, spodni, zarovka) {
	const y = Y + spodni, [a, b] = Z.OBVOD.spinac.map(X), B = Z.OBVOD.baterie, k = X(Z.OBVOD.zarovka);
	return `<path d="M${f(X(-L / 2))},${f(Y + r * M)}L${f(X(-6))},${y}H${f(zarovka ? a : b)}M${f(b)},${y}H${f(X(6))}L${f(X(L / 2))},${f(Y + r * M)}" fill="none" stroke="#c8692b" stroke-width="7" stroke-linejoin="round"/>`
		+ (!zarovka ? '' : `<rect x="${f(a - 10)}" y="${y + 6}" width="${f(b - a + 20)}" height="12" fill="#2f6fbd" stroke="${INK}" stroke-width="2"/><path d="M${f(a)},${y}H${f(b)}" stroke="#868e96" stroke-width="9"/>`)
		+ `<rect x="${f(X(-B))}" y="${y - 28}" width="${f(2 * B * M)}" height="56" rx="6" fill="#2b8a3e" stroke="${INK}" stroke-width="3"/><rect x="${f(X(B))}" y="${y - 12}" width="10" height="24" fill="#d8b24a" stroke="${INK}" stroke-width="2"/>`
		+ text(X(-B) + 24, y + 11, '−', '#fff', 36) + text(X(B) - 24, y + 11, '+', '#fff', 32)
		+ (zarovka ? `<circle cx="${f(k)}" cy="${y - 34}" r="26" fill="#ffd43b" stroke="${INK}" stroke-width="3"/><rect x="${f(k - 13)}" y="${y - 10}" width="26" height="18" fill="#4a5260"/>` : '');
}
const EL = [[-5.0, 1.0], [-3.0, 0], [-1.05, -1.0], [0.95, 1.0], [2.9, 0], [4.0, -1.0], [-4.05, -1.0], [-1.9, 1.0], [1.9, -1.0], [0, 0]];

function obrazek(nastaveni) {
	const popisky = nastaveni === 'vznik' ? 'svorka' : 'pól', Y = 250, r = 2.12, y = 195;
	return text(430, 34, nastaveni === 'vznik' ? 'Uvnitř drátu: atomy kovu a volné elektrony' : 'Elektrony narážejí do částic mřížky', INK, 25)
		+ sipka(560, 760, 72, '#1c6fe0') + text(400, 80, 'elektrony: od − k +', '#1558b0') + sipka(760, 560, 112, '#e8590c') + text(400, 120, 'dohodnutý směr proudu: od + k −', '#b93c08', 22)
		+ drat(12, [-1.5, -0.5, 0.5, 1.5], Y, false, EL) + obvod(12, r, Y, y, true)
		+ text(X(-4.6), Y + 145, '− ' + popisky, '#1558b0') + text(X(4.75), Y + 145, '+ ' + popisky, '#c92a2a')
		+ cislo(1, X(-2.5), Y - 75) + cislo(2, X(3.5), Y) + cislo(3, X(5.75), Y + 92) + cislo(4, X(0), Y + y) + cislo(5, X(Z.OBVOD.zarovka), Y + y - 34) + cislo(6, X(-3.8), Y + y - 28);
}
function rozmery() {
	const radek = (Y, L, vysky, r, t, el) => drat(L, vysky, Y, true, el) + text(430, Y - r * M - 14, t, INK, 23);
	return radek(110, 4, [-0.5, 0.5], 1.12, 'délka 12 m, průřez 1 mm²: R = 6 Ω', [[-1, 0], [0.9, 0]])
		+ radek(290, 8, [-0.5, 0.5], 1.12, 'delší drát: 24 m, 1 mm²: R = 12 Ω', [[-3, 0], [-1, 0], [1, 0], [2.9, 0]])
		+ radek(520, 4, [-1.5, -0.5, 0.5, 1.5], 2.12, 'tlustší drát: 12 m, 3 mm²: R = 2 Ω', [[-1, 0], [0.9, 0], [-0.05, 1], [-1.6, -1], [0, -1], [-1.6, 1]])
		+ obvod(4, 2.12, 520, 200, false) + text(X(-4.6), 640, '− pól', '#1558b0') + text(X(4.6), 640, '+ pól', '#c92a2a')
		+ cislo(1, X(1.5), 495) + cislo(2, X(-1), 520) + cislo(3, X(-1.75), 610) + cislo(4, X(0), 720);
}
export const nahrada = (nastaveni) => nastaveni === 'rozmery'
	? `<svg viewBox="0 0 860 765" role="img" aria-label="Tři dráty z konstantanu v řezu: krátký tenký, dvakrát delší a třikrát tlustší. Delší má větší odpor, tlustší menší. Díly jsou očíslované.">${rozmery()}</svg>`
	: `<svg viewBox="0 0 860 490" role="img" aria-label="Řez drátem zapojeným do obvodu s baterií, spínačem a žárovkou. Elektrony se pohybují od záporného pólu ke kladnému, dohodnutý směr proudu je opačný. Díly jsou očíslované.">${obrazek(nastaveni)}</svg>`;
