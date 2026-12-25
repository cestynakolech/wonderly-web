// Záření a stínění: rozměry a výpočet. Jen čísla, bez three.js: používá je model, náhradní obrázek i zkoušky.
// Zářič je v počátku, osa x vede ke středu dozimetru, y je nahoru. Záření letí ze zářiče po přímkách do všech stran stejně.
export const DRUHY = ['alfa', 'beta', 'gama'], DESKY = ['papir', 'hlinik', 'olovo', 'beton'];
export const DESKA = { x: 1.3, pul: 1.25, tloustka: { papir: 0.03, hlinik: 0.12, olovo: 0.45, beton: 0.8 } }; // x = přední stěna, pul = půlka strany
export const DOZIMETR = { pul: 1, blizko: 2.3, daleko: 4.8 }; // půlka strany měřicí plochy a její krajní vzdálenosti
export const STUL = { y: -1.6, od: -1.4, do: 5.5, bok: 1.75 };
export const DOLET = 2.75; // alfa ve vzduchu (ve skutečnosti asi 5 cm); beta a gama doletí dál, než model ukazuje
export const KONEC = { slabne: 5.5, zmizi: 6.8 }; // dál od zářiče se beta a gama už nekreslí
export const START = 0.3, POCET = 170; // POCET = kolik kousků záření je na cestě naráz

/** Jaká část záření projde deskou: podle výkladu alfu zastaví papír, betu hliník, gama papírem i plechem projde, olovo a beton ji výrazně zeslabí.
 *  0.2 je jen volba pro obrázek, dětem se jako číslo neukazuje. */
const PROJDE = { alfa: { papir: 0, hlinik: 0, olovo: 0, beton: 0 }, beta: { papir: 1, hlinik: 0, olovo: 0, beton: 0 }, gama: { papir: 1, hlinik: 1, olovo: 0.2, beton: 0.2 } };
export const projde = (druh, deska) => (deska ? PROJDE[druh][deska] : 1);

const zlomek = (x) => x - Math.floor(x);
/** Směr a osud n-tého kousku záření: rovnoměrně po celé kouli, stále stejně (bez náhody za běhu). */
export function smer(n) {
	const x = 1 - 2 * zlomek(0.5 + n * 0.8191725134), u = 2 * Math.PI * zlomek(0.5 + n * 0.6710436067), q = Math.sqrt(1 - x * x);
	return { x, y: q * Math.cos(u), z: q * Math.sin(u), los: zlomek(0.5 + n * 0.5497004779) };
}

/** Kam až kousek záření doletí: { konec: vzdálenost od zářiče, kde: 'deska' | 'dozimetr' | 'vzduch' | 'stul' | 'pryc' }. */
export function osud(s, druh, deska, vzdalenost) {
	const moznosti = [];
	if (s.x > 1e-6) {
		const t = DESKA.x / s.x, vDesce = (r) => Math.abs(s.y * r) <= DESKA.pul && Math.abs(s.z * r) <= DESKA.pul;
		const p = projde(druh, deska);
		if (deska && vDesce(t) && s.los >= p) {
			// alfa končí hned na povrchu; beta uvnitř hliníku; gama kdekoli v tloušťce desky, nejčastěji u povrchu
			const ven = Math.min((DESKA.x + DESKA.tloustka[deska]) / s.x, DESKA.pul / Math.max(1e-6, Math.abs(s.y)), DESKA.pul / Math.max(1e-6, Math.abs(s.z)));
			const v = (s.los - p) / (1 - p), hloubka = druh === 'alfa' ? 0 : druh === 'beta' ? 0.2 + 0.6 * v : -Math.log(1 - v * (1 - 0.2)) / -Math.log(0.2);
			moznosti.push({ konec: t + (ven - t) * hloubka, kde: 'deska' });
		}
		const d = vzdalenost / s.x;
		if (Math.abs(s.y * d) <= DOZIMETR.pul && Math.abs(s.z * d) <= DOZIMETR.pul) moznosti.push({ konec: d, kde: 'dozimetr' });
	}
	if (s.y < -1e-6) { const t = STUL.y / s.y, x = s.x * t; if (x > STUL.od && x < STUL.do && Math.abs(s.z * t) < STUL.bok) moznosti.push({ konec: t, kde: 'stul' }); }
	moznosti.push(druh === 'alfa' ? { konec: DOLET, kde: 'vzduch' } : { konec: KONEC.zmizi, kde: 'pryc' });
	return moznosti.reduce((a, b) => (b.konec < a.konec ? b : a));
}

/** Část záření zářiče, která dopadne na měřicí plochu (plošný součet přes 40 × 40 políček). */
export function dopada(druh, deska, vzdalenost) {
	const N = 40, k = (2 * DOZIMETR.pul) / N, p = projde(druh, deska); let soucet = 0;
	for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
		const y = -DOZIMETR.pul + (i + 0.5) * k, z = -DOZIMETR.pul + (j + 0.5) * k, r = Math.hypot(vzdalenost, y, z);
		if (druh === 'alfa' && r > DOLET) continue;
		soucet += ((k * k * vzdalenost) / r ** 3) * p;
	}
	return soucet / (4 * Math.PI);
}
const NEJVIC = dopada('gama', null, DOZIMETR.blizko);
/** Totéž jako podíl z největší možné hodnoty (nejblíž, bez desky) a počet svítících světel z deseti. */
export const podil = (druh, deska, vzdalenost) => Math.min(1, dopada(druh, deska, vzdalenost) / NEJVIC);
export const SVETEL = 10;
export const svetla = (p) => (p <= 0 ? 0 : Math.max(1, Math.round(p * SVETEL)));
export const slovo = (sv) => (sv === 0 ? 'nic' : sv === 1 ? 'nejmin' : sv <= 3 ? 'malo' : sv <= 7 ? 'mene' : 'hodne');
