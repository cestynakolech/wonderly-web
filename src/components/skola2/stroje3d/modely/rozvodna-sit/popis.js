// Rozvodná síť: všechny texty, díly a kroky. Bez three.js, aby šly použít i při sestavení stránky.
import { nahrada } from './nahrada.js';
import { VYKON, NAPETI as U, proud, ztraty, cislo } from './fyzika.js';

const C = ['cesta'], S = ['srovnani'], V = (n) => `${cislo(n)}\u00a0V`;
const dil = (id, nazev, pohyb, barva, varianty, veta) => ({ id, nazev, pohyb, barva, varianty, veta, rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (varianta, nazev, dily, veta) => ({ varianta, nazev, dily, rez: false, veta });

export const popis = {
	id: 'rozvodna-sit',
	nadpis: 'Cesta elektřiny do zásuvky ve 3D',
	uvod: 'Projdi s energií celou cestu z elektrárny až domů a sleduj, jak se mění napětí. Potom porovnej dvě vedení.',
	zjednoduseni: 'Pozor: na stožáry nikdy nelez, do rozvodny ani k transformátoru nechoď a ke spadlému drátu se nepřibližuj. Drát bývá pod napětím, i když to na pohled nepoznáš. Nebezpečná je i zásuvka, nic do ní nestrkej. '
		+ 'Model je zjednodušený: vzdálenosti ani velikosti nejsou v měřítku, ve skutečnosti měří dálkové vedení mnoho kilometrů a zásuvka je tu hodně zvětšená. Oranžové šipky ukazují, kam putuje energie. Proud v drátech je střídavý a mnohokrát za sekundu mění směr, u srovnání dvou vedení je to vidět zpomaleně. Větší fialová šipka znamená větší proud, přesný poměr ale neukazuje. Výška červených sloupků je v přesném poměru. Proud počítáme zjednodušeně jako výkon děleno napětím.',
	popisObrazu: 'Trojrozměrný model krajiny s elektrárnou, transformátorem, stožáry, rozvodnou a domy. Dá se přepnout na srovnání dvou vedení.',
	nazevVariant: 'Co chceš vidět',
	varianty: [{ id: 'cesta', nazev: 'Celá cesta' }, { id: 'srovnani', nazev: 'Dvě vedení' }],
	vychoziVarianta: 'cesta',
	bez: ['rez', 'rozlozeni'],
	nazevDilu: 'Co v modelu vidíš',
	vyzva: ['Klepni na část sítě', 'Klepni přímo do modelu, nebo na název v seznamu. Dozvíš se, jaké je tam napětí.'],
	dily: [
		dil('elektrarna', 'Elektrárna', 'vyrábí', '#e8a87c', C, `Alternátor má tři cívky a v každé vzniká jedna fáze. Napětí je tady ${V(U.elektrarna)}.`),
		dil('trafo', 'Transformátor u elektrárny', 'zvyšuje napětí', '#f08c00', C, `Zvýší napětí z ${V(U.elektrarna)} na ${V(U.dalkove)}. Každá fáze se transformuje zvlášť.`),
		dil('dalkove', 'Dálkové vedení', V(U.dalkove), '#868e96', C, 'Tři vodiče, pro každou fázi jeden. Jsou neizolované, proto visí na izolátorech vysoko nad zemí a daleko od sebe.'),
		dil('rozvodna', 'Rozvodna', 'snižuje napětí', '#4dabf7', C, `Sníží napětí z ${V(U.dalkove)} na ${V(U.stredni)}. Kolem je plot.`),
		dil('stredni', `Vedení ${V(U.stredni)}`, 'za rozvodnou', '#adb5bd', C, 'Také má tři vodiče na izolátorech. Napětí je nižší, stožáry jsou v modelu menší.'),
		dil('stanice', 'Transformátorová stanice', 'snižuje napětí', '#3bc9db', C, `Sníží napětí z ${V(U.stredni)} na ${V(U.mistni)} a rozdělí energii do více větví. Jedna větev vede nad zemí, druhá v kabelu pod zemí.`),
		dil('mistni', 'Místní vedení', V(U.mistni), '#b08968', C, 'Vede energii k obcím a firmám. Patří do distribuční soustavy.'),
		dil('trafosloup', 'Transformátor na sloupu', 'snižuje napětí', '#69db7c', C, `Poslední transformátor na cestě. Sníží napětí z ${V(U.mistni)} na ${V(U.dum)}.`),
		dil('dum', 'Dům', V(U.dum), '#ffd8a8', C, 'Vede do něj kabel. Vodiče v něm jsou izolované, a proto mohou být těsně vedle sebe.'),
		dil('zasuvka', 'Zásuvka', V(U.dum), '#f8f9fa', C, 'Fázový vodič přivádí proud, nulovací ho vrací zpět k transformátoru. Ochranný kolík uzemňuje konstrukci spotřebiče.'),
		dil('vedeniV', `Vedení ${V(U.dalkove)}`, `proud ${proud(U.dalkove)}\u00a0A`, '#868e96', S, `Přenáší výkon ${cislo(VYKON / 1000)}\u00a0kW. Napětí je vysoké, a proto stačí malý proud ${proud(U.dalkove)}\u00a0A.`),
		dil('vedeniN', `Vedení ${V(U.mistni)}`, `proud ${proud(U.mistni)}\u00a0A`, '#b08968', S, `Přenáší stejný výkon ${cislo(VYKON / 1000)}\u00a0kW. Napětí je nižší, a proto musí téct větší proud ${proud(U.mistni)}\u00a0A.`),
		dil('ztraty', 'Ztráty ve vedení', 'teplo', '#e03131', S, `Při ${V(U.dalkove)} jsou ztráty ${cislo(ztraty(U.dalkove))}\u00a0W, při ${V(U.mistni)} jsou ${cislo(ztraty(U.mistni))}\u00a0W. Tahle energie se změní v teplo drátů.`),
	],
	kroky: [
		krok('cesta', 'Elektrárna', ['elektrarna'], `Alternátor vyrábí střídavý proud. Má tři cívky, a tak vznikají tři fáze. Napětí je ${V(U.elektrarna)}.`),
		krok('cesta', 'Napětí nahoru', ['trafo'], `Transformátor napětí 40krát zvětší, na ${V(U.dalkove)}. Proud se tím 40krát zmenší a ztráty ve vedení budou malé.`),
		krok('cesta', 'Dálkové vedení', ['dalkove'], 'Energie putuje na velkou vzdálenost. Každá fáze má svůj vodič, proto jsou na stožárech tři.'),
		krok('cesta', 'Napětí dolů', ['rozvodna', 'stredni', 'stanice'], `Napětí klesá postupně: z ${V(U.dalkove)} na ${V(U.stredni)} a potom na ${V(U.mistni)}. Energie se tu rozděluje do více větví.`),
		krok('cesta', 'Transformátor na sloupu', ['mistni', 'trafosloup'], `Místní vedení přivede ${V(U.mistni)} až k obci. Transformátor na sloupu napětí sníží na ${V(U.dum)}.`),
		krok('cesta', 'Zásuvka', ['zasuvka', 'dum'], `V zásuvce je ${V(U.dum)}. Domácím spotřebičům stačí jedna fáze. Pro člověka je i tohle napětí nebezpečné.`),
		krok('srovnani', 'Proč tak vysoké napětí', ['vedeniV', 'vedeniN', 'ztraty'], `Obě vedení mají odpor 5\u00a0Ω a přenášejí ${cislo(VYKON / 1000)}\u00a0kW. Při vyšším napětí teče menší proud, a proto se cestou ztratí mnohem méně energie.`),
	],
	pohled: { slozeny: [6, 33], rozlozeny: [6, 33] },
	nahrada,
};
