// Družice kolem Země: všechny výpočty bez three.js. Délky jsou v poloměrech Země, síla na povrchu = 1.
// Pohyb se počítá jen z gravitačního zákona: zrychlení míří do středu Země a má velikost 1 : d² (d = vzdálenost od středu).

/** Kolikrát je gravitační síla menší nebo větší než na povrchu, ve vzdálenosti d od středu Země. */
export const sila = (d) => 1 / (d * d);
export const ISS = 1 + 400 / 6371; // skutečná vzdálenost stanice od středu Země
export const SILA_ISS = sila(ISS); // asi 0,89

// ── vypuštění vodorovně z výšky ───────────────────────────────────────────
export const START = 1.35, DOPAD = 1.05; // odkud těleso letí; kde se dotkne povrchu (střed tělesa je kousek nad ním)
/** Rychlost jako násobek rychlosti, se kterou družice v této výšce obíhá po kružnici. */
export const RYCHLOSTI = { pomalu: 0.5, rychleji: 0.8, druzice: 1 };
const TEMPO = 0.55, PRACH = 0.7; // kolik času modelu uplyne za 1 s; jak dlouho je po dopadu vidět prach (s)
export const OBEH = 2 * Math.PI * START ** 1.5; // doba oběhu po kružnici v čase modelu

const KROK = 0.002;
/** Dráha po krocích (Rungeho–Kuttova metoda): body [x, y, vx, vy] po KROK času. */
function let_(q) {
	const zrychleni = (x, y) => { const d = Math.hypot(x, y); return [-x / d ** 3, -y / d ** 3]; }, f = ([x, y, u, v]) => [u, v, ...zrychleni(x, y)], plus = (a, b, k) => a.map((h, i) => h + b[i] * k);
	const body = [[0, START, q / Math.sqrt(START), 0]], konec = q >= 1 ? OBEH : 20;
	for (let t = 0; t < konec; t += KROK) {
		const s = body[body.length - 1], a = f(s), b = f(plus(s, a, KROK / 2)), c = f(plus(s, b, KROK / 2)), d = f(plus(s, c, KROK)), n = s.map((h, i) => h + (KROK / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
		const r0 = Math.hypot(s[0], s[1]), r1 = Math.hypot(n[0], n[1]);
		if (q < 1 && r1 <= DOPAD) { const k = (r0 - DOPAD) / (r0 - r1); body.push(s.map((h, i) => h + (n[i] - h) * k)); return { body, doba: t + KROK * k }; }
		body.push(n);
	}
	return { body, doba: OBEH };
}
const LETY = Object.fromEntries(Object.entries(RYCHLOSTI).map(([id, q]) => [id, let_(q)]));
export const dobaLetu = (id) => LETY[id].doba / TEMPO; // v sekundách na obrazovce
export const cyklusVrhu = (id) => dobaLetu(id) + (id === 'druzice' ? 0 : PRACH);
export const fazeDopadu = (id) => (id === 'druzice' ? 1 : dobaLetu(id) / cyklusVrhu(id));
/** Poloha a rychlost ve fázi cyklu; po dopadu těleso leží a prach (0 až 1) se rozptyluje. */
export function vrhVeFazi(id, faze) {
	const { body, doba } = LETY[id], t = faze * cyklusVrhu(id), konec = dobaLetu(id), lezi = id !== 'druzice' && t >= konec - 1e-6, cas = Math.min(doba, t * TEMPO), i = Math.min(body.length - 2, Math.floor(cas / KROK)), posl = i === body.length - 2 ? doba - i * KROK : KROK, k = Math.min(1, (cas - i * KROK) / posl), [x, y, vx, vy] = body[i].map((h, j) => h + (body[i + 1][j] - h) * k), d = Math.hypot(x, y);
	return { x, y, vx: lezi ? 0 : vx, vy: lezi ? 0 : vy, d, F: sila(d), dopadlo: lezi, prach: lezi ? Math.min(1, (t - konec) / PRACH) : 0, cast: cas / doba };
}
/** Body celé dráhy, rovnoměrně v čase (pro nakreslení čáry). */
export const draha = (id, n = 160) => Array.from({ length: n + 1 }, (_, i) => { const { body, doba } = LETY[id], j = Math.min(body.length - 1, Math.round((i / n) * (doba / KROK))); return (i === n ? body[body.length - 1] : body[j]).slice(0, 2); });
/** O kolik stupňů kolem Země těleso doletí. */
export const dolet = (id) => { const [x, y] = LETY[id].body.at(-1); return id === 'druzice' ? 360 : (Math.atan2(x, y) * 180) / Math.PI; };

// ── stanice obíhá (6. ročník): výška je zvětšená, síla odpovídá skutečným 400 km ─
export const DRAHA_STANICE = 1.25, CYKLUS_OBEHU = 16;
export const obehVeFazi = (f) => { const u = f * 2 * Math.PI, x = DRAHA_STANICE * Math.sin(u), y = DRAHA_STANICE * Math.cos(u); return { x, y, vx: Math.cos(u), vy: -Math.sin(u), d: DRAHA_STANICE, F: SILA_ISS, u }; };

// ── sonda v různé výšce (7. ročník) ───────────────────────────────────────
export const NIZKO = 1.07, VYSOKO = 2, CYKLUS_VYSKY = 8, HMOTNOST = 100, TIHA = HMOTNOST * 10;
export const vyskaVeFazi = (f) => { const d = NIZKO + (VYSOKO - NIZKO) * (f < 0.5 ? 2 * f : 2 - 2 * f); return { d, F: d < NIZKO + 1e-3 ? 1 : sila(d) / sila(NIZKO), dole: d < NIZKO + 1e-3, nahoru: f < 0.5 }; };
export const fazeVysky = (d, nahoru = true) => { const t = (d - NIZKO) / (VYSOKO - NIZKO) / 2; return nahoru ? t : 1 - t; };

// ── děti na čtyřech stranách Země (6. ročník) ─────────────────────────────
export const STRANY = ['modre', 'cervene', 'zelene', 'zlute'], RUKA = 0.36, MIC = 0.06, CYKLUS_MICE = 1.8;
/** Výška středu míčku nad povrchem: volný pád z ruky a pružný odraz. Sousední děti pouštějí míček o půl cyklu později. */
export const micVeFazi = (i, faze) => { const f = (faze + (i % 2) / 2) % 1, t = f < 0.5 ? 2 * f : 2 - 2 * f; return { v: MIC + (RUKA - MIC) * (1 - t * t), pada: f < 0.5 }; };

// ── uvnitř stanice ────────────────────────────────────────────────────────
export const CYKLUS_UVNITR = 30, OTOCKY = 2; // jeden oblet Země; kosmonaut se přitom dvakrát volně přetočí
