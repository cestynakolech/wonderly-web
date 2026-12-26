// Náhradní obrázek bez WebGL: tři oddělené okruhy s čísly a šipkami.
const INK = '#2b2a26', T = '#f03e3e', C = '#339af0', P = '#dee2e6';
const text = (x, y, s, v = 22, kde = 'middle') => `<text x="${x}" y="${y}" text-anchor="${kde}" font-size="${v}" font-weight="bold" fill="${INK}">${s}</text>`;
const trubka = (d, b) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="15" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${b}" stroke-width="10" stroke-linejoin="round"/>`;
const sipka = (x, y, u) => `<path d="M-9,-8L9,0L-9,8z" fill="${INK}" transform="translate(${x},${y}) rotate(${u})"/>`;
const cislo = (x, y, n) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="${INK}" stroke-width="3"/>${text(x, y + 7, n, 20)}`;
const cerp = (x, y) => `<circle cx="${x}" cy="${y}" r="14" fill="#69b87a" stroke="${INK}" stroke-width="3"/><path d="M${x - 8},${y - 8}l16,16m0,-16l-16,16" stroke="#fff" stroke-width="3"/>`;
const kus = (d, b) => `<path d="${d}" fill="${b}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;

export function nahrada() {
	const kontejnment = kus('M20,430V170a130,120 0 0 1 260,0V430z', '#e9e6dc') + text(150, 38, 'kontejnment');
	const reaktor = kus('M50,190a40,34 0 0 1 80,0v150a40,34 0 0 1 -80,0z', '#a5d8ff') + [60, 82, 104].map((x) => kus(`M${x},260h12v80h-12z`, '#ffd43b')).join('') + [74, 96].map((x) => `<path d="M${x + 3},120V300" stroke="#495057" stroke-width="6"/>`).join('') + text(90, 108, 'reaktor');
	const paro = kus('M196,200a32,26 0 0 1 64,0v140a32,26 0 0 1 -64,0z', '#a5d8ff') + kus('M197,215V200a31,25 0 0 1 62,0v15z', P);
	const o1 = trubka('M130,232H212', T) + trubka('M212,232l34,14l-34,14l34,14', T) + trubka('M246,274l-34,14l34,14l-34,14l0,76H34V232H50', C) + sipka(165, 232, 0) + sipka(100, 392, 180) + cerp(160, 392) + cislo(163, 262, 1);
	const o2 = trubka('M228,174V130H330', P) + trubka('M330,330H262', C) + sipka(292, 130, 0) + sipka(275, 330, 180) + cerp(303, 330) + cislo(303, 165, 2);
	const turbina = kus('M330,112L440,84V176L330,148z', '#adb5bd') + '<path d="M355,108v44M380,102v56M405,96v68" stroke="#495057" stroke-width="7"/>' + kus('M440,124h36v12h-36z', '#ced4da') + text(382, 72, 'turbína') + kus('M356,156h18v104h-18zM402,166h18v94h-18z', P) + sipka(365, 212, 90) + sipka(411, 212, 90);
	const generator = kus('M476,88h84v84h-84z', '#ffd43b') + text(518, 138, 'G', 30) + text(518, 72, 'generátor') + `<path d="M560,130H640" stroke="#d9480f" stroke-width="5"/><path d="M640,118l22,12l-22,12z" fill="#d9480f"/>` + text(656, 108, 'elektřina');
	const kond = kus('M330,260h116v84h-116z', P) + kus('M330,318h116v26h-116z', '#a5d8ff');
	const vez = kus('M560,430q42,-110 26,-206h104q-16,96 26,206z', '#ced4da') + kus('M556,430h164v14h-164z', '#a5d8ff') + '<g fill="#fff" stroke="#74c0fc" stroke-width="3"><circle cx="622" cy="204" r="20"/><circle cx="652" cy="188" r="24"/><circle cx="684" cy="200" r="17"/></g>' + Array.from({ length: 18 }, (_, i) => `<circle cx="${592 + (i % 6) * 18}" cy="${362 + Math.floor(i / 6) * 20}" r="3.5" fill="#1971c2"/>`).join('') + text(640, 472, 'chladicí věž');
	const o3 = trubka('M560,410H490V306H350V290', C) + trubka('M350,290V276H520V336H690', T) + sipka(490, 365, -90) + sipka(520, 312, 90) + cerp(525, 410) + cislo(548, 366, 3);
	return `<svg viewBox="0 0 750 500" role="img" aria-label="Tři oddělené okruhy. První vede horkou vodu z reaktoru do parogenerátoru a zpět. Druhý vede páru z parogenerátoru do turbíny s generátorem a z kondenzátoru vrací vodu. Třetí vede vodu mezi kondenzátorem a chladicí věží.">${kontejnment}${reaktor}${paro}${o1}${turbina}${generator}${kond}${vez}${o2}${o3}${text(204, 422, 'parogenerátor', 19)}${text(388, 370, 'kondenzátor')}${text(375, 488, 'Vody jednotlivých okruhů se nemísí.', 22)}</svg>`;
}
