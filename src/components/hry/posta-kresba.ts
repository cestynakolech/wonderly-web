/**
 * Kresba Fyzikální tiché pošty: seznam tahů { b: barva, t: tloušťka, body: [x, y, x, y, …] }
 * v mřížce 1000 × 750. Stejné meze hlídá i server (POSTA ve worker.js).
 */
export interface Tah {
	b: number;
	t: number;
	body: number[];
}

export const SIRKA = 1000;
export const VYSKA = 750;
export const MAX_TAHU = 400;
export const MAX_BODU = 5000;
export const GUMA = 6;
export const BARVY = [
	{ nazev: 'černá', kod: '#2b2a26' },
	{ nazev: 'červená', kod: '#e03131' },
	{ nazev: 'modrá', kod: '#1971c2' },
	{ nazev: 'zelená', kod: '#2f9e44' },
	{ nazev: 'oranžová', kod: '#f08c00' },
	{ nazev: 'hnědá', kod: '#8b5a2b' },
];
const PERO = [9, 24];
const GUMY = [40, 90];

/** nakreslí jeden tah; `odBodu` = pokračování tahu, který už zčásti nakreslený je */
export function nakresliTah(ctx: CanvasRenderingContext2D, tah: Tah, odBodu = 0) {
	const { body } = tah;
	const guma = tah.b === GUMA;
	ctx.strokeStyle = guma ? '#fff' : (BARVY[tah.b]?.kod ?? BARVY[0].kod);
	ctx.lineWidth = (guma ? GUMY : PERO)[tah.t] ?? PERO[0];
	ctx.lineCap = 'round';
	ctx.lineJoin = 'round';
	ctx.beginPath();
	ctx.moveTo(body[odBodu * 2], body[odBodu * 2 + 1]);
	// tečka: čára nulové délky se zakulaceným koncem
	if (body.length / 2 - odBodu === 1) ctx.lineTo(body[odBodu * 2], body[odBodu * 2 + 1]);
	for (let i = odBodu * 2 + 2; i < body.length; i += 2) ctx.lineTo(body[i], body[i + 1]);
	ctx.stroke();
}

export function nakresli(platno: HTMLCanvasElement, tahy: Tah[]) {
	platno.width = SIRKA;
	platno.height = VYSKA;
	const ctx = platno.getContext('2d')!;
	ctx.fillStyle = '#fff';
	ctx.fillRect(0, 0, SIRKA, VYSKA);
	for (const tah of tahy) nakresliTah(ctx, tah);
}
