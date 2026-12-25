// Náhradní obrázek bez WebGL: hranol se stínítkem, spojka a kapka v řezu. Dráhy i míchání barev počítá fyzika.js.
import * as F from './fyzika.js';

const c = (v) => v.toFixed(1), KRESBA = { sirka: 860, vyska: 600 };
const text = (x, y, t, b = '#fff', v = 18, kde = 'middle') => `<text x="${x}" y="${y}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const hex = (b) => '#' + b.map((x) => Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('');
/** Svazek jako čtyřúhelníky v barvě, která v daném místě opravdu je; sousední stejné barvy se spojí. */
function pas(P, drahy, sirka, dilky, K = 9) {
	const R = F.svazek(drahy, sirka, dilky, K), bod = (r, k) => P([0, 1].map((i) => r.a[i] + (r.b[i] - r.a[i]) * k)).map(c).join(','), ven = [];
	for (let i = 1; i < R.length; i++) if (R[i].usek === R[i - 1].usek) for (let j = 0; j < K; ) { const u = (x) => hex(R[i].barvy[x < K / 2 ? x : x + 1]), b = u(j); let q = j + 1; while (q < K && u(q) === b) q++; ven.push(`<path d="M${bod(R[i - 1], j / K)}L${bod(R[i], j / K)} ${bod(R[i], q / K)} ${bod(R[i - 1], q / K)}Z" fill="${b}" stroke="${b}" stroke-width=".5"/>`); j = q; }
	return ven.join('');
}
function hranol(X0, Y0, m, spojka) {
	const P = ([x, y]) => [X0 + x * m, Y0 - y * m], { stred, otvor } = F.SPOJKA, kraj = (S, k) => P([0, 1].map((i) => S[i] + F.PRICNE[i] * k)).map(c), r = c(F.SPOJKA.R * m);
	return `<polygon points="${F.vrcholy(0).map((p) => P(p).map(c).join(',')).join(' ')}" fill="#a5d8ff" fill-opacity=".35" stroke="#d0ebff" stroke-width="2"/>`
		+ (spojka ? `<path d="M${kraj(stred, otvor)}A${r} ${r} 0 0 1 ${kraj(stred, -otvor)}A${r} ${r} 0 0 1 ${kraj(stred, otvor)}Z" fill="#74c0fc" fill-opacity=".45" stroke="#d0ebff" stroke-width="2"/>` : '')
		+ `<path d="M${kraj(F.STINITKO.stred, 4)}L${kraj(F.STINITKO.stred, -4)}" stroke="#dee2e6" stroke-width="7"/>` + pas(P, (nm, b) => F.paprsekHranolem(nm, b, 0, spojka), F.SVAZEK.sirka, spojka ? [1, 2, 4, 1, 7] : [1, 2, 8]);
}
export function nahrada() {
	const m = 11.5, K = ([x, y]) => [660 + x * 9.2, 395 - y * 9.2];
	return `<svg viewBox="0 0 ${KRESBA.sirka} ${KRESBA.vyska}" role="img" aria-label="Nahoře hranol rozloží bílé světlo na barvy od červené po fialovou. Vlevo dole spojka složí barvy zpět do bílého světla. Vpravo dole se světlo v kapce láme, odrazí a znovu láme."><rect width="${KRESBA.sirka}" height="${KRESBA.vyska}" fill="#1b212b"/>`
		+ text(150, 34, 'Hranol rozloží světlo', '#fff', 21) + hranol(130, 95, m, false) + text(70, 172, 'bílé světlo') + text(448, 215, 'červená', '#ff8787', 18, 'start') + text(352, 275, 'fialová', '#d0a5ff', 18, 'end')
		+ text(150, 328, 'Spojka barvy složí', '#fff', 21) + hranol(130, 385, m, true) + text(375, 575, 'zase bílé světlo', '#fff', 18, 'end')
		+ text(660, 275, 'Kapka: lom, odraz, lom', '#fff', 21) + `<circle cx="660" cy="395" r="${c(F.KAPKA.R * 9.2)}" fill="#74c0fc" fill-opacity=".3" stroke="#d0ebff" stroke-width="2"/>` + pas(K, F.paprsekKapkou, F.KAPKA.sirka, [1, 3, 3, 7])
		+ text(622, 333, 'lom', '#ffe066', 18, 'end') + text(722, 372, 'odraz', '#ffe066', 18, 'start') + text(682, 470, 'lom', '#ffe066', 18, 'start') + text(592, 560, 'červená', '#ff8787', 18, 'start') + text(556, 505, 'fialová', '#d0a5ff', 18, 'end') + '</svg>';
}
