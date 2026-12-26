// Páky ve třech nástrojích: čísla, rozměry a průběh děje. Bez three.js, aby je šlo zkoušet samostatně.
// Příklad s kolečkem (45 kg ve 40 cm, držadla 120 cm, 150 N) a závaží 100 g = 1 N jsou z výkladu, čísla u kleští jsou zvolená.

/** a2 a F2 = břemeno; ruce = nabídka délek ramene v cm, každá dává sílu v celých newtonech */
export const NASTROJE = {
	kleste: { a2: 2, F2: 300, ruce: [6, 8, 10, 12], zacatek: 2, cm: 0.5, N: 0.009 },
	kolecko: { a2: 40, F2: 450, ruce: [90, 100, 120, 150], zacatek: 2, cm: 0.05, N: 0.0056 },
	vahy: { a: 20, teleso: 300, kus: 100, max: 5, zacatek: 1, cm: 0.13, N: 0.42 },
	vazeni: { teleso: 72, sada: [50, 20, 10, 5, 2, 1], cm: 0.13 },
};
export const G = 10; // N/kg
export const silaRuky = (co, a1) => { const n = NASTROJE[co]; return (n.F2 * n.a2) / a1; };
/** Tíha závaží v newtonech z hmotnosti v gramech */
export const tiha = (gramy) => (gramy / 1000) * G;

const orez = (x) => Math.min(1, Math.max(0, x));
const plynule = (x) => { const t = orez(x); return t * t * (3 - 2 * t); };
/** Skoro rovnoměrně, jen s měkkým začátkem a koncem: mezi částmi děje tak nevznikne pauza. */
const jemne = (x) => { const t = orez(x); return 0.75 * t + 0.25 * plynule(t); };
const cast = (q, od, po, f = jemne) => f((q - od) / (po - od));

// ── kleště: osa v počátku, drát 2 cm vlevo, rukojeti vpravo ──
export const DRAT = { x: -1, r: 0.15 };
export const DOTEK = Math.asin(DRAT.r / Math.abs(DRAT.x)); // otevření, při kterém se břity právě dotknou drátu
export const OTEVRENE = DOTEK + 0.1;
/** Tvar horní rukojeti při sevřených čelistech: výška nad osou nástroje v místě x */
export const rukojet = (x) => 0.2 + 0.8 * plynule((x - 0.2) / 2.2) - 0.02 * x;
/** Místo na horní rukojeti přesně X od osy (vodorovně), když je páka otočená o beta */
export function mistoRuky(X, beta) {
	const c = Math.cos(beta), s = Math.sin(beta); let x = X;
	for (let i = 0; i < 12; i++) x = (X + rukojet(x) * s) / c;
	return [x * c - rukojet(x) * s, x * s + rukojet(x) * c];
}
/** Děj kleští: q v sekundách. podil = jaká část plné síly působí, pad = odštípnutý kus padá, novy = drát se posouvá dopředu */
export const DEJ = { kleste: { konec: 5.7, plna: [1.6, 4.1], drzi: 2.5 }, kolecko: { konec: 7, plna: [0.9, 6.1], drzi: 2 } };
export function kleste(q) {
	const skus = 0.12;
	const beta = q < 1 ? OTEVRENE + (DOTEK - OTEVRENE) * cast(q, 0, 1) : q < 1.6 ? DOTEK * (1 - skus * cast(q, 1, 1.6)) : q < 4.1 ? DOTEK * (1 - skus) * (1 - cast(q, 1.6, 4.1)) : OTEVRENE * cast(q, 4.4, 5.7);
	const podil = q < 1 ? 0 : q < 1.6 ? cast(q, 1, 1.6) : q < 4.1 ? 1 : 0;
	return { beta, podil, pad: q < 4.1 ? 0 : orez((q - 4.1) / 0.7), novy: q < 4.1 ? 1 : cast(q, 5.1, 5.7) };
}

// ── kolečko: osa v počátku, náklad 40 cm vpravo, ruce ještě dál, všechno na jedné přímce s osou ──
export const KOLO = 0.9; // poloměr kola = výška osy nad zemí
export const ZDVIH = (4.5 * Math.PI) / 180; // tak malé natočení, že se ramena zkrátí o méně než půl centimetru
export function kolecko(q) {
	return { uhel: ZDVIH * (q < 3.5 ? cast(q, 0.9, 2) : 1 - cast(q, 5, 6.1)), podil: q < 0.9 ? cast(q, 0, 0.9) : q < 6.1 ? 1 : 1 - cast(q, 6.1, 7), rychlost: 1.6 * (q < 3.5 ? cast(q, 1.7, 2.4) : 1 - cast(q, 4.7, 5.3)) };
}
export const vPlneSile = (co, q) => q >= DEJ[co].plna[0] && q < DEJ[co].plna[1];

// ── váhy: náklon jen z celých gramů, takže rovnováha je přesná nula ──
export function naklon(vlevo, vpravo, plny) {
	const r = vlevo - vpravo;
	return r === 0 ? 0 : Math.sign(r) * (0.07 + 0.13 * orez(Math.abs(r) / plny)); // kladný = levá miska dole
}
/** Pořadí při chodu: u páky přibývá a ubývá po jednom závaží, u vážení se zkouší, dokud se váhy nesrovnají */
export const VAZENI_DEJ = [[], [50], [50, 20], [50, 20, 10], [50, 20], [50, 20, 5], [50, 20], [50, 20, 2]];
export const soucet = (z) => z.reduce((a, b) => a + b, 0);
