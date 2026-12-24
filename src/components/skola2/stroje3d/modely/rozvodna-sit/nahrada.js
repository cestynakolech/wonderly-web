// Náhradní obrázek bez WebGL: schéma celé cesty a srovnání ztrát. Čísla jsou z fyzika.js.
import { NAPETI as U, proud, ztraty, cislo } from './fyzika.js';

const INK = '#2b2a26';
const text = (x, y, t, v = 20, b = INK) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${t}</text>`;
const c = (n, x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + text(x, y + 7, n, 19);
const ram = `stroke="${INK}" stroke-width="3"`;
const trafo = (x, y, b) => `<rect x="${x - 32}" y="${y - 30}" width="64" height="60" rx="6" fill="${b}" ${ram}/><circle cx="${x - 8}" cy="${y}" r="15" fill="none" ${ram}/><circle cx="${x + 8}" cy="${y}" r="15" fill="none" ${ram}/>`;
const stozar = (x, y, h) => `<path d="M${x - h * 0.18} ${y}L${x} ${y - h}L${x + h * 0.18} ${y}M${x - h * 0.32} ${y - h * 0.8}H${x + h * 0.32}" fill="none" ${ram}/>`;
const draty = (x0, x1, y) => [0, 9, 18].map((d) => `<path d="M${x0} ${y + d}H${x1}" stroke="#5c6670" stroke-width="2.5"/>`).join('');
const sipka = (x, y, u) => `<path d="M-10 -9L12 0L-10 9Z" fill="#e8590c" transform="translate(${x} ${y}) rotate(${u})"/>`;
const V = (n) => `${cislo(n)} V`;
export function nahrada() {
	// vodiče vždy končí u transformátoru: každý úsek má své napětí
	const svisle = [681, 690, 699].map((x) => `<path d="M${x} 205V365" stroke="#5c6670" stroke-width="2.5"/>`).join('');
	const s = draty(140, 183, 166) + draty(247, 658, 166) + svisle + draty(352, 658, 386) + stozar(350, 240, 92) + stozar(560, 240, 92) + stozar(580, 460, 92) + stozar(430, 460, 92)
		+ `<path d="M40 210V120H140V210Z" fill="#e8a87c" ${ram}/><rect x="52" y="70" width="20" height="50" fill="#e8a87c" ${ram}/>` + trafo(215, 175, '#ffc078') + trafo(690, 175, '#a5d8ff') + trafo(690, 395, '#99e9f2') + trafo(320, 395, '#b2f2bb')
		+ `<path d="M288 395H190" stroke="${INK}" stroke-width="6"/><path d="M60 430V350L125 300L190 350V430Z" fill="#ffd8a8" ${ram}/><rect x="98" y="362" width="54" height="54" rx="6" fill="#fff" ${ram}/><circle cx="116" cy="392" r="4.5" fill="${INK}"/><circle cx="134" cy="392" r="4.5" fill="${INK}"/><path d="M125 368V380" ${ram}/>`
		+ sipka(290, 146, 0) + sipka(625, 146, 0) + sipka(722, 285, 90) + sipka(505, 366, 180) + sipka(240, 378, 180)
		+ text(90, 238, V(U.elektrarna)) + text(455, 140, V(U.dalkove), 24) + text(620, 290, V(U.stredni)) + text(505, 348, V(U.mistni)) + text(125, 456, V(U.dum))
		+ c(1, 90, 165) + c(2, 215, 228) + c(3, 455, 212) + c(4, 748, 175) + c(5, 750, 245) + c(6, 748, 395) + c(7, 505, 432) + c(8, 320, 448) + c(9, 45, 390) + c(10, 125, 340)
		+ srovnani();
	return `<svg viewBox="0 0 800 760" role="img" aria-label="Cesta elektřiny z elektrárny přes transformátory a vedení do zásuvky s napětím v každém úseku. Dole srovnání ztrát dvou vedení. Díly jsou očíslované.">${s}</svg>`;
}
function srovnani() {
	const radek = (y, u, n) => { const w = (300 * ztraty(u)) / ztraty(U.mistni); return c(n, 40, y - 7) + `<text x="66" y="${y}" font-size="20" font-weight="bold" fill="${INK}">${V(u)}, proud ${proud(u)} A</text><rect x="330" y="${y - 24}" width="${w.toFixed(1)}" height="30" fill="#e03131"/><text x="${Math.round(340 + w)}" y="${y}" font-size="20" font-weight="bold" fill="${INK}">${cislo(ztraty(u))} W</text>`; };
	return `<path d="M20 490H780" stroke="${INK}" stroke-width="2"/>` + text(400, 530, 'Stejný výkon, dvě napětí: kolik se cestou ztratí', 22) + radek(590, U.dalkove, 11) + radek(655, U.mistni, 12) + c(13, 345, 710) + `<text x="372" y="717" font-size="19" fill="${INK}">ztráty ve vedení (teplo)</text>`;
}
