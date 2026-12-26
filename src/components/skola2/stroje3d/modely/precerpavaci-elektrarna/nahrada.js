// Náhradní obrázek bez WebGL: vlevo noc (čerpání), vpravo den (výroba). Směry šipek jsou v obou půlkách opačné.
const INK = '#2b2a26', VODA = '#74c0fc', EL = '#d9480f';
const text = (x, y, s, v = 25, b = INK) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${v}" font-weight="bold" fill="${b}">${s}</text>`;
const sipka = (x, y, u, b, k = 1) => `<path d="M-13,-11L13,0L-13,11z" fill="${b}" transform="translate(${x},${y}) rotate(${u}) scale(${k})"/>`;
const kus = (d, b) => `<path d="${d}" fill="${b}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;

function pul(x0, noc) {
	const u = noc ? 180 : 0, h = noc ? 118 : 146, d = noc ? 352 : 324; // hladiny: nahoře v noci přibylo, dole o stejný kus ubylo
	const obloha = `<path d="M0,0H373V500H0z" fill="${noc ? '#aab4d0' : '#e3f2fd'}"/>`;
	const hora = kus('M4,496V100H150L262,262V300H369V496z', '#d2b48c');
	const horni = kus('M18,100H132V176H18z', '#fff') + `<path d="M20,${h}H130V174H20z" fill="${VODA}"/>`;
	const dolni = kus('M262,300H362V376H262z', '#fff') + `<path d="M264,${d}H360V374H264z" fill="${VODA}"/>`;
	const trasa = 'M110,176V200L170,410H312V376', potrubi = `<path d="${trasa}" fill="none" stroke="${INK}" stroke-width="24" stroke-linejoin="round"/><path d="${trasa}" fill="none" stroke="${VODA}" stroke-width="18" stroke-linejoin="round"/>`;
	const voda = sipka(129, 266, 74 + u, '#1864ab', 0.75) + sipka(148, 333, 74 + u, '#1864ab', 0.75) + sipka(272, 410, u, '#1864ab', 0.75);
	const stroj = kus('M184,382h48v56h-48z', '#8fa3b5') + '<path d="M192,398l32,24m0,-24l-32,24" stroke="#fff" stroke-width="6"/>' + kus('M202,346h12v36h-12z', '#ced4da') + kus('M182,300h52v46h-52z', '#ffd43b');
	const vedeni = `<path d="M208,300V120H356" fill="none" stroke="${EL}" stroke-width="5"/>` + sipka(208, 215, noc ? 90 : -90, EL) + sipka(300, 120, noc ? 180 : 0, EL);
	return `<g transform="translate(${x0},0)">${obloha}${hora}${horni}${dolni}${potrubi}${stroj}${vedeni}${voda}${text(186, 34, noc ? 'NOC: čerpání' : 'DEN: výroba', 28)}${text(75, 88, 'horní nádrž', 23)}${text(311, 292, 'dolní nádrž', 22)}${text(292, 98, 'elektřina', 24, '#a33403')}${text(208, 472, noc ? 'čerpadlo a motor' : 'turbína a generátor', 24)}</g>`;
}
export function nahrada() {
	return `<svg viewBox="0 0 750 500" role="img" aria-label="Dva obrázky téže elektrárny v řezu horou. V noci elektřina ze sítě pohání čerpadlo a voda teče z dolní nádrže do horní. Ve dne teče voda dolů, roztáčí turbínu s generátorem a elektřina odchází do sítě.">${pul(0, true)}${pul(377, false)}<path d="M375,0V500" stroke="${INK}" stroke-width="4"/></svg>`;
}
