// Slunce, Země, Měsíc: polohy, fáze, stíny a zatmění. Jen výpočty, bez three.js.
// Osy: Slunce je ve směru −x, sever je nahoře (+y). Při pohledu od severu obíhá Měsíc proti směru hodinových ručiček: nov −x, první čtvrť +z, úplněk +x, poslední čtvrť −z.
// Velikosti a vzdálenosti nejsou ve skutečném poměru (model to říká). Stíny se počítají pro Slunce ve vzdálenosti DS; nakreslené je blíž, aby se vešlo do obrazu.
export const RZ = 0.85, RM = 0.28, RS = 1.5, D = 3.6, DS = 17, SKLON = (28 * Math.PI) / 180, X_SLUNCE = -6.7;
export const SLUNCE = [-DS, 0, 0], ZEME = [0, 0, 0], TAU = Math.PI * 2;
const { sin, cos, hypot, acos, asin, min, max } = Math;
export const mez = (x, a = 0, b = 1) => min(b, max(a, x));

/** Střed Měsíce. f = část oběhu od novu (0 až 1). „zatmeni“: Měsíc prochází rovinou dráhy Země při novu a úplňku. Jinak jí prochází při čtvrtích, takže při novu a úplňku stín mine. */
export function mistoMesice(f, varianta) {
	const u = f * TAU, a = -D * cos(u), b = D * sin(u);
	return varianta === 'zatmeni' ? [a, -b * sin(SKLON), b * cos(SKLON)] : [a * cos(SKLON), a * sin(SKLON), b];
}
/** Jak velkou část Slunce je vidět z místa p, když překáží koule se středem c a poloměrem r. 1 = celé, 0 = nic (stín), mezi tím polostín. */
export function castSlunce(p, c, r) {
	const l = SLUNCE.map((x, i) => x - p[i]), dl = hypot(...l), q = c.map((x, i) => x - p[i]), dq = hypot(...q), s = l.reduce((v, x, i) => v + x * q[i], 0) / dl / dq;
	if (s <= 0) return 1;
	const sig = RS / dl, uh = asin(min(1, r / dq));
	return mez((acos(min(1, s)) - (uh - sig)) / (2 * sig));
}
/** Totéž pro grafickou kartu. */
export const GLSL = `float castSlunce(vec3 p, vec3 c, float r) { vec3 l = vec3(-${DS.toFixed(2)}, 0., 0.) - p, q = c - p; float dl = length(l), dq = length(q), s = dot(l, q) / dl / dq; if (s <= 0.) return 1.;
	float sig = ${RS.toFixed(3)} / dl, uh = asin(min(1., r / dq)); return clamp((acos(min(1., s)) - (uh - sig)) / (2. * sig), 0., 1.); }`;
/** Poloměr stínu a polostínu koule o poloměru r, která je od Slunce daleko d, ve vzdálenosti x za ní. */
export const polomerStinu = (r, d, x) => r - (x * (RS - r)) / d, polomerPolostinu = (r, d, x) => r + (x * (RS + r)) / d;

/** Osy pohledu ze Země na Měsíc: doprava, nahoru, k divákovi. Sever je nahoře, jako u nás při pohledu k jihu. Sklon dráhy je v modelu zvětšený, do vzhledu fáze se proto nepočítá. */
export const osyPohledu = (f) => { const u = f * TAU; return { vpravo: [-sin(u), 0, -cos(u)], nahoru: [0, 1, 0], kOku: [cos(u), 0, -sin(u)] }; };
/** Směr ke Slunci v osách pohledu [doprava, nahoru, k divákovi]. */
export const smerSlunce = (f) => [sin(f * TAU), 0, -cos(f * TAU)];
/** Jak velký kus kotouče Měsíce vidíme osvětlený (0 až 1), bez zatmění. */
export const osvetleno = (f) => (1 - cos(f * TAU)) / 2;

/** Poloha středu Slunce na obloze vůči středu Měsíce a jeho poloměr, obojí v poloměrech Měsíce. null = Slunce není poblíž. */
export const R_SLUNCE_NEBE = RS / (DS - RZ) / (RM / (D - RZ));
export function slunceNaObloze(f, varianta) {
	if (cos(f * TAU) <= 0.5) return null;
	const [, y, z] = mistoMesice(f, varianta), s = [z / RM, -y / RM];
	return hypot(...s) < 3.2 ? s : null;
}
/** Druh zatmění: '' | 'mesicCastecne' | 'mesicUplne' | 'slunceCastecne' | 'slunceUplne' (Slunce tak, jak ho vidí ten, kdo má Měsíc přímo před sebou). */
export function zatmeni(f, varianta) {
	const [x, y, z] = mistoMesice(f, varianta), o = hypot(y, z);
	if (x > 0) { const st = polomerStinu(RZ, DS, x); return o + RM <= st ? 'mesicUplne' : o < st + RM ? 'mesicCastecne' : ''; }
	const s = o / RM; return s <= 1 - R_SLUNCE_NEBE ? 'slunceUplne' : s < 1 + R_SLUNCE_NEBE ? 'slunceCastecne' : '';
}
const JMENA = { mesicCastecne: 'částečné zatmění Měsíce', mesicUplne: 'úplné zatmění Měsíce', slunceCastecne: 'částečné zatmění Slunce', slunceUplne: 'úplné zatmění Slunce' };
export function nazevFaze(f) {
	const blizko = (a) => Math.abs(((f - a + 1.5) % 1) - 0.5) < 0.02;
	return blizko(0) ? 'nov' : blizko(0.25) ? 'první čtvrť' : blizko(0.5) ? 'úplněk' : blizko(0.75) ? 'poslední čtvrť' : f < 0.5 ? 'Měsíc dorůstá' : 'Měsíc couvá';
}
export const popisStavu = (f, varianta) => JMENA[zatmeni(f, varianta)] ?? nazevFaze(f);

/** Tmavé skvrny na Měsíci: [doprava, nahoru, k Zemi, kosinus velikosti]. Měsíc je k Zemi natočený pořád stejnou stranou. */
export const SKVRNY = [[-0.35, 0.5, 0.79, 0.94], [0.25, 0.45, 0.86, 0.965], [0.5, 0.2, 0.84, 0.965], [-0.6, 0.05, 0.8, 0.95], [-0.3, -0.35, 0.88, 0.97], [0.75, 0.3, 0.59, 0.985]].map(([x, y, z, k]) => { const d = hypot(x, y, z); return [x / d, y / d, z / d, k]; });
