// Stavebnice obvodu: kde co stojí, kudy vedou dráty a kudy jde proud. Jen výpočty, bez three.js.
// x doprava, y nahoru, z k divákovi. Cesty proudu vedou od kladné svorky k záporné, uvnitř baterie nejsou.
export const Y = 0.16, ZB = 2.4, ZH = -1.6, VP = 4.7; // výška drátů, řada s baterií, řada se žárovkou, kraj smyčky
export const PLUS = [2.0, Y, ZB], MINUS = [-4.0, Y, ZB], SPINAC = 3.4, POJISTKA = -2.9, AMPER = -0.5, VOLT = [2.4, 0.5];
export const UZEL_P = [4.0, Y, ZH], UZEL_L = [-1.5, Y, ZH], ZKR_P = [2.5, Y, ZH], ZKR_L = [-0.5, Y, ZH], ZKR_Z = -0.25;
export const SVORKA = 0.85; // žárovka má svorky v ± SVORKA od osy

/** Místa žárovek [levá, pravá] v každém zapojení. */
export const ZAROVKY = { jedna: [[1.0, ZH]], zasebou: [[-0.4, ZH], [2.6, ZH]], vedle: [[0.1, -2.75], [2.4, -0.45]], zkrat: [[1.0, ZH]], meridla: [[2.4, ZH]] };

const posun = (b, x, z) => b.map(([a, c, d = 0]) => [a + x, c, d + z]);
// žárovka v řezu: pravá svorka → závit objímky → závit patice → vlákno → kontakt na spodku → levá svorka
export const VLAKNO = [[0.27, 1.76], [0.14, 1.86], [0, 1.89], [-0.14, 1.86], [-0.27, 1.76]];
export const PRIVOD_ZAVIT = [[0.36, 0.86], [0.3, 1.0], [0.2, 1.16], [0.27, 1.76]], PRIVOD_SPODEK = [[-0.27, 1.76], [-0.2, 1.16], [-0.08, 0.9], [0, 0.42]];
const V_ZAROVCE = [[SVORKA, Y], [0.68, 0.32], [0.43, 0.32], [0.43, 0.72], ...PRIVOD_ZAVIT, ...VLAKNO.slice(1, -1), ...PRIVOD_SPODEK, [0, 0.32], [-0.68, 0.32], [-SVORKA, Y]];
export const zarovkou = ([x, z]) => posun(V_ZAROVCE, x, z);
export const SPINACEM = posun([[-0.75, Y], [-0.55, Y], [-0.55, 0.5], [0.55, 0.5], [0.55, Y], [0.75, Y]], SPINAC, ZB);
export const POJISTKOU = posun([[0.95, Y], [0.72, 0.5], [-0.72, 0.5], [-0.95, Y]], POJISTKA, ZH);
export const AMPERMETREM = posun([[0.75, Y], [-0.75, Y]], AMPER, ZH);

const zac = (c) => c[0], kon = (c) => c[c.length - 1];
const PRAVY_ROH = [[VP, Y, ZB], [VP, Y, ZH]], LEVY_ROH = [[-VP, Y, ZH], [-VP, Y, ZB]];
/** Pro každé zapojení dráty (co se kreslí) a cesty proudu (větev = jméno proudu z fyzika.js). */
function sestav(varianta) {
	const z = ZAROVKY[varianta].map(zarovkou), draty = [[PLUS, zac(SPINACEM)]], ven = [kon(POJISTKOU), ...LEVY_ROH, MINUS], zeSpinace = [kon(SPINACEM), ...PRAVY_ROH];
	const zacatek = [PLUS, ...SPINACEM, ...PRAVY_ROH], konec = [...POJISTKOU, ...LEVY_ROH, MINUS]; let cesty;
	draty.push(ven);
	if (varianta === 'vedle') {
		draty.push([...zeSpinace, UZEL_P], [UZEL_L, zac(POJISTKOU)]);
		cesty = [{ vetev: 'I', body: [...zacatek, UZEL_P] }, { vetev: 'I', body: [UZEL_L, ...konec] }];
		z.forEach((c, i) => {
			const q = zac(c)[2], tam = [UZEL_P, [UZEL_P[0], Y, q], zac(c)], zpet = [kon(c), [UZEL_L[0], Y, q], UZEL_L];
			draty.push(tam, zpet); cesty.push({ vetev: 'I' + (i + 1), body: [...tam, ...c.slice(1), ...zpet.slice(1)] });
		});
	} else if (varianta === 'zkrat') {
		draty.push([...zeSpinace, zac(z[0])], [kon(z[0]), zac(POJISTKOU)]);
		cesty = [{ vetev: 'I', body: [...zacatek, ...ZKRATEM, ...konec] }];
	} else {
		const soucastky = varianta === 'zasebou' ? [z[1], z[0]] : varianta === 'meridla' ? [z[0], AMPERMETREM] : [z[0]], body = [...zacatek]; let od = zeSpinace;
		for (const s of [...soucastky, POJISTKOU]) { draty.push([...od, zac(s)]); od = [kon(s)]; }
		for (const s of soucastky) body.push(...s);
		cesty = [{ vetev: 'I', body: [...body, ...konec] }];
	}
	return { draty, cesty };
}
export const ZKRATEM = [ZKR_P, [ZKR_P[0], Y, ZKR_Z], [ZKR_L[0], Y, ZKR_Z], ZKR_L];
export const VARIANTY = Object.fromEntries(Object.keys(ZAROVKY).map((v) => [v, sestav(v)]));
const [BX] = ZAROVKY.meridla[0];
/** Přívody voltmetru: + je na straně kladné svorky zdroje. */
export const VOLTMETREM = [1, -1].map((s) => [[BX + s * SVORKA, Y, ZH], [BX + s * 1.12, Y, ZH + 0.35], [BX + s * 1.12, Y, VOLT[1]], [BX + s * 0.7, Y, VOLT[1]]]);

// ── křivky ──────────────────────────────────────────────────────────────
const vzd = (p, q) => Math.hypot(...p.map((x, i) => x - q[i])), mezi = (p, q, t) => p.map((x, i) => x + (q[i] - x) * t);
/** Zaoblí rohy lomené čáry; začátek a konec zůstanou na místě. */
export function zaobli(b, r = 0.2) {
	b = b.filter((p, i) => !i || vzd(p, b[i - 1]) > 1e-6);
	const ven = [b[0]];
	for (let i = 1; i < b.length - 1; i++) {
		const m = Math.min(r, vzd(b[i], b[i - 1]) / 2.01, vzd(b[i], b[i + 1]) / 2.01), p = mezi(b[i], b[i - 1], m / vzd(b[i], b[i - 1])), q = mezi(b[i], b[i + 1], m / vzd(b[i], b[i + 1]));
		for (let j = 0; j <= 5; j++) { const t = j / 5; ven.push(mezi(mezi(p, b[i], t), mezi(b[i], q, t), t)); }
	}
	ven.push(b[b.length - 1]); return ven;
}
/** Cesta s měřením délky: místo a směr ve vzdálenosti s od začátku. */
export function cesta(body) {
	const d = [0]; for (let i = 1; i < body.length; i++) d.push(d[i - 1] + vzd(body[i], body[i - 1]));
	return { delka: kon(d), naMiste(s) {
		let a = 0, b = d.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (d[m] <= s) a = m; else b = m; }
		const l = d[b] - d[a] || 1; return { misto: mezi(body[a], body[b], (s - d[a]) / l), smer: body[a].map((x, i) => (body[b][i] - x) / l) };
	} };
}
