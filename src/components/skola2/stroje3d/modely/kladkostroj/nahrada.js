// Náhradní obrázek bez WebGL. Vedení lana a polohy počítá stejná mechanika jako ve 3D modelu.
import * as F from './mechanika.js';

export function nahrada(nastaveni) {
	const m = 62, obr = '#2b2a26', c = `stroke="${obr}" stroke-width="3"`;
	const sestava = (id, posun, dily) => {
		const p = F.poloha(id, 1), dole = F.poloha(id, 0), q = F.SESTAVY[id], X = (x) => +(posun + x * m).toFixed(1), Y = (y) => +(50 - y * m).toFixed(1);
		const text = (x, y, s, b = obr, kotva = 'middle') => `<text x="${X(x)}" y="${Y(y)}" text-anchor="${kotva}" font-size="20" font-weight="bold" fill="${b}">${s}</text>`;
		const cislo = (i, x, y) => `<circle cx="${X(x)}" cy="${Y(y)}" r="13" fill="#fff" stroke="${obr}" stroke-width="2"/><text x="${X(x)}" y="${Y(y) + 6}" text-anchor="middle" font-size="17" font-weight="bold" fill="${obr}">${i}</text>`;
		const sipka = (x, a, b, barva) => { const s = Math.sign(a - b); return `<path d="M${X(x)},${Y(a)} V${Y(b) - s * 14}" stroke="${barva}" stroke-width="7"/><polygon points="${X(x) - 11},${Y(b) - s * 15} ${X(x) + 11},${Y(b) - s * 15} ${X(x)},${Y(b)}" fill="${barva}"/>`; };
		const kota = (x, a, b) => `<path d="M${X(x)},${Y(a)} V${Y(b)} M${X(x) - 8},${Y(a)} h16 M${X(x) - 8},${Y(b)} h16" stroke="#f08c00" stroke-width="4"/>`;
		const strop = { pevna: [-1.1, 1.1], volna: [0.12, 1.5], kladkostroj: [-1.65, 1.3] }[id];
		let o = `<rect x="${X(strop[0])}" y="${Y(0.3)}" width="${(strop[1] - strop[0]) * m}" height="${0.3 * m}" fill="#9aa3ab" ${c}/>`;
		for (const k of p.kola) o += `<circle cx="${X(k.x)}" cy="${Y(k.y)}" r="${F.KOLO.okraj * m}" fill="${k.druh === 'volna' && id === 'kladkostroj' ? '#8fb339' : '#e0a526'}" ${c}/>`;
		const lano = p.cesta.map((u, i) => (u.druh === 'usecka' ? `${i ? 'L' : 'M'}${X(u.x)},${Y(u.y0)} L${X(u.x)},${Y(u.y1)}` : `A${F.R * m} ${F.R * m} 0 0 ${u.a1 < u.a0 ? 1 : 0} ${X(u.x + F.R * Math.cos(u.a1))},${Y(u.y + F.R * Math.sin(u.a1))}`)).join(' ');
		o += `<path d="${lano}" fill="none" stroke="#8a4b1f" stroke-width="6"/>`;
		for (const k of p.kola) o += `<path d="M${X(k.x)},${Y(k.y)} V${Y(k.druh === 'pevna' ? 0 : k.y - F.ZAVES)}" stroke="#5c6770" stroke-width="9"/><circle cx="${X(k.x)}" cy="${Y(k.y)}" r="8" fill="#5c6770" ${c}/>`;
		const [zx, zy] = p.bremeno, [dx, dy] = p.drzadlo;
		o += `<path d="M${X(zx)},${Y(zy + 0.02)} V${Y(zy - 0.2)}" stroke="${obr}" stroke-width="6"/><rect x="${X(zx - 0.42)}" y="${Y(zy - 0.15)}" width="${0.84 * m}" height="${0.8 * m}" rx="6" fill="#4a6fa5" ${c}/><rect x="${X(dx - 0.32)}" y="${Y(dy + 0.08)}" width="${0.64 * m}" height="${0.16 * m}" rx="5" fill="#d6453d" ${c}/>`;
		o += dily({ p, dole, q, text, cislo, sipka, kota, zx, zy, dx, dy });
		return o;
	};
	if (nastaveni === 'ucinnost') return `<svg viewBox="0 10 760 420" role="img" aria-label="Kladkostroj s volnou a pevnou kladkou. Příkon je 100 procent, výkon asi 83 procent, ztráty třením asi 17 procent. Díly jsou očíslované.">${sestava('kladkostroj', 380, ({ p, text, cislo, sipka, zx, zy, dx, dy }) => {
		const zar = p.kola.map((k) => `<circle cx="${380 + k.x * m}" cy="${50 - k.y * m}" r="15" fill="none" stroke="#ff6b00" stroke-width="7"/>`).join('');
		return zar + sipka(dx, dy - 0.15, dy - 1.15, '#d9480f') + sipka(zx - 0.75, zy - 0.95, zy - 0.12, '#2b8a3e')
			+ text(dx + 0.5, dy - 0.7, 'příkon P₀: 100 %', '#a84300', 'start') + text(zx - 1, zy - 0.6, 'výkon P: asi 83 %', '#1f6b30', 'end') + text(2.3, -1.6, 'ztráty třením: asi 17 %', '#b3122a', 'start')
			+ cislo(1, F.R + 0.4, F.PEVNA_Y - 0.35) + cislo(2, -F.R + 0.4, p.kola[0].y - 0.35) + cislo(3, F.R, F.PEVNA_Y) + cislo(4, F.R, -0.2) + cislo(5, 0, -1.6) + cislo(6, zx, zy - 0.55) + cislo(7, dx, dy) + cislo(8, -0.8, 0.15);
	})}</svg>`;
	const jeden = (id, posun) => sestava(id, posun, ({ p, dole, q, text, cislo, sipka, kota, zx, zy, dx, dy }) => {
		const v = id === 'volna', F1 = F.tah(id) * 0.05, xl = v ? -1.35 : 1.3, xz = v ? 0.85 : -1.35;
		return sipka(zx, zy - 0.95, zy - 1.95, '#d6263c') + text(zx + (v ? 0.3 : -0.3), zy - 1.6, 'tíha 20 N', '#b3122a', v ? 'start' : 'end') + sipka(dx, dy + q.smer * 0.15, dy + q.smer * (0.15 + F1), '#d6263c')
			+ (v ? text(dx - 0.25, dy + 0.42, `táhneme ${F.tah(id)} N`, '#b3122a', 'end') + sipka(F.R, p.kola[0].y + 0.8, p.kola[0].y + 0.8 + F1, '#d6263c') + text(F.R + 0.25, p.kola[0].y + 0.95, 'strop drží 10 N', '#b3122a', 'start') : text(dx + 0.3, dy - 0.75, `táhneme ${F.tah(id)} N`, '#b3122a', 'start'))
			+ kota(xl, dole.drzadlo[1], dy) + text(xl + (v ? -0.25 : 0.25), (dole.drzadlo[1] + dy) / 2, `lano o ${Math.round(p.vytazeno)} m`, '#a84300', v ? 'end' : 'start') + kota(xz, dole.bremeno[1], zy) + text(xz + (v ? 0.25 : -0.25), (dole.bremeno[1] + zy) / 2 - 0.1, 'závaží o 1 m', '#a84300', v ? 'start' : 'end')
			+ text(0, -5.75, v ? 'volná kladka' : 'pevná kladka') + cislo(1, p.kola[0].x + 0.4, p.kola[0].y + (v ? 0.35 : -0.35)) + cislo(2, 0, p.kola[0].y) + cislo(3, 0, v ? p.kola[0].y - 0.62 : -0.25) + cislo(4, v ? F.R : -F.R, v ? -0.6 : -1.7) + cislo(5, zx, zy - 0.55) + cislo(6, dx, dy) + cislo(7, 0.85, 0.15);
	});
	return `<svg viewBox="0 10 860 410" role="img" aria-label="Pevná a volná kladka po zvednutí závaží o 1 metr. U pevné táhneme silou 20 newtonů a vytáhneme 1 metr lana, u volné táhneme silou 10 newtonů a vytáhneme 2 metry lana. Díly jsou očíslované.">${jeden('pevna', 225)}${jeden('volna', 640)}</svg>`;
}
