// Náhradní obrázek bez WebGL: čtyři polohy Měsíce, pohled ze Země a obě zatmění. Osvětlená je vždy strana ke Slunci (vlevo).
const INK = '#2b2a26', B = '#fff';
const t = (x, y, s, v = 20, b = B) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${s}</text>`;
const c = (n, x, y) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` + t(x, y + 7, n, 19, INK);
/** Koule osvětlená zleva. */
const koule = (x, y, r, svetla, tmava) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${tmava}" stroke="#aeb8d6" stroke-width="1.5"/><path d="M${x} ${y - r}A${r} ${r} 0 0 0 ${x} ${y + r}Z" fill="${svetla}"/>`;
const mesic = (x, y, r = 17) => koule(x, y, r, '#f6f3e8', '#323a54'), zeme = (x, y, r = 36) => koule(x, y, r, '#4dabf7', '#1b3a66');
const slunce = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd43b"/>`;
/** Jak kotouč vidíme ze Země: 'nov' | 'D' | 'uplnek' | 'C'. */
const kotouc = (x, y, co, r = 34) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${co === 'uplnek' ? '#f6f3e8' : '#323a54'}" stroke="#aeb8d6" stroke-width="1.5"/>` + (co === 'D' ? `<path d="M${x} ${y - r}A${r} ${r} 0 0 1 ${x} ${y + r}Z" fill="#f6f3e8"/>` : co === 'C' ? `<path d="M${x} ${y - r}A${r} ${r} 0 0 0 ${x} ${y + r}Z" fill="#f6f3e8"/>` : '');
export function nahrada() {
	const s = `<rect width="800" height="1070" fill="#25325c"/>` + t(400, 32, 'Pohled z vesmíru, od severu', 22)
		+ slunce(0, 200, 95) + c(1, 50, 200) + [120, 200, 280].map((y) => `<path d="M112 ${y}H165M155 ${y - 7}L168 ${y}L155 ${y + 7}" fill="none" stroke="#ffd43b" stroke-width="4"/>`).join('')
		+ `<circle cx="400" cy="200" r="140" fill="none" stroke="#ffa94d" stroke-width="3"/>` + zeme(400, 200) + c(2, 400, 200) + mesic(260, 200) + mesic(400, 340) + mesic(540, 200) + mesic(400, 60) + c(3, 580, 200) + c(4, 507, 107)
		+ t(215, 206, 'nov') + t(400, 384, 'první čtvrť') + t(640, 206, 'úplněk') + t(515, 58, 'poslední čtvrť')
		+ `<path d="M20 405H780" stroke="#fff" stroke-width="2"/>` + t(400, 436, 'Jak ho vidíme ze Země', 22)
		+ [['nov', 'nov'], ['D', 'první čtvrť'], ['uplnek', 'úplněk'], ['C', 'poslední čtvrť']].map(([k, n], i) => kotouc(130 + i * 180, 488, k) + t(130 + i * 180, 546, n)).join('')
		+ `<path d="M20 565H780" stroke="#fff" stroke-width="2"/>`
		+ t(400, 596, 'Zatmění Měsíce: Měsíc je ve stínu Země', 22) + slunce(0, 650, 58) + `<path d="M380 614L720 600V700L380 686Z" fill="#141b33" opacity=".5"/><path d="M380 614L720 628V672L380 686Z" fill="#070b18"/>` + zeme(380, 650) + `<circle cx="560" cy="650" r="17" fill="#8f3522" stroke="#aeb8d6" stroke-width="1.5"/>` + c(6, 660, 650)
		+ t(400, 740, 'Zatmění Slunce: stín Měsíce dopadá na Zemi', 22) + slunce(0, 790, 58) + `<path d="M380 773L560 756V824L380 807Z" fill="#141b33" opacity=".6"/><path d="M380 773L525 788V792L380 807Z" fill="#070b18"/>` + zeme(560, 790) + mesic(380, 790) + c(7, 440, 823) + c(8, 475, 758) + `<path d="M440 808V792" stroke="#fff" stroke-width="2"/>`
		+ `<path d="M20 850H780" stroke="#fff" stroke-width="2"/>` + t(400, 882, 'Proč není zatmění pokaždé: dráha je nakloněná', 22) + slunce(0, 975, 58) + `<path d="M400 942L720 954V996L400 1008Z" fill="#070b18"/><path d="M130 975H740" stroke="#91a7ff" stroke-width="4" stroke-dasharray="12 7"/><path d="M276 1041L524 909" stroke="#ffa94d" stroke-width="3"/>` + zeme(400, 975, 33) + mesic(524, 909) + c(5, 200, 975) + t(635, 916, 'úplněk mimo stín');
	return `<svg viewBox="0 0 800 1070" role="img" aria-label="Slunce svítí zleva. Měsíc obíhá Zemi, osvětlenou má vždy polovinu přivrácenou ke Slunci. Pod tím je, jak ho vidíme ze Země při novu, první čtvrti, úplňku a poslední čtvrti. Dole zatmění Měsíce, zatmění Slunce a nakloněná dráha, při které stín Měsíc mine.">${s}</svg>`;
}
