// Kmitání a vlnění: jen výpočty, bez three.js. Používá je model, náhradní obrázek i zkoušky.
// Zdroj kmitá s výchylkou a · sin(2π · fáze). Částice ve vzdálenosti d od zdroje dělá totéž, jen o d : v později.
// Poloha částice je vždy klidové místo + výchylka, takže se částice nemůže s vlnou nikam odstěhovat.
export const TAU = Math.PI * 2;

/** Závaží na pružině: jeden kmit trvá 1 sekundu skutečného času. Dole y < 0. */
export const ZAVAZI = { T: 1, A: 0.8, stazeni: 0.4, tlumeni: 0.3, konec: 0.012 };
const hladce = (k) => k * k * (3 - 2 * k);

export class Zavazi {
	constructor() { this.klid(true); }
	/** Vrátí závaží do rovnovážné polohy; hned = bez přejezdu. */
	klid(hned = false) { this.od = hned ? 0 : this.y; this.kmita = false; this.t = 0; this.tlumi = false; this.prejezd = hned ? 1 : 0; }
	/** Stáhne závaží do dolní krajní polohy a pustí ho. */
	pust(tlumi = false) { this.od = this.y ?? 0; this.kmita = true; this.t = 0; this.tlumi = tlumi; this.prejezd = 0; }
	rozkmit(t) { return ZAVAZI.A * (this.tlumi ? Math.exp(-ZAVAZI.tlumeni * t) : 1); }
	get y() {
		const cil = this.kmita ? -this.rozkmit(this.t) * Math.cos((TAU * this.t) / ZAVAZI.T) : 0;
		return this.prejezd < 1 ? this.od + ((this.kmita ? -ZAVAZI.A : 0) - this.od) * hladce(this.prejezd) : cil;
	}
	/** Posune čas; `doT` = kde se zastavit. Vrátí true, když se už nemá co hýbat. */
	jed(dt, doT = Infinity, tempo = 1) {
		if (this.prejezd < 1) { this.prejezd = Math.min(1, this.prejezd + dt / ZAVAZI.stazeni); return this.prejezd >= 1 && (!this.kmita || doT <= 0); }
		if (!this.kmita) return true;
		this.t = Math.min(doT, this.t + dt * tempo);
		if (this.tlumi && this.rozkmit(this.t) < ZAVAZI.konec) { this.kmita = false; return true; }
		return this.t >= doT;
	}
	get kmitu() { return Math.floor(this.t / ZAVAZI.T + 1e-6); }
}

/** Prostředí. d = vzdálenost od zdroje, v = rychlost vlny, A = největší výchylka, nabeh = za kolik sekund se zdroj rozkmitá naplno nebo utichne. */
export const SVETY = {
	// stejný příklad jako ve výkladu: v = 2 m/s, T = 3 s, λ = 6 m (1 jednotka modelu = 1 m)
	pricne: { v: 2, f: 1 / 3, A: 1, nabeh: 0.75, delka: 12, roztec: 0.5, oznacene: [3, 9] },
	podelne: { v: 2, f: 1 / 3, A: 0.5, nabeh: 1.5, delka: 12, vyska: 1.05, hloubka: 0.6, oznacene: [6] },
	// vzduch kolem ladičky: d se měří od ramene ladičky (poloměr r0) ven
	vzduch: { v: 1.2, nabeh: 0.4, r0: 0.6, R: 5, delka: 4.4, vyska: 0.3, oznacene: [2.5], uhel: 0.42, vyrez: 0.68 },
};
/** Dvě ladičky. Vyšší má dvakrát větší frekvenci a poloviční výchylku. */
export const TONY = { 1: { f: 0.5, A: 0.16, pata: -2.3 }, 2: { f: 1, A: 0.08, pata: -1.35 } };

/** Vlna si pamatuje, jak zdroj kmital. Co udělal zdroj před d : v sekundami, dělá teď částice ve vzdálenosti d. */
export class Vlna {
	constructor({ v, delka, nabeh }) { this.v = v; this.nabeh = nabeh; this.dosah = delka / v; this.vycisti(); }
	vycisti() { this.t = 0; this.faze = 0; this.a = 0; this.zmena = 0; this.f = 0; this.zapis = [{ t: 0, faze: 0, a: 0 }]; }
	/** Zdroj kmitá už dlouho a vlna je všude. */
	ustal(f, a, faze) {
		const z = this.dosah + 1; this.t = z; this.zmena = 0; this.faze = faze; this.a = a; this.f = f;
		this.zapis = [{ t: 0, faze: faze - f * z, a }, { t: z, faze, a }];
	}
	get ustalena() { return this.a > 0 && this.t - this.zmena >= this.dosah; }
	get ticho() { return this.a === 0 && this.t - this.zmena >= this.dosah; }
	/** Posune čas o dt; zdroj přitom kmitá s frekvencí f a výchylka jde k hodnotě cil. */
	jed(dt, f, cil, plna = cil) {
		if (!(dt > 0)) return;
		const zbyva = Math.abs(cil - this.a), ubyde = (plna * dt) / this.nabeh;
		if (zbyva > 0 && zbyva > ubyde) { this.krok(dt, f, this.a + Math.sign(cil - this.a) * ubyde); this.zmena = this.t; return; }
		if (zbyva > 0) { const k = Math.min(dt, (zbyva / plna) * this.nabeh); this.krok(k, f, cil); this.zmena = this.t; dt -= k; if (dt <= 0) return; }
		if (f !== this.f && this.a) this.zmena = this.t;
		this.krok(dt, f, cil);
	}
	krok(dt, f, a) {
		this.t += dt; this.faze += f * dt; this.a = a; this.f = f; this.zapis.push({ t: this.t, faze: this.faze, a });
		let i = 0; while (i < this.zapis.length - 2 && this.zapis[i + 1].t < this.t - this.dosah - 0.5) i++;
		if (i > 30) this.zapis.splice(0, i);
	}
	/** Výchylka částice, která je v klidu ve vzdálenosti d od zdroje. */
	vychylka(d) {
		const cas = this.t - Math.max(0, d) / this.v, z = this.zapis;
		if (cas <= z[0].t) return 0;
		let i = 0, j = z.length - 1; while (j - i > 1) { const k = (i + j) >> 1; if (z[k].t <= cas) i = k; else j = k; }
		const p = z[i], q = z[j], k = q.t > p.t ? Math.min(1, (cas - p.t) / (q.t - p.t)) : 1;
		return (p.a + (q.a - p.a) * k) * Math.sin(TAU * (p.faze + (q.faze - p.faze) * k));
	}
	/** Kolikrát jsou u podélné vlny částice blíž u sebe než v klidu (1 = jako v klidu). */
	hustota(d) { const e = 0.02, a = Math.max(0, d - e); return 1 / (1 + (this.vychylka(d + e) - this.vychylka(a)) / (d + e - a)); }
}

// ── rozmístění částic v klidu: náhodné, ale vždy stejné a s rozestupy ──
function nahoda(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function rozsyp(pokusu, rozestup, bod, volno) {
	const mriz = new Map(), body = [], c = (x) => Math.floor(x / rozestup);
	for (let n = 0; n < pokusu; n++) {
		const p = bod(); if (!p || volno.some(([q, r]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < r)) continue;
		const [i, j, k] = p.map(c); let ok = true;
		for (let a = -1; ok && a < 2; a++) for (let b = -1; ok && b < 2; b++) for (let e = -1; ok && e < 2; e++) for (const q of mriz.get(`${i + a},${j + b},${k + e}`) ?? []) if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < rozestup) { ok = false; break; }
		if (!ok) continue;
		const klic = `${i},${j},${k}`; if (!mriz.has(klic)) mriz.set(klic, []); mriz.get(klic).push(p); body.push(p);
	}
	return body;
}
/** Místo označené částice: u desky je v přední řadě, u ladičky vpravo vpředu nahoře. */
export const MISTO = {
	podelne: [SVETY.podelne.oznacene[0], 0, SVETY.podelne.hloubka + 0.2],
	vzduch: (() => { const { r0, oznacene: [d], uhel } = SVETY.vzduch; return [(r0 + d) * Math.cos(uhel), 0.34, (r0 + d) * Math.sin(uhel)]; })(),
};
/** Klidová místa částic: [x = vzdálenost od desky, y, z]. */
export function casticePodelne() {
	const { delka, vyska, hloubka } = SVETY.podelne, r = nahoda(7);
	return rozsyp(24000, 0.27, () => [0.14 + r() * (delka - 0.14), (2 * r() - 1) * vyska, (2 * r() - 1) * hloubka], [[MISTO.podelne, 0.5]]);
}
/** Klidová místa částic vzduchu kolem ladičky; vpředu je výřez, aby na ladičku bylo vidět. */
export function casticeVzduchu() {
	const { r0, R, vyska, vyrez } = SVETY.vzduch, r = nahoda(11);
	return rozsyp(60000, 0.23, () => {
		const q = Math.sqrt((r0 + 0.12) ** 2 + r() * (R * R - (r0 + 0.12) ** 2)), u = r() * TAU, z = q * Math.sin(u);
		return Math.abs(Math.atan2(q * Math.cos(u), z)) < vyrez ? null : [q * Math.cos(u), (2 * r() - 1) * vyska, z];
	}, [[MISTO.vzduch, 0.48]]);
}
