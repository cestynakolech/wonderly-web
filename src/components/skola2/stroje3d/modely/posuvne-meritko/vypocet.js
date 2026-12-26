// Posuvné měřítko: rozměry a čtení stupnice. Bez three.js, aby šly výpočty zkoušet samostatně.
// Ve scéně je 1 jednotka = 1 cm = 10 dílků stupnice, tedy 1 dílek = 1 mm.
export const NULA = 1; // o kolik cm je nula stupnice (a stejně tak ryska) vpravo od hrany čelisti
export const DELKA = 5.8; // pravý konec pevné části; v něm končí i hloubkoměr při zavřených čelistech
export const STUPNICE = { od: 0, do: 45 };
export const ROZSAH = { od: 0, do: 30 }; // kam až dojede posuvná část modelu (mm)
export const HRANOL = { sirka: 24, hloubka: 18, stena: 5 }; // dutina v dřevěném hranolu (mm)
export const TRUBKA = { prumer: 22, stena: 1 };

/** od–do = kam těleso posuvnou část pustí, start = odkud se měří, dotyk = kde se měřidlo tělesa dotkne. */
export const MERENI = {
	nic: { od: 0, do: ROZSAH.do, start: 20, dotyk: 0 },
	trubka: { od: TRUBKA.prumer, do: ROZSAH.do, start: ROZSAH.do, dotyk: TRUBKA.prumer },
	sirka: { od: 0, do: HRANOL.sirka, start: 5, dotyk: HRANOL.sirka },
	hloubka: { od: 0, do: HRANOL.hloubka, start: 0, dotyk: HRANOL.hloubka },
};
export const RYCHLOST = { chod: 5, krok: 5, zacatek: 70, tah: 60 }; // mm za sekundu
export const VYDRZ = { dotyk: 0.8, start: 0.15 }; // jak dlouho chod postojí na koncích (s)

export const mm = (r) => `${Math.round(r)}\u00a0mm`;
export const posun = (r) => r / 10; // mm → cm scény
export const xDilku = (t) => NULA + posun(t); // kde je na pevné části dílek t
export const vMezich = (co, r) => Math.min(MERENI[co].do, Math.max(MERENI[co].od, r));
export const dojed = (x, cil, dt, v) => (Math.abs(cil - x) <= v * dt ? cil : x + Math.sign(cil - x) * v * dt);
/** Čtení stupnice: nejbližší popsané číslo před ryskou a počet dílků za ním. */
export const cteni = (r) => ({ cislo: Math.floor(r / 10) * 10, dilku: r % 10 });
