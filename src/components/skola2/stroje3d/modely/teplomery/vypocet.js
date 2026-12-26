// Teploměry a termostat: všechna čísla modelu. Bez three.js, aby je šlo zkontrolovat i mimo prohlížeč.
const RAD = Math.PI / 180, meze = (x, a, b) => Math.min(b, Math.max(a, x));

// ── Teploměry: jedna teplota t (°C) pro všechny tři ─────────────────────────
export const ROZSAH = { od: -20, do: 50, zacatek: 25 }; // posuvník „Teplota vzduchu“
export const CHOD = { od: -15, do: 45, rychlost: 6 }; // Spustit: vzduch se střídavě otepluje a ochlazuje, °C za sekundu

/** Kapalinový: výška konce sloupce je přímo úměrná teplotě. */
export const KAPALINA = { od: -30, do: 50, y0: -1.4, y1: 1.96 };
export const vyskaSloupce = (t) => KAPALINA.y0 + ((t - KAPALINA.od) * (KAPALINA.y1 - KAPALINA.y0)) / (KAPALINA.do - KAPALINA.od);

/** Bimetalový: ručička na kruhové stupnici, 0 °C nahoře, 27° na každých 10 °C, zahřátí po směru hodin (kladný úhel = po směru). */
export const KRUH = { od: -50, do: 50, naStupen: 2.7 };
export const uhelRucicky = (t) => t * KRUH.naStupen;

/** Stočený pásek: vnější konec je připevněný, vnitřní otáčí ručičkou. Teplem se odmotává, délka pásku zůstává. */
export const SPIRALA = { ven: 1.06, dovnitr: 0.24, zavitu: 3, start: -90 * RAD, vrstva: 0.058 };
const navinuti = (t) => (SPIRALA.zavitu * 360 - uhelRucicky(t)) * RAD;
const DELKA = navinuti(0) * (SPIRALA.dovnitr + (SPIRALA.ven - SPIRALA.dovnitr) * 0.52);
export function spirala(t) {
	const A = navinuti(t), D = SPIRALA.ven - SPIRALA.dovnitr, p = D / (DELKA / A - SPIRALA.dovnitr) - 1;
	// u = 0 vnější konec, 1 vnitřní; vrací [x, y, směr ven x, směr ven y]
	const f = (u) => { const w = 1 - u, r = SPIRALA.dovnitr + D * w ** p, a = SPIRALA.start + A * u, c = Math.cos(a), s = Math.sin(a); return [r * c, r * s, c, s]; };
	return Object.assign(f, { navinuti: A, konec: SPIRALA.start + A });
}

/** Digitální: celé stupně. */
export const napis = (t) => `${Math.round(t) < 0 ? '\u2212' : ''}${Math.abs(Math.round(t))}`;
export const stupne = (t) => `${napis(t)}\u00a0°C`;

/** Plynulé přiblížení k cíli: rychle zdálky, ke konci pomaleji, nakonec přesně cíl. */
export function dojed(t, cil, dt, nejvic = 30) {
	const r = cil - t, k = meze(Math.abs(r) * 2.4, 2, nejvic) * dt;
	return Math.abs(r) <= k ? cil : t + Math.sign(r) * k;
}

// ── Termostat: tři zpoždění za sebou (topné těleso → okolí pásku → pásek), spíná a rozpíná sám pásek ──
// Teploty jsou jen vnitřní jednotky, dětem se číslo neukazuje.
export const TERMOSTAT = { okoli: 20, topeni: 400, zpozdeni: 2.5, stred: 200, krok: 0.005, pruh: [20, 280], nastaveni: { od: 175, do: 225, zacatek: 200 }, L: 4.8, ohyb: 0.008 };
const Q = TERMOSTAT;
export const novyTermostat = (nastavena = Q.nastaveni.zacatek) => ({ teleso: Q.okoli, vzduch: Q.okoli, pasek: Q.okoli, nastavena, zbytek: 0 });
/** Obvod je sepnutý, dokud se pásek opírá o kontakt, tedy dokud není teplejší než nastavená teplota. */
export const sepnuto = (m) => m.pasek <= m.nastavena;
export function posunTermostat(m, dt) {
	m.zbytek += dt;
	while (m.zbytek >= Q.krok) {
		const d = Q.krok / Q.zpozdeni, cil = Q.okoli + (sepnuto(m) ? Q.topeni : 0);
		m.zbytek -= Q.krok;
		m.teleso += (cil - m.teleso) * d; m.vzduch += (m.teleso - m.vzduch) * d; m.pasek += (m.vzduch - m.pasek) * d;
	}
	return m;
}
/** Úhel, o který se ohne volný konec pásku (dolů kladně). Kontakt nedovolí pásku jít výš, než kam je nastavený. */
export const uhelVolny = (teplota) => (teplota - Q.stred) * Q.ohyb;
export const uhelPasku = (m) => uhelVolny(Math.max(m.pasek, m.nastavena));
/** Pásek stálé délky ohnutý do oblouku: u = 0 držák, 1 volný konec; vrací [x, y, kolmice x, kolmice y]. */
export function oblouk(uhel) {
	return (u) => { const a = uhel * u; if (Math.abs(uhel) < 1e-6) return [Q.L * u, -Q.L * u * a / 2, a, 1]; const R = Q.L / uhel; return [R * Math.sin(a), -R * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]; };
}
export const naPruhu = (teplota) => meze(((teplota - Q.pruh[0]) / (Q.pruh[1] - Q.pruh[0])) * 100, 0, 100);
export const jeTeple = (m) => meze((m.teleso - Q.okoli) / 300, 0, 1); // jak moc topné těleso žhne

/** Kroky termostatu: kdy krok končí. `rust` = pásek se právě zahřívá. */
export const KROKY_TERMOSTATU = [
	{ konec: (m) => m.teleso > 230 },
	{ konec: (m) => m.pasek >= m.nastavena - 6 },
	{ konec: (m, pred) => !sepnuto(m) && m.pasek < pred.pasek },
	{ konec: (m) => !sepnuto(m) && m.teleso < 95 },
	{ konec: (m) => sepnuto(m) && m.teleso > 190 },
	{ nastavena: Q.nastaveni.do, konec: (m) => !sepnuto(m) && m.pasek > m.nastavena + 25 },
];
/** Stav na začátku a na konci každého kroku; počítá se stejným výpočtem jako chod. */
export function casovaOsa() {
	const m = novyTermostat(), osa = [];
	for (const k of KROKY_TERMOSTATU) {
		if (k.nastavena) m.nastavena = k.nastavena;
		const od = { ...m, zbytek: 0 }; let t = 0, pred;
		do { pred = { ...m }; posunTermostat(m, 0.02); t += 0.02; } while (!k.konec(m, pred) && t < 30);
		osa.push({ od, do: { ...m, zbytek: 0 }, trvani: t });
	}
	return osa;
}
