// Náhradní obrázek bez WebGL: transformátor zepředu, 10 a 2 nakreslené závity, pole jednou dokola.
export function nahrada() {
	const c = 'stroke="#2b2a26" stroke-width="3" stroke-linejoin="round"', t = (x, y, s, v = 21, k = 'middle') => `<text x="${x}" y="${y}" text-anchor="${k}" font-size="${v}" font-weight="bold" fill="#2b2a26">${s}</text>`;
	const cislo = (n, x, y) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff" stroke="#2b2a26" stroke-width="2.5"/>${t(x, y + 7, n, 20)}`;
	const zavity = (x, n, b) => Array.from({ length: n }, (_, i) => `<rect x="${x - 48}" y="${218 + (i - n / 2) * 17 + 2}" width="96" height="13" rx="6" fill="${b}" stroke="#2b2a26" stroke-width="2"/>`).join('');
	const vodic = (d) => `<path d="${d}" fill="none" stroke="#2b2a26" stroke-width="5"/>`, sip = (x, y, u) => `<path transform="translate(${x} ${y}) rotate(${u})" d="M-24,-5 H4 V-13 L26,0 L4,13 V5 H-24 Z" fill="#1864ab"/>`;
	return `<svg viewBox="0 0 810 440" role="img" aria-label="Transformátor zepředu s očíslovanými díly">`
		+ vodic('M130,150 H200 V139 H232') + vodic('M130,290 H200 V301 H232') + vodic('M680,290 H610 V209 H578') + vodic('M700,310 H596 V227 H578')
		+ `<path d="M230,70 H580 V366 H230 Z M310,134 V302 H500 V134 Z" fill="#c3cad1" fill-rule="evenodd" ${c}/>`
		+ sip(405, 102, 0) + sip(405, 334, 180) + zavity(270, 10, '#f08c4a') + zavity(540, 2, '#69b87a') + sip(540, 160, 90) + sip(540, 276, 90)
		+ `<rect x="50" y="130" width="84" height="180" rx="10" fill="#9fb7e8" ${c}/><path d="M66,220 q13,-34 26,0 q13,34 26,0" fill="none" stroke="#2b2a26" stroke-width="5" stroke-linecap="round"/>`
		+ `<rect x="670" y="268" width="96" height="56" rx="8" fill="#8a6f55" ${c}/><rect x="698" y="240" width="40" height="28" fill="#c5cbd1" ${c}/><circle cx="718" cy="200" r="44" fill="#ffe08a" ${c}/>`
		+ cislo(1, 270, 218) + cislo(2, 540, 218) + cislo(3, 458, 102) + cislo(4, 92, 156) + cislo(5, 718, 200)
		+ t(270, 398, '500 závitů') + t(540, 398, '100 závitů') + t(92, 112, '200 V') + t(718, 140, '40 V') + t(405, 428, 'Modré šipky: magnetické pole v jádře', 19) + '</svg>';
}
