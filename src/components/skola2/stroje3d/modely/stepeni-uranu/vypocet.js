// Štěpení uranu, řetězová reakce a slučování: počty částic, časy a polohy. Bez three.js.
// Děj je v každém nastavení funkcí jediného čísla f (0 až 1 = jeden průběh), takže obraz i texty sedí v každém okamžiku.
export const CYKLUS = 14; // sekund na jeden průběh

// ── počty: A = nukleonové číslo, Z = protonové číslo ──
export const URAN = { A: 235, Z: 92 }, NEUTRON = { A: 1, Z: 0 }, NOVYCH = 3;
export const BARYUM = { A: 141, Z: 56 }, KRYPTON = { A: 92, Z: 36 };
export const VODIK = { A: 2, Z: 1 }, VODIK_2 = { A: 3, Z: 1 }, HELIUM = { A: 4, Z: 2 };
export const PRED = { A: URAN.A + NEUTRON.A, Z: URAN.Z + NEUTRON.Z };
export const KOLA = [1, NOVYCH, NOVYCH * NOVYCH]; // kolik jader se rozdělí v 1., 2. a 3. kole

// ── počítání s body v prostoru ──
export const hladce = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
export const cast = (f, od, po) => Math.min(1, Math.max(0, (f - od) / (po - od)));
export const plus = (a, b, k = 1) => a.map((x, i) => x + k * b[i]);
export const krat = (a, k) => a.map((x) => x * k);
export const skalar = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const delka = (a) => Math.sqrt(skalar(a, a));
export const jednotkovy = (a) => krat(a, 1 / delka(a));
export const krizem = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Otočení bodu kolem jednotkové osy. */
export function otoc(p, osa, u) { const c = Math.cos(u), s = Math.sin(u), k = krizem(osa, p), d = skalar(osa, p) * (1 - c); return p.map((x, i) => x * c + k[i] * s + osa[i] * d); }
const nahodna = (z) => () => (z = (z * 48271) % 2147483647) / 2147483647;

const KDY = [4, 9, 14, 20, 27, 35, 44, 54, 66, 80, 100, 130, 170, 220, 290]; // ve kterých kolech se ukládá, jak se úlomek zakulacuje
/** Shluk kuliček: body se přitahují ke středu a nesmějí se překrývat. Vrací body se středem v počátku; do `cesta` uloží polohy cestou. */
export function srovnej(body, r, cesta, sila = 0.09, kol = 260) {
	const b = body.map((x) => [...x]), n = b.length, min = 2 * r;
	for (let k = 0; k < kol; k++) {
		const tah = sila * (1 - k / kol) ** 2;
		for (const x of b) for (let i = 0; i < 3; i++) x[i] -= x[i] * tah;
		for (let opak = 0; opak < 2; opak++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
			const p = b[i], q = b[j], x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], d2 = x * x + y * y + z * z;
			if (d2 >= min * min) continue;
			const d = Math.sqrt(d2) || 1e-6, m = (min - d) / d / 2;
			p[0] -= x * m; p[1] -= y * m; p[2] -= z * m; q[0] += x * m; q[1] += y * m; q[2] += z * m;
		}
		if (cesta && KDY.includes(k)) cesta.push(b.map((x) => [...x]));
	}
	const s = stred(b); return b.map((x) => plus(x, s, -1));
}
export const stred = (b) => krat(b.reduce((a, x) => plus(a, x), [0, 0, 0]), 1 / b.length);
/** Vybere k bodů rovnoměrně rozložených ve shluku (vždy ten nejdál od už vybraných). */
function rozptyl(ktere, body, k, zakaz) {
	const volne = ktere.filter((i) => !zakaz.has(i)), dal = new Map(volne.map((i) => [i, 1e9])), v = []; let ted = volne[0];
	while (v.length < k) { v.push(ted); dal.delete(ted); let nej = -1; for (const [i, d] of dal) { const e = Math.min(d, delka(plus(body[i], body[ted], -1))); dal.set(i, e); if (e > nej) { nej = e; ted = i; } } }
	return v;
}

// ── 1. štěpení jednoho jádra: nakreslené jsou všechny protony a neutrony ──
export const R = 0.2; // poloměr kuličky
export const T = { zasah: 0.17, trha: 0.33, volne: 0.4, konec: 0.93, pryc: 0.955 };
export const OSA = jednotkovy([0.9, 0.34, -0.27]); // krypton letí po směru osy, baryum proti němu
export const PRILET = jednotkovy([-0.86, 0.3, 0.42]); // odkud přiletí první neutron
export const SMERY = [[-0.86, 0.22, -0.46], [-0.14, 0.82, 0.56], [-0.21, -0.7, 0.69]].map(jednotkovy); // kam vyletí nové neutrony, ne v jedné rovině
const DALEKO = 2.9, ODSTUP_N = 1.95, ODSTUP_J = 4.3; // vzdálenosti: přilétající neutron, nové neutrony, rozestup úlomků

let stavba = null;
/** Která částice kam patří: 236 kuliček, skupina 'ba', 'kr' nebo číslo nového neutronu; počty protonů i neutronů se po celý děj nemění. */
export function jadroUranu() {
	if (stavba) return stavba;
	const N = PRED.A, h = nahodna(20261), zac = []; while (zac.length < N) { const p = [h(), h(), h()].map((x) => 3.6 * x - 1.8); if (delka(p) < 1.8) zac.push(p); }
	const misto = srovnej(zac, R), polomer = Math.max(...misto.map(delka)) + R;
	const nej = (smer, krom) => misto.map((p, i) => [skalar(p, smer), i]).filter(([, i]) => !krom.has(i)).sort((a, b) => b[0] - a[0])[0][1];
	const prvni = nej(PRILET, new Set()), nove = []; for (const s of SMERY) nove.push(nej(s, new Set([prvni, ...nove])));
	const zbytek = misto.map((p, i) => i).filter((i) => !nove.includes(i)).sort((a, b) => skalar(misto[a], OSA) - skalar(misto[b], OSA));
	const ba = zbytek.slice(0, BARYUM.A), kr = zbytek.slice(BARYUM.A), skupina = [], proton = Array(N).fill(false), cil = [];
	const teziste = {}, polomery = {};
	for (const [jm, ktere, Z] of [['ba', ba, BARYUM.Z], ['kr', kr, KRYPTON.Z]]) {
		const s = (teziste[jm] = stred(ktere.map((i) => misto[i]))), zacatek = ktere.map((i) => plus(misto[i], s, -1)), cesta = [zacatek], q = srovnej(zacatek, R, cesta, 0.012, 420); cesta.push(q);
		polomery[jm] = Math.max(...q.map(delka)) + R;
		ktere.forEach((i, k) => { skupina[i] = jm; cil[i] = cesta.map((c) => c[k]); });
		for (const i of rozptyl(ktere, misto, Z, new Set([prvni]))) proton[i] = true;
	}
	nove.forEach((i, k) => { skupina[i] = k; });
	return (stavba = { misto, polomer, prvni, nove, skupina, proton, cil, teziste, polomery });
}
/** Kulička úlomku na cestě ze svého místa v uranu na místo v kulatém úlomku, t = 0 až 1. */
function zakulat(protahni, cesta, t) { const x = t * (cesta.length - 1), k = Math.min(cesta.length - 2, Math.floor(x)), z = x - k, p = cesta[k].map((a, i) => a + z * (cesta[k + 1][i] - a)); return t < 1 ? protahni(p) : p; }
/** Stav štěpení v čase f: poloha všech kuliček, středy úlomků a co se právě děje. */
export function stepeni(f) {
	const J = jadroUranu(), doletel = f >= T.zasah, oddeleno = f >= T.volne;
	const kmit = doletel && f < T.trha + 0.04 ? 0.1 * Math.sin(cast(f, T.zasah, T.trha) * 6 * Math.PI) * (1 - cast(f, T.trha, T.trha + 0.04)) : 0; // jádro se protahuje a zplošťuje
	const t = hladce(cast(f, T.trha, T.trha + 0.13)), let2 = cast(f, T.trha, T.konec), odstup = ODSTUP_J * (0.35 * t + 0.65 * let2 * (2 - let2));
	const posun = { ba: (-odstup * KRYPTON.A) / PRED.A, kr: (odstup * BARYUM.A) / PRED.A }; // těžší úlomek letí pomaleji
	const protahni = (p) => { const v = skalar(p, OSA), a = 1 + kmit, b = 1 - kmit / 2; return p.map((x, i) => (x - v * OSA[i]) * b + v * a * OSA[i]); };
	const mira = f < T.konec ? 1 : f < T.pryc ? 1 - hladce(cast(f, T.konec, T.pryc)) : hladce(cast(f, T.pryc, 1)); // na konci úlomky zmizí a objeví se nové jádro
	const znovu = f >= T.pryc, stredy = {};
	for (const k of ['ba', 'kr']) stredy[k] = plus(krat(J.teziste[k], 1 - t), OSA, posun[k]);
	const uvolneni = cast(f, T.trha, T.konec), nove = J.nove.map((i, k) => plus(protahni(J.misto[i]), SMERY[k], let2 * (2 - let2) * ODSTUP_N));
	const body = J.misto.map((p, i) => {
		if (i === J.prvni && (f < T.zasah || znovu)) return plus(p, PRILET, znovu ? DALEKO : DALEKO * (1 - f / T.zasah));
		if (znovu) return krat(p, mira);
		if (f < T.trha) return protahni(p);
		const g = J.skupina[i]; if (typeof g === 'number') return nove[g];
		return plus(stredy[g], krat(otoc(zakulat(protahni, J.cil[i], cast(f, T.trha, T.trha + 0.2)), OSA, (g === 'ba' ? 1 : -1) * 6 * uvolneni * uvolneni), mira)); // na konci se úlomek zmenší jako celek, nerozpadá se
	});
	const doba = znovu ? 'znovu' : !doletel ? 'leti' : f < T.trha ? 'kmita' : !oddeleno ? 'trha' : f < T.konec ? 'hotovo' : 'mizi';
	return { doba, body, mira, stredy, nove, prvni: body[J.prvni], leti: f < T.zasah, vylety: f >= T.volne && f < T.konec, celek: f < T.trha || znovu, zablesk: f >= T.trha && f < T.trha + 0.24 ? cast(f, T.trha, T.trha + 0.24) : null };
}

// ── 2. řetězová reakce: jádra jsou nakreslená jako koule ──
export const RU = 0.46, RBA = 0.37, RKR = 0.32, RN = 0.14;
export const TR = { zasah: [0.12, 0.36, 0.6], konec: 0.93, pryc: 0.955 }, ROZLET = 0.62, KONEC_LETU = 1.9;
const PRILET_R = jednotkovy([0.94, 0.08, 0.31]);
export const JADRA = [[0, 0, 0], [-0.51, -1.74, 0.96], [1.35, 1.54, 0.1], [-0.76, 0.51, -1.84], [0.08, -0.78, 2.31], [-2.19, -1.3, 0.69], [1.21, -1.95, 1.18], [2.48, 1.23, 1.41], [0.56, 1.82, -1.43], [2.98, 2.06, -0.24], [-1.97, -0.74, -1.79], [0.96, 0.36, -2.13], [-2.37, 1.18, -1.78]];
const OSY = [[-0.69, 0.61, 0.4], [0.22, 0.56, -0.8], [-0.13, 0.96, -0.24], [0.27, -0.26, 0.93], [0.22, 0.73, 0.65], [-0.04, 0.96, 0.28], [-0.55, -0.65, 0.53], [0.53, -0.84, -0.08], [-0.27, 0.88, 0.4], [0.54, 0.84, -0.08], [-0.36, 0.93, -0.11], [0.83, -0.56, -0.02], [0.38, 0.45, -0.81]].map(jednotkovy);
const VEN = [[0.58, -0.7, 0.42], [-0.86, 0.38, 0.33], [0.58, -0.03, -0.81], [-0.86, -0.5, -0.1], [-0.55, 0.46, -0.69], [0.77, 0.08, -0.63], [-0.32, 0.81, 0.49], [-0.69, 0.13, -0.72], [0.46, -0.54, -0.7], [-0.86, -0.48, 0.18], [0.31, 0.68, 0.66], [-0.08, -0.6, -0.8], [-0.05, -0.16, -0.99], [0.87, -0.28, 0.41], [-0.92, 0.07, 0.38], [-0.96, 0.12, -0.26], [0.17, 0.12, 0.98], [0.66, -0.7, -0.26], [0.1, 0.41, 0.91], [-0.77, -0.16, -0.61], [0.93, -0.23, -0.3], [-0.23, -0.97, -0.1], [0.08, 0.15, 0.99], [0.5, 0.86, -0.07], [-0.2, 0.75, 0.63], [0.91, 0.04, 0.41], [-0.76, -0.5, -0.41]].map(jednotkovy);
/** Každé jádro: kde leží, ve kterém kole se rozdělí, kam odletí jeho úlomky a který neutron ho zasáhne. */
export const RETEZ = JADRA.map((misto, i) => ({ misto, kolo: i === 0 ? 0 : i < 4 ? 1 : 2, osa: OSY[i] }));
/** Všech 40 neutronů: první, pak 3, 9 a 27. Kdy a odkud vyletí, kam míří a do čeho narazí (jádro, nebo null = letí dál). */
export const NEUTRONY = [{ kolo: -1, od: plus([0, 0, 0], PRILET_R, 3.1), kam: JADRA[0], start: 0, cil: TR.zasah[0], jadro: 0 }];
for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const j = 3 * i + k + 1, kolo = i ? 1 : 0; NEUTRONY.push({ kolo, od: JADRA[i], kam: JADRA[j], start: TR.zasah[kolo], cil: TR.zasah[kolo + 1], jadro: j }); }
VEN.forEach((s, k) => { const od = JADRA[4 + Math.floor(k / 3)]; NEUTRONY.push({ kolo: 2, od, kam: plus(od, s, KONEC_LETU), start: TR.zasah[2], cil: TR.konec, jadro: null }); });
for (const q of NEUTRONY) { q.smer = jednotkovy(plus(q.kam, q.od, -1)); q.delka = delka(plus(q.kam, q.od, -1)) - (q.jadro === null ? 0 : RU); }
/** Stav řetězové reakce v čase f. */
export function retez(f) {
	const znovu = f >= TR.pryc, g = znovu ? 0 : f, mira = f < TR.konec ? 1 : znovu ? hladce(cast(f, TR.pryc, 1)) : 1 - hladce(cast(f, TR.konec, TR.pryc));
	const jadra = RETEZ.map((j) => { const z = TR.zasah[j.kolo], cele = g < z, o = ROZLET * (1 - (1 - cast(g, z, z + 0.14)) ** 2); return { cele, ba: plus(j.misto, j.osa, -0.24 - o * 0.8 + 0.08), kr: plus(j.misto, j.osa, 0.3 + o * 1.2 - 0.12), zablesk: g >= z && g < z + 0.09 ? cast(g, z, z + 0.09) : null }; });
	const neutrony = NEUTRONY.map((q) => ({ je: g >= q.start && g < q.cil, bod: plus(q.od, q.smer, q.delka * cast(g, q.start, q.cil)), zbyva: q.delka * (1 - cast(g, q.start, q.cil)), usel: q.delka * cast(g, q.start, q.cil) }));
	return { jadra, neutrony, mira, znovu, kol: TR.zasah.filter((z) => g >= z).length, rozdeleno: jadra.filter((j) => !j.cele).length, leti: neutrony.filter((q) => q.je).length };
}

// ── 3. slučování: vodík s 1 neutronem a vodík se 2 neutrony se spojí v jádro helia a jeden neutron odletí, 2 + 3 = 4 + 1 ──
export const RF = 0.55, TF = { setkani: 0.36, spojeno: 0.4, konec: 0.93, pryc: 0.955 }, SMER_F = jednotkovy([0.88, 0.22, 0.42]), DALEKO_F = 2.5;
const PROTON_F = [true, false, true, false, false], ODLET_F = 1.4, RADA_F = RF * Math.sqrt(3); // první jádro: kuličky 0 a 1, druhé: 2, 3 a 4; kulička 4 odletí
export const slouceniProton = (i) => PROTON_F[i];
export const OBAL_F = [2 * RF + 0.12, RF * (1 + 2 / Math.sqrt(3)) + 0.12]; // poloměry obalů obou jader vodíku
/** Stav slučování v čase f. Dvojice kuliček jsou na sebe kolmé, a když se dotknou, tvoří čtyřstěn: všechny čtyři se dotýkají. Pátá kulička je na odvrácené straně druhého jádra a po nárazu odletí; helium se pohne opačně, čtyřikrát pomaleji. */
export function slucovani(f) {
	const znovu = f >= TF.pryc, g = znovu ? 0 : f, dotyk = RF / Math.SQRT2, u = 2 * Math.PI * 4 * f, kolmo = jednotkovy(krizem(SMER_F, [0, 1, 0]));
	const chveni = 0.35 * RF * Math.abs(Math.sin(cast(g, TF.setkani, 0.7) * 5 * Math.PI)) * (1 - cast(g, TF.setkani, 0.7)); // po nárazu se jádro ještě chvíli chvěje
	const d = dotyk + (DALEKO_F - dotyk) * (1 - cast(g, 0, TF.setkani)) + chveni, stredy = [krat(SMER_F, -d), krat(SMER_F, d + RADA_F / 3)];
	const let2 = cast(g, TF.setkani, TF.konec), usel = ODLET_F * let2 * (2 - let2), helium = krat(SMER_F, -usel / 4), volny = krat(SMER_F, dotyk + RADA_F + usel);
	const mira = f < TF.konec ? 1 : znovu ? hladce(cast(f, TF.pryc, 1)) : 1 - hladce(cast(f, TF.konec, TF.pryc));
	const body = PROTON_F.map((_, i) => { const k = i < 2 ? 0 : 1; if (i === 4) return g < TF.setkani ? krat(SMER_F, d + RADA_F) : volny; return plus(plus(helium, SMER_F, k ? d : -d), otoc(k ? kolmo : jednotkovy(krizem(kolmo, SMER_F)), SMER_F, u), (i % 2 ? -1 : 1) * RF); });
	return { doba: znovu ? 'znovu' : g < TF.setkani ? 'leti' : g < TF.spojeno ? 'spojuje' : f < TF.konec ? 'hotovo' : 'mizi', body, stredy, helium, volny, mira, spojeno: g >= TF.setkani, zablesk: g >= TF.setkani && g < TF.setkani + 0.24 ? cast(g, TF.setkani, TF.setkani + 0.24) : null };
}
