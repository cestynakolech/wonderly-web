// Umístění popisků v bodech obrazu: popisek nesmí zakrýt Slunce, Zemi, Měsíc, okénko, tlačítka ani jiný popisek.
// Obdélník = [vlevo, nahoře, vpravo, dole], kotouč = { x, y, r }.
const MEZERA = 3;
const prekryv = ([l, t, r, b], q) => (Array.isArray(q) ? Math.max(0, Math.min(r, q[2]) - Math.max(l, q[0]) + 2) * Math.max(0, Math.min(b, q[3]) - Math.max(t, q[1]) + 2)
	: Math.max(0, q.r + MEZERA - 0.5 - Math.hypot(Math.max(l - q.x, 0, q.x - r), Math.max(t - q.y, 0, q.y - b))) * 100);

/** První volné místo ze seznamu [střed x, horní hrana] a jeho pořadí i; když není žádné, to s nejmenším překryvem. */
export function najdi(mista, [w, h], prekazky, [sirka, vyska]) {
	let nej = null, min = Infinity;
	for (const [i, [x0, y]] of mista.entries()) {
		const x = Math.min(sirka - w / 2 - 3, Math.max(w / 2 + 3, x0)), o = [x - w / 2, y, x + w / 2, y + h];
		const k = (y < 2 || y + h > vyska - 2 ? 1e4 : 0) + prekazky.reduce((a, q) => a + prekryv(o, q), 0);
		if (k < min) { min = k; nej = { x, y, o, i }; }
		if (!k) break;
	}
	return nej;
}
/** Místa kolem kotouče: nejdřív dosavadní strana (nejblíž v dosavadní vzdálenosti), pak druhá, boky a nakonec dál od tělesa. */
export function kolem(k, [w, h], dole, dosud) {
	const m = k.r + MEZERA, nad = k.y - m - h, pod = k.y + m, bok = m + w / 2, mista = [[k.x, dole ? Math.max(pod, dosud) : Math.min(nad, dosud)], [k.x, dole ? pod : nad], [k.x, dole ? nad : pod]];
	for (const s of [1, -1]) mista.push([k.x + s * bok, k.y - h / 2]);
	for (let d = 6; d <= 90; d += 6) mista.push([k.x, dole ? pod + d : nad - d], [k.x, dole ? nad - d : pod + d]);
	return mista;
}
/** Posuny popisku stínu od nejbližšího: stín je plocha, popisek proto smí i do strany. */
export const OKOLO = [-60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60].flatMap((x) => [-60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50, 60].map((y) => [x, y])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
