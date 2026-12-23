/**
 * Karty vzorečků (blok „Vzorečky" na stránce podtématu).
 * Klíč = predmet/rocnik/tema/podtema, stejně jako v kvizy.ts.
 *
 * Pravidla (hlídá testy/vzorce.mjs):
 * - jen vzorec, který stránka sama uvádí ve výkladu nebo v zápisu, se stejnými značkami;
 * - `tvary` (vyjádření další veličiny) jen když je stránka také uvádí;
 * - `znacky` = právě veličiny ze vzorce, s jednotkami, které uvádí stránka.
 *
 * Zápis: dolní index podtržítkem (F_1, E_p, F_vz), dělení „ : " nebo „ / " tak, jak ho píše
 * stránka. Zlomek i zápis v řádku kreslí src/components/skola2/vzorec-karta.ts z téhož řetězce.
 */
export type Znacka = [
	znacka: string,
	vyznam: string,
	/** Jednotky; první se ukáže u modré šipky („v kg"). Bez jednotky se vynechá. */
	jednotky?: string,
];
export type Vzorec = {
	nazev: string;
	vzorec: string;
	/** Další podoby téhož vztahu (bez základní). */
	tvary?: string[];
	znacky: Znacka[];
};

const hustota: Vzorec = {
	nazev: 'Hustota',
	vzorec: 'ρ = m : V',
	tvary: ['m = ρ · V', 'V = m : ρ'],
	znacky: [['ρ', 'hustota', 'kg/m³'], ['m', 'hmotnost', 'kg'], ['V', 'objem', 'm³']],
};
const rychlost: Vzorec = {
	nazev: 'Rychlost',
	vzorec: 'v = s : t',
	tvary: ['s = v · t', 't = s : v'],
	znacky: [['v', 'rychlost', 'm/s, km/h'], ['s', 'dráha', 'm, km'], ['t', 'čas', 's, h']],
};
const gravitacniSila: Vzorec = {
	nazev: 'Gravitační síla',
	vzorec: 'F_g = m · g',
	znacky: [['F_g', 'gravitační síla', 'N'], ['m', 'hmotnost', 'kg'], ['g', 'počítáme s 10 N/kg', 'N/kg']],
};
const paka: Vzorec = {
	nazev: 'Rovnováha na páce',
	vzorec: 'F_1 · a_1 = F_2 · a_2',
	znacky: [['F_1', 'první síla', 'N'], ['a_1', 'rameno první síly', 'm'], ['F_2', 'druhá síla', 'N'], ['a_2', 'rameno druhé síly', 'm']],
};
const tlak: Vzorec = {
	nazev: 'Tlak',
	vzorec: 'p = F : S',
	znacky: [['p', 'tlak', 'Pa'], ['F', 'tlaková síla', 'N'], ['S', 'obsah plochy', 'm²']],
};
const hydrostatickyTlak: Vzorec = {
	nazev: 'Hydrostatický tlak',
	vzorec: 'p_h = h · ρ · g',
	znacky: [['p_h', 'hydrostatický tlak', 'Pa'], ['h', 'hloubka', 'm'], ['ρ', 'hustota kapaliny', 'kg/m³'], ['g', 'počítáme s 10 N/kg', 'N/kg']],
};
const prace: Vzorec = {
	nazev: 'Mechanická práce',
	vzorec: 'W = F · s',
	znacky: [['W', 'práce', 'J'], ['F', 'síla', 'N'], ['s', 'dráha', 'm']],
};
const vykon: Vzorec = {
	nazev: 'Výkon',
	vzorec: 'P = W : t',
	znacky: [['P', 'výkon', 'W'], ['W', 'práce', 'J'], ['t', 'čas', 's']],
};
const ucinnost: Vzorec = {
	nazev: 'Účinnost',
	vzorec: 'η = P : P_0',
	znacky: [['η', 'účinnost (často v procentech)'], ['P', 'výkon', 'W'], ['P_0', 'příkon', 'W']],
};
const polohovaEnergie: Vzorec = {
	nazev: 'Polohová energie',
	vzorec: 'E_p = m · g · h',
	znacky: [['E_p', 'polohová energie', 'J'], ['m', 'hmotnost', 'kg'], ['g', 'počítáme s 10 N/kg', 'N/kg'], ['h', 'výška', 'm']],
};
const teplo: Vzorec = {
	nazev: 'Teplo',
	vzorec: 'Q = m · c · (t_2 − t_1)',
	znacky: [['Q', 'teplo', 'J'], ['m', 'hmotnost', 'kg'], ['c', 'měrná tepelná kapacita', 'J/(kg · °C)'], ['t_2', 'konečná teplota', '°C'], ['t_1', 'počáteční teplota', '°C']],
};
const skupenskeTeploTani: Vzorec = {
	nazev: 'Skupenské teplo tání',
	vzorec: 'L_t = l_t · m',
	znacky: [['L_t', 'skupenské teplo tání', 'J'], ['l_t', 'měrné skupenské teplo tání', 'J/kg'], ['m', 'hmotnost', 'kg']],
};
const ohmuvZakon: Vzorec = {
	nazev: 'Ohmův zákon',
	vzorec: 'I = U : R',
	znacky: [['I', 'proud', 'A'], ['U', 'napětí', 'V'], ['R', 'odpor', 'Ω']],
};
const elektrickyVykon: Vzorec = {
	nazev: 'Elektrický výkon',
	vzorec: 'P = U · I',
	znacky: [['P', 'výkon', 'W'], ['U', 'napětí', 'V'], ['I', 'proud', 'A']],
};
const frekvence: Vzorec = {
	nazev: 'Frekvence',
	vzorec: 'f = 1 : T',
	znacky: [['f', 'frekvence', 'Hz'], ['T', 'perioda', 's']],
};
const transformator: Vzorec = {
	nazev: 'Transformátor',
	vzorec: 'U_2 : U_1 = N_2 : N_1',
	znacky: [['U_2', 'výstupní napětí', 'V'], ['U_1', 'vstupní napětí', 'V'], ['N_2', 'počet závitů výstupní cívky'], ['N_1', 'počet závitů vstupní cívky']],
};
const pocetNeutronu: Vzorec = {
	nazev: 'Počet neutronů',
	vzorec: 'N = A − Z',
	znacky: [['N', 'počet neutronů'], ['A', 'nukleonové číslo'], ['Z', 'protonové číslo']],
};
const objemKrychle: Vzorec = {
	nazev: 'Objem krychle',
	vzorec: 'V = a · a · a',
	znacky: [['V', 'objem', 'm³, cm³'], ['a', 'hrana krychle', 'm']],
};
const objemKvadru: Vzorec = {
	nazev: 'Objem kvádru',
	vzorec: 'V = a · b · c',
	znacky: [['V', 'objem', 'm³, cm³'], ['a', 'první hrana kvádru', 'm'], ['b', 'druhá hrana kvádru', 'm'], ['c', 'třetí hrana kvádru', 'm']],
};
/** Základní vzorec bez dalších podob (pro shrnutí, která je neuvádějí). */
const jenZaklad = ({ tvary: _, ...v }: Vzorec): Vzorec => v;
/** Tentýž vztah s jinými podobami nebo významem značek. */
const uprav = (v: Vzorec, zmena: Partial<Vzorec>): Vzorec => ({ ...v, ...zmena });
/** Jen jednotky, které stránka opravdu uvádí (shrnutí jich píšou méně než výklad). */
const jednotky = (v: Vzorec, uvedene: Record<string, string>): Vzorec => ({
	...v,
	znacky: v.znacky.map(([z, vyznam]) => (uvedene[z] ? [z, vyznam, uvedene[z]] : [z, vyznam])),
});

export const vzorce: Record<string, Vzorec[]> = {
	// ——— 6. ročník ———
	// Hustota tu chybí záměrně: stránka už má vlastní obrázek téže karty (hustota-obr-02.svg).
	'fyzika/6-rocnik/fyzikalni-veliciny/hmotnost': [
		{
			nazev: 'Hmotnost kapaliny',
			vzorec: 'm = m_2 − m_1',
			znacky: [['m', 'hmotnost kapaliny', 'g, kg'], ['m_2', 'hmotnost nádoby s kapalinou', 'g, kg'], ['m_1', 'hmotnost prázdné nádoby', 'g, kg']],
		},
	],
	'fyzika/6-rocnik/fyzikalni-veliciny/objem': [
		{
			nazev: 'Objem tělesa ponořeného do vody',
			vzorec: 'V = V_2 − V_1',
			znacky: [['V', 'objem tělesa', 'ml, cm³'], ['V_2', 'objem vody s tělesem', 'ml, cm³'], ['V_1', 'objem vody bez tělesa', 'ml, cm³']],
		},
		objemKrychle,
		objemKvadru,
	],
	'fyzika/6-rocnik/fyzikalni-veliciny/souhrnne-opakovani-velicin': [hustota, objemKrychle, objemKvadru],
	'fyzika/6-rocnik/cas/cas-a-jeho-mereni': [
		{
			nazev: 'Doba trvání',
			vzorec: 't = t_2 − t_1',
			znacky: [['t', 'doba trvání', 's, min, h'], ['t_2', 'čas konce', 's, min, h'], ['t_1', 'čas začátku', 's, min, h']],
		},
		{
			nazev: 'Obvod dráhy',
			vzorec: 'o = 2 · (a + b)',
			znacky: [['o', 'obvod', 'cm'], ['a', 'šířka dráhy', 'cm'], ['b', 'výška dráhy', 'cm']],
		},
		{
			nazev: 'Obsah',
			vzorec: 'S = a · b',
			znacky: [['S', 'obsah'], ['a', 'šířka dráhy'], ['b', 'výška dráhy']],
		},
	],
	'fyzika/6-rocnik/shrnuti/pololetni-shrnuti': [hustota],
	'fyzika/6-rocnik/shrnuti/rocni-shrnuti': [jenZaklad(hustota)],

	// ——— 7. ročník ———
	'fyzika/7-rocnik/pohyb-a-rychlost/rychlost-draha-cas': [rychlost],
	'fyzika/7-rocnik/pohyb-a-rychlost/priklady-na-vypocet-rychlosti': [rychlost],
	'fyzika/7-rocnik/sily-kolem-nas/gravitacni-sila': [
		uprav(gravitacniSila, {
			tvary: ['m = F_g : g', 'g = F_g : m'],
			znacky: [['F_g', 'gravitační síla', 'N'], ['m', 'hmotnost', 'kg'], ['g', 'tíhové zrychlení, počítáme s 10 N/kg', 'N/kg']],
		}),
	],
	'fyzika/7-rocnik/sily-kolem-nas/treci-sila': [
		{
			nazev: 'Třecí síla',
			vzorec: 'F_t = F_n · f',
			znacky: [['F_t', 'třecí síla', 'N'], ['F_n', 'normálová (tlaková) síla', 'N'], ['f', 'součinitel tření']],
		},
	],
	'fyzika/7-rocnik/sily-kolem-nas/skladani-sil': [
		{
			nazev: 'Síly stejného směru',
			vzorec: 'F = F_1 + F_2',
			znacky: [['F', 'výslednice sil', 'N'], ['F_1', 'první síla', 'N'], ['F_2', 'druhá síla', 'N']],
		},
		{
			nazev: 'Síly opačného směru',
			vzorec: 'F = větší síla − menší síla',
			znacky: [['F', 'výslednice, míří jako větší síla', 'N'], ['větší síla', 'větší z obou sil', 'N'], ['menší síla', 'menší z obou sil', 'N']],
		},
	],
	'fyzika/7-rocnik/jednoduche-stroje/jednoduche-stroje-paky': [
		{
			nazev: 'Moment síly',
			vzorec: 'M = F · a',
			znacky: [['M', 'moment síly', 'N · m'], ['F', 'síla', 'N'], ['a', 'rameno síly', 'm']],
		},
		uprav(paka, { tvary: ['F_1 = (F_2 · a_2) : a_1', 'F_2 = (F_1 · a_1) : a_2', 'a_2 = (F_1 · a_1) : F_2'] }),
	],
	'fyzika/7-rocnik/jednoduche-stroje/kladka': [
		{
			nazev: 'Pevná kladka',
			vzorec: 'F = F_G',
			znacky: [['F', 'síla, kterou táhneme', 'N'], ['F_G', 'tíha závaží', 'N']],
		},
		{
			nazev: 'Volná kladka',
			vzorec: 'F = F_G : 2',
			znacky: [['F', 'síla, kterou táhneme', 'N'], ['F_G', 'tíha závaží', 'N']],
		},
	],
	'fyzika/7-rocnik/jednoduche-stroje/naklonena-rovina': [
		{
			nazev: 'Nakloněná rovina',
			vzorec: 'F = G · h : l',
			tvary: ['l = G · h : F', 'h = F · l : G', 'G = F · l : h'],
			znacky: [['F', 'síla', 'N'], ['G', 'tíha břemene', 'N'], ['h', 'výška', 'm'], ['l', 'délka nakloněné roviny', 'm']],
		},
	],
	'fyzika/7-rocnik/tlak-v-kapalinach/tlak': [
		uprav(tlak, {
			tvary: ['F = p · S', 'S = F : p'],
			znacky: [['p', 'tlak', 'Pa, kPa, hPa'], ['F', 'tlaková síla', 'N'], ['S', 'obsah plochy', 'm²']],
		}),
	],
	'fyzika/7-rocnik/tlak-v-kapalinach/pascaluv-zakon': [
		{
			nazev: 'Tlak v hydraulickém zařízení',
			vzorec: 'p = F_1 : S_1 = F_2 : S_2',
			tvary: ['F_1 = S_1 · p', 'F_2 = S_2 · p', 'F_2 = F_1 · (S_2 : S_1)'],
			znacky: [['p', 'tlak', 'Pa'], ['F_1', 'síla na malý píst', 'N'], ['S_1', 'obsah malého pístu', 'm²'], ['F_2', 'síla na velký píst', 'N'], ['S_2', 'obsah velkého pístu', 'm²']],
		},
	],
	'fyzika/7-rocnik/tlak-v-kapalinach/hydrostaticky-tlak': [
		uprav(hydrostatickyTlak, { tvary: ['h = p_h : (ρ · g)'] }),
		{
			nazev: 'Tlaková síla vody',
			vzorec: 'F_t = p_h · S = S · h · ρ · g',
			znacky: [['F_t', 'tlaková síla', 'N'], ['p_h', 'hydrostatický tlak', 'Pa'], ['S', 'obsah plochy', 'm²'], ['h', 'hloubka', 'm'], ['ρ', 'hustota kapaliny', 'kg/m³'], ['g', 'počítáme s 10 N/kg', 'N/kg']],
		},
	],
	'fyzika/7-rocnik/vztlakova-sila-a-plovani-teles/archimeduv-zakon': [
		{
			nazev: 'Vztlaková síla',
			vzorec: 'F_vz = V_pod · ρ_k · g',
			znacky: [['F_vz', 'vztlaková síla', 'N'], ['V_pod', 'objem ponořené části', 'm³'], ['ρ_k', 'hustota kapaliny', 'kg/m³'], ['g', 'počítáme s 10 N/kg', 'N/kg']],
		},
		{
			nazev: 'Vztlaková síla měřená siloměrem',
			vzorec: 'F_vz = F_g − F',
			znacky: [['F_vz', 'vztlaková síla', 'N'], ['F_g', 'tíhová síla', 'N'], ['F', 'údaj siloměru ve vodě', 'N']],
		},
	],
	'fyzika/7-rocnik/vztlakova-sila-a-plovani-teles/telesa-stejnoroda-a-nestejnoroda': [
		{
			nazev: 'Průměrná hustota',
			vzorec: 'ρ_p = m : V',
			tvary: ['m = ρ_p · V', 'V = m : ρ_p'],
			znacky: [['ρ_p', 'průměrná hustota', 'kg/m³'], ['m', 'hmotnost celého tělesa', 'kg'], ['V', 'objem celého tělesa', 'm³']],
		},
	],
	'fyzika/7-rocnik/atmosfera-a-tlak-vzduchu/atmosfericky-tlak': [
		uprav(hydrostatickyTlak, {
			nazev: 'Tlak z Torricelliho pokusu',
			znacky: [['p_h', 'hydrostatický tlak', 'Pa'], ['h', 'výška sloupce rtuti', 'm'], ['ρ', 'hustota rtuti', 'kg/m³'], ['g', 'počítáme s 10 N/kg', 'N/kg']],
		}),
	],
	'fyzika/7-rocnik/atmosfera-a-tlak-vzduchu/pretlak-podtlak-vakuum': [
		{
			nazev: 'Celkový tlak',
			vzorec: 'p(celkový) = p(atmosférický) + p(přetlak)',
			znacky: [['p(celkový)', 'celkový tlak', 'Pa'], ['p(atmosférický)', 'tlak atmosféry', 'Pa'], ['p(přetlak)', 'přetlak', 'Pa']],
		},
	],
	'fyzika/7-rocnik/svetlo-a-jeho-sireni/svetlo-jeho-zdroje': [
		{
			nazev: 'Čas letu světla',
			vzorec: 't = s : v',
			znacky: [['t', 'čas', 's'], ['s', 'dráha světla', 'km'], ['v', 'rychlost světla', 'km/s']],
		},
	],
	'fyzika/7-rocnik/svetlo-a-jeho-sireni/odraz-svetla': [
		{
			nazev: 'Zákon odrazu',
			vzorec: 'α′ = α',
			znacky: [['α′', 'úhel odrazu', '°'], ['α', 'úhel dopadu', '°']],
		},
	],
	'fyzika/7-rocnik/svetlo-a-jeho-sireni/lom-svetla': [
		{
			nazev: 'Index lomu',
			vzorec: 'n = c / v',
			tvary: ['v = c / n'],
			znacky: [['n', 'index lomu'], ['c', 'rychlost světla ve vakuu', 'km/s'], ['v', 'rychlost světla v daném prostředí', 'km/s']],
		},
	],
	'fyzika/7-rocnik/zrcadla-a-cocky/kulova-zrcadla-dute-zrcadlo': [
		{
			nazev: 'Ohnisková vzdálenost',
			vzorec: 'f = r/2',
			znacky: [['f', 'ohnisková vzdálenost', 'm'], ['r', 'poloměr křivosti', 'm']],
		},
	],
	'fyzika/7-rocnik/shrnuti/pololetni-shrnuti': [jednotky(jenZaklad(rychlost), { v: 'm/s, km/h', s: 'm', t: 's' }), gravitacniSila, tlak, paka],
	'fyzika/7-rocnik/shrnuti/rocni-shrnuti': [
		jednotky(jenZaklad(rychlost), { v: 'm/s, km/h' }),
		jednotky(gravitacniSila, { g: 'N/kg' }),
		jednotky(paka, {}),
		jednotky(tlak, { p: 'Pa' }),
		jednotky(hydrostatickyTlak, { p_h: 'Pa', g: 'N/kg' }),
		{
			nazev: 'Vztlaková síla',
			vzorec: 'F_vz = V · ρ · g',
			znacky: [['F_vz', 'vztlaková síla'], ['V', 'objem ponořené části tělesa'], ['ρ', 'hustota kapaliny'], ['g', 'počítáme s 10 N/kg', 'N/kg']],
		},
		{
			nazev: 'Zákon odrazu',
			vzorec: 'α′ = α',
			znacky: [['α′', 'úhel odrazu'], ['α', 'úhel dopadu']],
		},
		{
			nazev: 'Ohnisko kulového zrcadla',
			vzorec: 'f = r : 2',
			znacky: [['f', 'ohnisková vzdálenost'], ['r', 'poloměr křivosti']],
		},
	],

	// ——— 8. ročník ———
	'fyzika/8-rocnik/mechanicka-prace-a-vykon/mechanicka-prace': [
		uprav(prace, {
			tvary: ['s = W : F', 'F = W : s'],
			znacky: [['W', 'práce', 'J, kJ, MJ'], ['F', 'síla', 'N'], ['s', 'dráha', 'm']],
		}),
		{
			nazev: 'Práce při zvedání',
			vzorec: 'W = m · g · s',
			znacky: [['W', 'práce', 'J'], ['m', 'hmotnost', 'kg'], ['g', 'počítáme s 10 N/kg', 'N/kg'], ['s', 'dráha', 'm']],
		},
	],
	'fyzika/8-rocnik/mechanicka-prace-a-vykon/vykon': [
		uprav(vykon, {
			tvary: ['W = P · t', 't = W : P'],
			znacky: [['P', 'výkon', 'W, kW'], ['W', 'práce', 'J'], ['t', 'čas', 's']],
		}),
		{
			nazev: 'Výkon ze síly a rychlosti',
			vzorec: 'P = F · v',
			tvary: ['v = P : F', 'F = P : v'],
			znacky: [['P', 'výkon', 'W, kW'], ['F', 'síla', 'N'], ['v', 'rychlost', 'm/s']],
		},
	],
	'fyzika/8-rocnik/mechanicka-prace-a-vykon/ucinnost': [uprav(ucinnost, { tvary: ['P_0 = P : η'] })],
	'fyzika/8-rocnik/energie/pohybova-a-polohova-energie': [
		uprav(polohovaEnergie, { tvary: ['m = E_p : (g · h)', 'h = E_p : (m · g)'] }),
	],
	'fyzika/8-rocnik/energie/zakon-zachovani-mechanicke-energie': [
		{
			nazev: 'Mechanická energie',
			vzorec: 'E = E_p + E_k',
			znacky: [['E', 'mechanická energie', 'J'], ['E_p', 'polohová energie', 'J'], ['E_k', 'pohybová energie', 'J']],
		},
	],
	'fyzika/8-rocnik/energie/energeticka-hodnota-potravin': [
		{
			nazev: 'Energie porce',
			vzorec: 'E = (m : 100) · E_100',
			znacky: [['E', 'energie porce', 'kJ, J'], ['m', 'hmotnost porce', 'g'], ['E_100', 'energetická hodnota na 100 g', 'kJ, J']],
		},
	],
	'fyzika/8-rocnik/energie/tepelna-vymena-a-teplo': [teplo],
	'fyzika/8-rocnik/energie/hospodareni-s-teplem': [
		uprav(ucinnost, { znacky: [['η', 'účinnost (v procentech)'], ['P', 'výkon', 'W'], ['P_0', 'příkon', 'W']] }),
	],
	'fyzika/8-rocnik/teplo-a-zmeny-skupenstvi/tani': [skupenskeTeploTani],
	'fyzika/8-rocnik/teplo-a-zmeny-skupenstvi/var': [
		{
			nazev: 'Skupenské teplo varu',
			vzorec: 'L_v = l_v · m',
			znacky: [['L_v', 'skupenské teplo varu', 'J'], ['l_v', 'měrné skupenské teplo varu', 'J/kg'], ['m', 'hmotnost', 'kg']],
		},
	],
	'fyzika/8-rocnik/elektrina/chemicke-zdroje-napeti': [
		{
			nazev: 'Napětí baterie',
			vzorec: 'U = n · U_1',
			znacky: [['U', 'napětí baterie', 'V'], ['n', 'počet článků'], ['U_1', 'napětí jednoho článku', 'V']],
		},
	],
	'fyzika/8-rocnik/elektrina/elektricky-proud-mereni': [
		{
			nazev: 'Elektrický proud',
			vzorec: 'I = Q : t',
			znacky: [['I', 'proud', 'A'], ['Q', 'prošlý náboj', 'C'], ['t', 'doba průchodu', 's']],
		},
	],
	'fyzika/8-rocnik/elektrina/zavislost-odporu-na-vodici': [
		{
			nazev: 'Odpor vodiče',
			vzorec: 'R = ρ · l : S',
			tvary: ['l = R · S : ρ', 'S = ρ · l : R', 'ρ = R · S : l'],
			znacky: [['R', 'odpor', 'Ω'], ['ρ', 'měrný odpor', 'Ω·m'], ['l', 'délka vodiče', 'm'], ['S', 'průřez vodiče', 'm²']],
		},
		{
			nazev: 'Průřez kulatého drátu',
			vzorec: 'S = π · r²',
			znacky: [['S', 'průřez vodiče', 'm²'], ['π', 'číslo pí'], ['r', 'poloměr drátu', 'm']],
		},
	],
	'fyzika/8-rocnik/elektrina/ohmuv-zakon': [uprav(ohmuvZakon, { tvary: ['U = R · I', 'R = U : I'] })],
	'fyzika/8-rocnik/elektrina/zapojeni-spotrebicu-za-sebou': [
		{
			nazev: 'Odpor při zapojení za sebou',
			vzorec: 'R = R_1 + R_2',
			znacky: [['R', 'celkový odpor', 'Ω'], ['R_1', 'odpor prvního rezistoru', 'Ω'], ['R_2', 'odpor druhého rezistoru', 'Ω']],
		},
		{
			nazev: 'Napětí při zapojení za sebou',
			vzorec: 'U = U_1 + U_2',
			znacky: [['U', 'celkové napětí', 'V'], ['U_1', 'napětí na prvním rezistoru', 'V'], ['U_2', 'napětí na druhém rezistoru', 'V']],
		},
		{
			nazev: 'Proud při zapojení za sebou',
			vzorec: 'I = I_1 = I_2',
			znacky: [['I', 'proud v obvodu', 'A'], ['I_1', 'proud prvním rezistorem', 'A'], ['I_2', 'proud druhým rezistorem', 'A']],
		},
	],
	'fyzika/8-rocnik/elektrina/zapojeni-spotrebicu-vedle-sebe': [
		{
			nazev: 'Odpor při zapojení vedle sebe',
			vzorec: '1 : R = 1 : R_1 + 1 : R_2',
			znacky: [['R', 'celkový odpor', 'Ω'], ['R_1', 'odpor prvního rezistoru', 'Ω'], ['R_2', 'odpor druhého rezistoru', 'Ω']],
		},
		{
			nazev: 'Napětí při zapojení vedle sebe',
			vzorec: 'U = U_1 = U_2',
			znacky: [['U', 'napětí zdroje', 'V'], ['U_1', 'napětí na první větvi', 'V'], ['U_2', 'napětí na druhé větvi', 'V']],
		},
		{
			nazev: 'Proud při zapojení vedle sebe',
			vzorec: 'I = I_1 + I_2',
			znacky: [['I', 'celkový proud', 'A'], ['I_1', 'proud první větví', 'A'], ['I_2', 'proud druhou větví', 'A']],
		},
	],
	'fyzika/8-rocnik/elektrina/elektricka-prace-a-vykon': [
		elektrickyVykon,
		{
			nazev: 'Příkon',
			vzorec: 'P_0 = U · I',
			znacky: [['P_0', 'příkon', 'W'], ['U', 'napětí', 'V'], ['I', 'proud', 'A']],
		},
		{
			nazev: 'Spotřebovaná elektrická energie',
			vzorec: 'W = P_0 · t',
			znacky: [['W', 'spotřebovaná elektrická energie', 'J, Wh, kWh'], ['P_0', 'příkon', 'W'], ['t', 'čas', 's']],
		},
		{
			nazev: 'Elektrická práce',
			vzorec: 'W = P · t = U · I · t',
			znacky: [['W', 'elektrická práce', 'J, Wh, kWh'], ['P', 'výkon', 'W'], ['t', 'čas', 's'], ['U', 'napětí', 'V'], ['I', 'proud', 'A']],
		},
	],
	'fyzika/8-rocnik/zvuk/kmitani-a-vlneni': [
		uprav(frekvence, { tvary: ['T = 1 : f'] }),
		{
			nazev: 'Vlnová délka',
			vzorec: 'λ = v · T = v : f',
			tvary: ['v = λ : T', 'T = λ : v', 'v = λ · f', 'f = v : λ'],
			znacky: [['λ', 'vlnová délka', 'm'], ['v', 'rychlost šíření', 'm/s'], ['T', 'perioda', 's'], ['f', 'frekvence', 'Hz']],
		},
	],
	'fyzika/8-rocnik/shrnuti/pololetni-shrnuti': [prace, vykon, polohovaEnergie, teplo, jednotky(skupenskeTeploTani, { L_t: 'J', m: 'kg' })],
	'fyzika/8-rocnik/shrnuti/rocni-shrnuti': [
		jednotky(prace, { W: 'J' }),
		jednotky(vykon, { P: 'W', W: 'J' }),
		jednotky(teplo, { Q: 'J' }),
		jednotky(ohmuvZakon, {}),
		jednotky(elektrickyVykon, { P: 'W' }),
		{
			nazev: 'Elektrická práce',
			vzorec: 'W = U · I · t',
			znacky: [['W', 'elektrická práce'], ['U', 'napětí'], ['I', 'proud'], ['t', 'čas']],
		},
	],

	// ——— 9. ročník ———
	'fyzika/9-rocnik/indukce-a-stridavy-proud/vlastnosti-stridaveho-proudu': [
		uprav(frekvence, { tvary: ['T = 1 : f'] }),
		uprav(elektrickyVykon, {
			nazev: 'Výkon střídavého proudu',
			tvary: ['U = P : I', 'I = P : U'],
			znacky: [['P', 'výkon', 'W, kW'], ['U', 'efektivní hodnota napětí', 'V'], ['I', 'efektivní hodnota proudu', 'A']],
		}),
	],
	'fyzika/9-rocnik/indukce-a-stridavy-proud/transformator': [
		uprav(transformator, {
			nazev: 'Napětí a závity',
			tvary: ['U_2 = U_1 · N_2 : N_1', 'U_1 = U_2 · N_1 : N_2'],
			znacky: [['U_2', 'napětí na sekundární cívce', 'V'], ['U_1', 'napětí na primární cívce', 'V'], ['N_2', 'počet závitů sekundární cívky'], ['N_1', 'počet závitů primární cívky']],
		}),
		{
			nazev: 'Transformační poměr',
			vzorec: 'k = U_2 : U_1 = N_2 : N_1',
			tvary: ['U_2 = k · U_1', 'N_2 = k · N_1'],
			znacky: [['k', 'transformační poměr'], ['U_2', 'napětí na sekundární cívce', 'V'], ['U_1', 'napětí na primární cívce', 'V'], ['N_2', 'počet závitů sekundární cívky'], ['N_1', 'počet závitů primární cívky']],
		},
		{
			nazev: 'Proud a napětí',
			vzorec: 'I_1 : I_2 = U_2 : U_1 = N_2 : N_1',
			znacky: [['I_1', 'proud v primární cívce', 'A'], ['I_2', 'proud v sekundární cívce', 'A'], ['U_2', 'napětí na sekundární cívce', 'V'], ['U_1', 'napětí na primární cívce', 'V'], ['N_2', 'počet závitů sekundární cívky'], ['N_1', 'počet závitů primární cívky']],
		},
	],
	'fyzika/9-rocnik/elektricka-energie-a-bezpecnost/ucinky-proudu-bezpecnost': [ohmuvZakon],
	'fyzika/9-rocnik/jaderna-fyzika/jadro-atomu': [
		uprav(pocetNeutronu, { tvary: ['A = N + Z', 'Z = A − N'] }),
		{
			nazev: 'Vazebná energie',
			vzorec: 'E = m · c²',
			tvary: ['m = E : c²'],
			znacky: [['E', 'vazebná energie', 'J'], ['m', 'hmotnostní úbytek', 'kg'], ['c', 'rychlost světla', 'm/s']],
		},
	],
	'fyzika/9-rocnik/shrnuti/pololetni-shrnuti': [
		uprav(transformator, {
			znacky: [['U_2', 'výstupní napětí', 'V'], ['U_1', 'vstupní napětí', 'V'], ['N_2', 'počet závitů výstupní cívky'], ['N_1', 'počet závitů vstupní cívky']],
		}),
		frekvence,
		elektrickyVykon,
	],
	'fyzika/9-rocnik/shrnuti/rocni-shrnuti': [
		uprav(transformator, {
			tvary: ['U_2 = U_1 · N_2 : N_1', 'U_1 = U_2 · N_1 : N_2', 'N_2 = N_1 · U_2 : U_1', 'N_1 = N_2 · U_1 : U_2'],
		}),
		pocetNeutronu,
		{
			nazev: 'Vazebná energie',
			vzorec: 'E = m · c²',
			znacky: [['E', 'vazebná energie'], ['m', 'hmotnostní úbytek'], ['c', 'rychlost světla']],
		},
		jednotky(frekvence, { f: 'Hz' }),
		jednotky(elektrickyVykon, { U: 'V' }),
	],
};
