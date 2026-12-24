// Fyzika stejnosměrného motoru: čisté funkce bez three.js a bez stránky. Čte je model, náhradní obrázek i zkouška.
// Osy: x doprava (od pólu N k pólu S), y nahoru, z k divákovi (osa hřídele).
// uhel = natočení cívky v radiánech proti směru hodin při pohledu zepředu; 0 = strana A cívky je vpravo u pólu S.
export const TAU = Math.PI * 2;
export const POLE = [1, 0, 0]; // magnetické pole míří od N k S
export const POLOMER = 1.16; // vzdálenost stran cívky od osy
export const KOMUTATOR = 0.55, MEZERA = (20 * Math.PI) / 180; // vnější poloměr; polovina úhlu mezery mezi polovinami
export const KARTACEK = 0.085; // polovina tloušťky kartáčku
/** Kartáček je užší než mezera, proto se v ní na chvíli nedotýká žádné poloviny. */
export const DOTYK = Math.PI / 2 - MEZERA + Math.asin(KARTACEK / KOMUTATOR);

export const zbytek = (u) => u - TAU * Math.round(u / TAU); // úhel převedený na −π až π
export const krat = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Které poloviny komutátoru se dotýká kartáček na místě `misto` (0 = vpravo, π = vlevo): 'A', 'B', nebo null. */
export function polovina(uhel, misto) {
	if (Math.abs(zbytek(misto - uhel)) < DOTYK) return 'A';
	if (Math.abs(zbytek(misto - uhel - Math.PI)) < DOTYK) return 'B';
	return null;
}

/**
 * Stav motoru v dané poloze. zapojeni 1 = plus zdroje je na levém kartáčku, −1 = na pravém; zapnuto = teče-li ze zdroje proud.
 * Vrátí pro strany A a B směr proudu [x, y, z], sílu [x, y, z] a celkový točivý účinek (kladný = proti směru hodin).
 */
export function stavMotoru(uhel, zapojeni, zapnuto = true) {
	const plus = polovina(uhel, zapojeni > 0 ? Math.PI : 0), minus = polovina(uhel, zapojeni > 0 ? 0 : Math.PI);
	const tece = zapnuto && !!plus && !!minus && plus !== minus;
	// komutátor je vpředu: z poloviny spojené s plusem teče proud její stranou cívky dozadu (−z) a druhou stranou zpátky
	const a = !tece ? 0 : plus === 'A' ? -1 : 1;
	const strana = (smer, posun) => {
		const misto = [POLOMER * Math.cos(uhel + posun), POLOMER * Math.sin(uhel + posun), 0], proud = [0, 0, smer];
		return { misto, proud, sila: krat(proud, POLE) };
	};
	const A = strana(a, 0), B = strana(-a, Math.PI);
	return { tece, proudA: a, A, B, moment: krat(A.misto, A.sila)[2] + krat(B.misto, B.sila)[2] };
}

// ── otáčení ───────────────────────────────────────────────────────────────
export const START = (-50 * Math.PI) / 180; // poloha na začátku kroku 1, mimo mrtvou polohu
/** Poloha cívky v krocích: závisí jen na úhlu stroje. Při obráceném proudu je zrcadlová. */
export const polohaKroku = (u, zapojeni) => (zapojeni > 0 ? START + u : Math.PI - START - u);

/** Volný chod od okamžiku u0: rychlost přejde plynule z v0 na v1 (1 = proti směru hodin, −1 = po směru). */
export const chod = (th0, u0, v0, v1) => ({ th0, u0, v0, v1, delka: 2.2 * Math.abs(v1 - v0) });
export function polohaChodu(d, u) {
	const t = u - d.u0;
	if (t >= d.delka) return d.th0 + ((d.v0 + d.v1) / 2) * d.delka + d.v1 * (t - d.delka);
	return d.th0 + d.v0 * t + ((d.v1 - d.v0) * t * t) / (2 * d.delka);
}
export const rychlostChodu = (d, u) => { const t = u - d.u0; return t >= d.delka ? d.v1 : d.v0 + ((d.v1 - d.v0) * t) / d.delka; };
