// Meteorologická stanice: rozměry a výpočty. Jen čísla, bez three.js: používá je model, náhradní obrázek i zkoušky.
// Osa y míří vzhůru, osa x doprava, kladné z k divákovi. Divák se dívá na jih: slunce jde zleva doprava.
export const DEN = { od: 8, do: 16, zaSekundu: 0.5 }; // sledované hodiny; kolik hodin uběhne za sekundu
export const HODIN = DEN.do - DEN.od, MM_ZA_HODINU = 2, DILKU = 160; // stopa na papírku má 160 dílků, tedy 20 na hodinu

// ── budka: spodek teploměru je 2 m nad zemí (1 dílek scény = 1 m) ──
export const BUDKA = { x: -1.9, z: 0.2, sirka: 1.2, hloubka: 0.8, dole: 1.5, nahore: 2.55, teplomer: 2 };
export const DVERE = { doba: 0.7, uhel: [2.25, 2.1] };

// ── vítr ──
export const STOZAR = { x: -0.45, z: 0.35, vyska: 3.05, rameno: 0.5 };
export const KRIZ = { x: -0.95, y: 3.32, z: 0.35, r: 0.37, miska: 0.095 };
export const KOROUHEV = { x: 0.05, y: 3.3, z: 0.35 };
export const NEJSILNEJSI = 5, OTACEK = 4; // síla větru 0 až 5; každý stupeň přidá 4 otáčky za 10 sekund
export const otacekZa10s = (vitr) => OTACEK * vitr;
export const uhlovaRychlost = (vitr) => (otacekZa10s(vitr) * 2 * Math.PI) / 10;
/** Kam vítr fouká, když má směr a. Korouhev má hrot proti němu, je tedy otočená o a + π. */
export const kam = (a) => [Math.cos(a), 0, -Math.sin(a)];
export const nejblizsi = (d) => Math.atan2(Math.sin(d), Math.cos(d)); // rozdíl úhlů nejkratší cestou

// ── srážkoměr: nálevka je širší než odměrná nádoba, proto je dílek stupnice delší než milimetr ──
export const SRAZKOMER = { x: 1.72, z: 0.3, nalevka: 0.42, hrdlo: 1.22, vrch: 1.55, plast: 0.31, odmerka: 0.12, dno: 0.22, strop: 1.12, dilku: 20 };
const ZVETSENI = SRAZKOMER.nalevka / 0.126; // skutečná nálevka má poloměr asi 13 cm
export const VYSKA_MM = 0.001 * ZVETSENI * (SRAZKOMER.nalevka / SRAZKOMER.odmerka) ** 2;
export const hladina = (mm) => SRAZKOMER.dno + mm * VYSKA_MM;

// ── heliograf: skleněná koule soustředí paprsky do vzdálenosti 1,5 poloměru za svůj střed (sklo n = 1,5: r · n / (2n − 2)) ──
export const KOULE = { x: 0.35, y: 1.3, z: -0.2, r: 0.28 };
export const OHNISKO = (KOULE.r * 1.5) / (2 * 0.5), SIRKA_PAPIRU = 0.075, SLUNCE = 3.4;
const SKLON = (50 * Math.PI) / 180; // zeměpisná šířka; dráha slunce v den rovnodennosti: v 6 h na východě, v 18 h na západě
export const uhelSlunce = (hodina) => ((hodina - 6) * Math.PI) / 12;
export const keSlunci = (hodina) => { const u = uhelSlunce(hodina); return [-Math.cos(u), Math.sin(u) * Math.cos(SKLON), -Math.sin(u) * Math.sin(SKLON)]; };
export const OSA = [0, Math.sin(SKLON), Math.cos(SKLON)]; // kolmice k dráze slunce, podél ní je papírek široký
/** Místo na papírku, kam v danou hodinu dopadne soustředěné světlo; o = posun do šířky, r = vzdálenost od středu koule. */
export const naPapiru = (hodina, o = 0, r = OHNISKO) => { const d = keSlunci(hodina); return [KOULE.x, KOULE.y, KOULE.z].map((s, i) => s - d[i] * r + OSA[i] * o); };

// ── stav stanice a jeho vývoj v čase ──
export const novyDen = (R) => { R.cas = DEN.od; R.mm = 0; R.stopa.fill(0); return R; };
export const pocatek = () => novyDen({ pocasi: 'slunce', vitr: 2, smer: 0.35, stopa: new Uint8Array(DILKU), kriz: 0.3, omega: 0, korouhev: 0.35, otaceni: 0, dvere: false, otevreni: 0 });
export const vecer = (R) => R.cas >= DEN.do;
/** Čas stanice: za slunce přibývá stopa na papírku, za deště voda v odměrné nádobě. */
export function hodiny(R, h) {
	const do_ = Math.min(DEN.do, R.cas + h), d = do_ - R.cas;
	if (d <= 0) return;
	if (R.pocasi === 'dest') R.mm += d * MM_ZA_HODINU;
	else for (let i = Math.round(((R.cas - DEN.od) / HODIN) * DILKU); i < Math.round(((do_ - DEN.od) / HODIN) * DILKU); i++) R.stopa[i] = 1;
	R.cas = do_;
}
/** Vítr: kříž se rozběhne na otáčky podle síly větru, korouhev se vítr natočí po větru a zatlumí. */
export function vitr(R, dt) {
	R.omega += (uhlovaRychlost(R.vitr) - R.omega) * (1 - Math.exp(-dt / 0.3)); R.kriz += R.omega * dt;
	for (let zbyva = dt; zbyva > 1e-9; zbyva -= 0.01) { const k = Math.min(0.01, zbyva); R.otaceni += k * (14 * R.vitr * nejblizsi(R.smer - R.korouhev) - 5 * R.otaceni); R.korouhev += R.otaceni * k; }
}
export const milimetry = (R) => Math.floor(R.mm + 1e-6);
export const sviceno = (R) => Math.floor(R.stopa.reduce((a, b) => a + b, 0) / (DILKU / HODIN) + 1e-6);
export const tvar = (n, jedna, dve, pet) => `${n} ${n === 1 ? jedna : n > 1 && n < 5 ? dve : pet}`;
export const otacky = (n) => tvar(n, 'otáčka', 'otáčky', 'otáček') + ' za 10 s', hodin = (n) => tvar(n, 'hodina', 'hodiny', 'hodin');

/** Kam až kapka spadne: na střechu budky, do nálevky, na kouli, jinak na zem. */
export function konecKapky(x, z) {
	if (Math.abs(x - BUDKA.x) < 0.75 && Math.abs(z - BUDKA.z) < 0.56) return 2.72;
	if (Math.hypot(x - SRAZKOMER.x, z - SRAZKOMER.z) < SRAZKOMER.nalevka) return SRAZKOMER.hrdlo + ((SRAZKOMER.vrch - SRAZKOMER.hrdlo) * Math.hypot(x - SRAZKOMER.x, z - SRAZKOMER.z)) / SRAZKOMER.nalevka;
	if (Math.hypot(x - KOULE.x, z - KOULE.z) < OHNISKO + 0.05) return KOULE.y + 0.2;
	return 0;
}

// ── záběr: vybraný díl přitáhne kameru ke svému přístroji ──
export const ZABERY = {
	cela: [[-2.95, 0, -0.8], [2.55, 4.2, 0.8]],
	budka: [[-2.65, 0, -0.3], [-0.8, 2.95, 0.9]],
	uvnitr: [[-2.6, 1.42, 0], [-1.2, 2.72, 0.8]],
	vitr: [[-1.55, 2.6, -0.1], [0.6, 3.75, 0.8]],
	dest: [[0.95, 0, -0.1], [2.5, 2.05, 0.75]],
	slunce: [[-0.4, 0.5, -0.7], [1.1, 1.95, 0.35]],
};
export const MISTO = { budka: 'budka', teplomer: 'uvnitr', vlhkomer: 'uvnitr', stozar: 'cela', kriz: 'vitr', korouhev: 'vitr', srazkomer: 'dest', odmerka: 'dest', heliograf: 'slunce', papir: 'slunce' };
