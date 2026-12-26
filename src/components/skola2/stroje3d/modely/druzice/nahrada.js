// Náhradní obrázky bez WebGL. Dráhy i délky šipek jsou z vypocet.js.
import * as V from './vypocet.js';

const INK = '#2b2a26', F = '#e8431c', FT = '#b02a0c', f = (x) => x.toFixed(1);
const text = (x, y, t, b = INK, v = 22, kde = 'middle') => `<text x="${f(x)}" y="${f(y)}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const sipka = (x, y, dx, dy, b = F) => { const l = Math.hypot(dx, dy), u = dx / l, v = dy / l, k = Math.min(18, l * 0.6), a = x + dx, c = y + dy; return `<path d="M${f(x)},${f(y)}L${f(a - u * k)},${f(c - v * k)}" stroke="${b}" stroke-width="7"/><path d="M${f(a)},${f(c)}L${f(a - u * k - v * k * 0.6)},${f(c - v * k + u * k * 0.6)}L${f(a - u * k + v * k * 0.6)},${f(c - v * k - u * k * 0.6)}Z" fill="${b}"/>`; };
const zeme = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#a5d8ff" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="6" fill="${INK}"/>${text(x, y + 30, 'střed Země')}`;
const sonda = (x, y, u = 0) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(u)})"><path d="M-34,-9h20v18h-20zM14,-9h20v18h-20z" fill="#4263eb" stroke="${INK}" stroke-width="2"/><rect x="-13" y="-13" width="26" height="26" fill="#ffc078" stroke="${INK}" stroke-width="3"/></g>`;
const clovek = (x, y, u, b, v = 1) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(u)}) scale(${v})" stroke="${INK}" stroke-width="3"><path d="M-7,0L-4,-26M7,0L4,-26M8,-42L32,-46M-8,-42L-18,-24" fill="none" stroke-width="6"/><rect x="-10" y="-50" width="20" height="28" rx="7" fill="${b}"/><circle cy="-62" r="11" fill="#f1c9a5"/></g>`;
/** Loď nebo stanice zevnitř s kosmonautem. */
const uvnitr = (y, co) => `<rect x="150" y="${y}" width="500" height="190" rx="60" fill="#e9ecef" stroke="${INK}" stroke-width="4"/>${clovek(500, y + 122, 20, '#4dabf7', 1.1)}${sipka(300, y + 85, 0, 145)}${sipka(511, y + 90, 0, 145)}${text(290, y + 252, `síla na ${co}`, FT)}${text(525, y + 252, 'síla na kosmonauta', FT)}<path d="M40,${y + 330}Q400,${y + 235} 760,${y + 330}Z" fill="#a5d8ff" stroke="${INK}" stroke-width="3"/>${text(400, y + 318, 'Země')}`;

function druzice() {
	const jedna = (x, d, napis, n) => { const l = V.sila(d) / V.sila(V.NIZKO) * 100, y = 420 - d * 130; return `${zeme(x, 420, 130)}${sipka(x, y, 0, l)}${sonda(x, y)}${text(x, y - 34, napis)}${n}`; };
	return `<svg viewBox="0 0 800 900" role="img" aria-label="Sonda o hmotnosti 100 kilogramů na povrchu Země a ve velké výšce. Šipka síly míří do středu Země, ve výšce je kratší. Dole kosmonaut v kosmické lodi, síla působí na loď i na kosmonauta.">${jedna(200, V.NIZKO, 'na povrchu', text(250, 274, 'Fg = 1 000 N', FT, 22, 'start'))}${jedna(600, V.VYSOKO, 'velká výška', text(620, 200, 'menší Fg', FT, 22, 'start'))}${uvnitr(570, 'loď')}</svg>`;
}
function sestka() {
	const x = 400, y = 260, r = 140, deti = [['#4dabf7', 0], ['#ff6b6b', 90], ['#69db7c', 180], ['#ffd43b', 270]].map(([b, u]) => { const a = (u * Math.PI) / 180, w = a + 0.25, h = r + 38; return clovek(x + r * Math.sin(a), y - r * Math.cos(a), u, b) + sipka(x + h * Math.sin(w), y - h * Math.cos(w), -70 * Math.sin(w), 70 * Math.cos(w)) + `<circle cx="${f(x + h * Math.sin(w))}" cy="${f(y - h * Math.cos(w))}" r="9" fill="#fff" stroke="${INK}" stroke-width="3"/>`; }).join('');
	return `<svg viewBox="0 0 800 880" role="img" aria-label="Čtyři děti stojí na různých stranách Země a pouštějí míčky. Šipky síly u všech míčků míří do středu Země. Dole kosmonaut ve stanici, síla působí na stanici i na kosmonauta.">${zeme(x, y, r)}${deti}${text(555, 70, 'gravitační síla', FT, 22, 'start')}${uvnitr(540, 'stanici')}</svg>`;
}
function kosmonautika() {
	const x = 400, y = 250, M = 145, X = (b) => x + b[0] * M, Y = (b) => y - b[1] * M, cara = (id, b) => `<path d="M${V.draha(id, 60).map((q) => `${f(X(q))},${f(Y(q))}`).join('L')}" fill="none" stroke="${b}" stroke-width="5"/>`, q = V.vrhVeFazi('druzice', 0.8), p = [q.x, q.y], l = (0.6 * M * q.F) / q.d;
	const [a, b] = ['pomalu', 'rychleji'].map((id) => V.draha(id, 60).at(-1));
	return `<svg viewBox="0 0 800 870" role="img" aria-label="Tři dráhy tělesa vypuštěného vodorovně. Při malé rychlosti dopadne blízko, při větší dál, dost rychlá družice Zemi obíhá. Dole kosmonaut ve stanici ISS, síla působí na stanici i na kosmonauta.">${zeme(x, y, M)}${cara('druzice', '#2b8a3e')}${cara('rychleji', '#1971c2')}${cara('pomalu', '#7048e8')}<circle cx="${f(X(a))}" cy="${f(Y(a))}" r="8" fill="#7048e8"/><circle cx="${f(X(b))}" cy="${f(Y(b))}" r="8" fill="#1971c2"/>${sipka(X(p), Y(p), -q.x * l, q.y * l)}${sonda(X(p), Y(p), (Math.atan2(q.x, q.y) * 180) / Math.PI)}${text(540, 80, 'malá rychlost: dopadne', '#5f3dc4', 20, 'start')}${text(615, 170, 'větší: dopadne dál', '#1864ab', 20, 'start')}${text(575, 420, 'družice: Zemi míjí', '#2b8a3e', 20, 'start')}${text(180, 300, 'gravitační síla', FT, 20, 'end')}${uvnitr(530, 'stanici')}</svg>`;
}
export const nahrada = (nastaveni) => ({ druzice, sestka, kosmonautika })[nastaveni]();
