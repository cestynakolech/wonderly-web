// Náhradní obrázky bez WebGL: tři teploměry při 25 °C a termostat sepnutý i rozpojený.
import { KRUH, spirala, uhelRucicky, oblouk, stupne } from './vypocet.js';
const INK = '#2b2a26', T = 25, f = (x) => +x.toFixed(1);
const text = (x, y, s, v = 25, kde = 'middle', b = INK) => `<text x="${x}" y="${y}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${b}">${s}</text>`;
const kus = (d, b, w = 3) => `<path d="${d}" fill="${b}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const cara = (d, b, w, konec = 'round') => `<path d="${d}" fill="none" stroke="${b}" stroke-width="${w}" stroke-linecap="${konec}" stroke-linejoin="round"/>`;
const barva = (t) => (t < 0 ? '#1864ab' : t > 0 ? '#c92a2a' : INK);
const cislo = (t) => (t < 0 ? '\u2212' : '') + Math.abs(t);

function teplomery() {
	// kapalinový: 3 px na stupeň
	const y = (t) => 205 - 3 * t; let s = kus('M50,38h150v330h-150z', '#fdfcf7') + kus('M78,60a10,10 0 0 1 20,0V316a22,22 0 1 1 -20,0z', '#d0ebff');
	s += `<circle cx="88" cy="336" r="17" fill="#e03131"/>` + cara(`M88,330V${y(T)}`, '#e03131', 9, 'butt');
	for (let t = -30; t <= 50; t += 5) s += cara(`M102,${y(t)}h${t % 10 ? 9 : 18}`, INK, t % 10 ? 1.5 : 3) + (t % 10 ? '' : text(156, y(t) + 7, cislo(t), 24, 'middle', barva(t)));
	// bimetalový
	const C = [375, 200], R = 125, bod = (t, r) => { const a = (uhelRucicky(t) * Math.PI) / 180; return [f(C[0] + r * Math.sin(a)), f(C[1] - r * Math.cos(a))]; };
	s += `<circle cx="${C[0]}" cy="${C[1]}" r="${R + 14}" fill="#fdfcf7" stroke="${INK}" stroke-width="4"/>`;
	for (let t = KRUH.od; t <= KRUH.do; t += 10) { const [x, z] = bod(t, R - 16); s += cara(`M${bod(t, 78)}L${bod(t, 90)}`, INK, 3) + text(x, z + 7, cislo(t), 23, 'middle', barva(t)); }
	const q = spirala(T), sp = (o) => 'M' + Array.from({ length: 121 }, (_, i) => { const [x, z, nx, nz] = q(i / 120); return `${f(C[0] + 64 * (x + nx * o))},${f(C[1] - 64 * (z + nz * o))}`; }).join('L');
	s += cara(sp(0.045), '#868e96', 6) + cara(sp(-0.045), '#f08c00', 6) + cara(`M${C}L${bod(T, 84)}`, INK, 6) + `<circle cx="${C[0]}" cy="${C[1]}" r="10" fill="${INK}"/>`;
	// digitální
	s += kus('M556,80h140a12,12 0 0 1 12,12v76a12,12 0 0 1 -12,12h-140a12,12 0 0 1 -12,-12v-76a12,12 0 0 1 12,-12z', '#495057') + kus('M562,98h128v64h-128z', '#dbe4c9') + text(626, 142, stupne(T), 34) + kus('M616,180h20v160a10,14 0 0 1 -20,0z', '#ced4da') + cara('M623,182V322M629,182V322', '#f08c00', 2) + kus('M620,318h12v22h-12z', '#2f9e44', 2);
	s += text(125, 28, 'kapalinový') + text(375, 28, 'bimetalový') + text(626, 28, 'digitální') + text(536, 336, 'čidlo', 24) + cara('M566,330L612,330', INK, 2);
	return `<svg viewBox="0 0 750 400" role="img" aria-label="Tři teploměry ve stejném vzduchu ukazují 25 °C: kapalinový, bimetalový a digitální.">${s}</svg>`;
}

function termostat() {
	const jeden = (x0, uhel, sepnuto) => {
		const M = 48, y0 = 220, o = oblouk(uhel), pas = (d) => 'M' + Array.from({ length: 31 }, (_, i) => { const [x, y, nx, ny] = o(i / 30); return `${f(x0 + 50 + M * (x + nx * d))},${f(y0 - M * (y + ny * d))}`; }).join('L'), [kx, ky] = o(0.96), px = f(x0 + 50 + M * kx), py = f(y0 - M * ky);
		return cara(`M${x0 + 10},${y0}h30M${x0 + 10},120h50M${x0 + 200},120H${x0 + 271}`, '#c92a2a', 6) + cara(`M${x0 + 60},120` + Array.from({ length: 7 }, () => 'q5,-30 10,0t10,0').join(''), sepnuto ? '#e8590c' : '#495057', 7)
			+ kus(`M${x0 + 24},${y0 - 28}h30v56h-30z`, '#b08043') + cara(pas(0.12), '#f08c00', 12) + cara(pas(-0.12), '#868e96', 12)
			+ kus(`M${px - 7},${f(py - 26)}h14v13h-14z`, '#dee2e6', 2) + cara(`M${x0 + 271},120V184`, INK, 6) + kus(`M${x0 + 261},182h20v12h-20z`, '#dee2e6', 2) + kus(`M${x0 + 250},84h42v22h-42z`, '#4dabf7');
	};
	return `<svg viewBox="0 0 750 380" role="img" aria-label="Termostat ve dvou stavech: vlevo se pásek opírá o kontakt a obvod je sepnutý, vpravo se zahřátý pásek ohnul dolů a obvod je rozpojený.">${jeden(20, 0, true)}${jeden(400, 0.46, false)}<path d="M375,20V360" stroke="${INK}" stroke-width="2" stroke-dasharray="8 8"/>
${text(187, 40, 'Obvod je sepnutý.')}${text(562, 40, 'Obvod je rozpojený.')}${text(187, 326, 'Topné těleso hřeje.', 24)}${text(562, 326, 'Pásek se ohnul.', 24)}${text(130, 80, 'topné těleso', 24)}${text(510, 80, 'topné těleso', 24)}${text(562, 360, 'Oranžový kov se roztahuje více.', 24)}</svg>`;
}
export const nahrada = (nastaveni) => (nastaveni === 'termostat' ? termostat() : teplomery());
