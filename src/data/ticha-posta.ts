/**
 * Pojmy pro Fyzikální tichou poštu (/hry/ticha-posta).
 *
 * Jedna sada = jeden celek. Pojem i vysvětlení vycházejí JEN z výkladu a zápisu
 * stránky uvedené v poli `stranka` (klíč predmet/rocnik/tema/podtema jako
 * v kvizy.ts). Pojem musí jít nakreslit bez písmen a číslic.
 * Sada potřebuje aspoň 30 pojmů, aby stačila pro 30 hráčů.
 * Další celek = další položka v poli SADY, nic jiného se nemění.
 */
export interface Pojem {
	pojem: string;
	/** jedna věta, ukáže se na tabuli na konci řetězu */
	vysvetleni: string;
	stranka: string;
}

export interface SadaPojmu {
	/** klíč celku: predmet/rocnik/tema */
	celek: string;
	nazev: string;
	pojmy: Pojem[];
}

const STROJE = 'fyzika/7-rocnik/jednoduche-stroje';
const DEFORMACE = `${STROJE}/pusobeni-teles-a-deformace`;
const PAKY = `${STROJE}/jednoduche-stroje-paky`;
const KLADKA = `${STROJE}/kladka`;
const ROVINA = `${STROJE}/naklonena-rovina`;
const KLIN = `${STROJE}/klin`;

export const SADY: SadaPojmu[] = [
	{
		celek: STROJE,
		nazev: '7. ročník: Jednoduché stroje',
		pojmy: [
			{ stranka: DEFORMACE, pojem: 'kniha na stole', vysvetleni: 'Kniha zůstává v klidu, protože síly, které na ni působí, se navzájem ruší.' },
			{ stranka: DEFORMACE, pojem: 'roztlačování auta', vysvetleni: 'Člověk působí na auto silou a mění jeho pohyb, auto se rozjíždí.' },
			{ stranka: DEFORMACE, pojem: 'tenisový míček na raketě', vysvetleni: 'Míček se o raketu stlačí a sám se vrátí do původního tvaru, je to pružná deformace.' },
			{ stranka: DEFORMACE, pojem: 'pružina', vysvetleni: 'Pružina se po puštění vrátí do původní délky, je to pružná deformace.' },
			{ stranka: DEFORMACE, pojem: 'skok na trampolíně', vysvetleni: 'Ty tlačíš na trampolínu a trampolína tlačí na tebe, plocha se prohne a zase narovná.' },
			{ stranka: DEFORMACE, pojem: 'auto po nárazu do zdi', vysvetleni: 'Auto zůstane pomačkané i po skončení síly, je to trvalá deformace.' },
			{ stranka: DEFORMACE, pojem: 'zmáčknutá modelína', vysvetleni: 'Modelína zůstane placatá i bez síly, je to trvalá deformace.' },
			{ stranka: DEFORMACE, pojem: 'dva magnety', vysvetleni: 'Magnety na sebe působí i na dálku, protože je kolem nich magnetické pole.' },
			{ stranka: DEFORMACE, pojem: 'Země a Měsíc', vysvetleni: 'Země a Měsíc na sebe působí na dálku gravitačním polem.' },
			{ stranka: PAKY, pojem: 'překlápěcí houpačka', vysvetleni: 'Překlápěcí houpačka je dvojzvratná páka, síly působí na opačných stranách od osy otáčení.' },
			{ stranka: PAKY, pojem: 'stavební kolečko', vysvetleni: 'Ruka působí dál od osy než náklad, a proto stačí menší síla.' },
			{ stranka: PAKY, pojem: 'rovnoramenné váhy', vysvetleni: 'Je to páka, která má obě ramena stejně dlouhá.' },
			{ stranka: PAKY, pojem: 'nůžky', vysvetleni: 'Nůžky využívají páku, poznáš u nich osu otáčení i obě ramena sil.' },
			{ stranka: PAKY, pojem: 'louskáček na ořechy', vysvetleni: 'Je to páka: rukou působíme menší silou daleko od osy a páka tlačí velkou silou na ořech blízko osy.' },
			{ stranka: PAKY, pojem: 'veslování', vysvetleni: 'Při veslování používáme páku, která přenáší sílu a ulehčuje námahu.' },
			{ stranka: PAKY, pojem: 'otvírák na lahve', vysvetleni: 'Je to jednozvratná páka, obě síly působí na stejné straně od osy otáčení.' },
			{ stranka: PAKY, pojem: 'dveře s klikou', vysvetleni: 'Když tlačíš do dveří u kliky, vyvoláš větší otáčivý účinek, než když tlačíš blízko pantů.' },
			{ stranka: PAKY, pojem: 'kormidlo', vysvetleni: 'Stejná síla otáčí kormidlem nejvíc na okraji a méně blíž ke středu.' },
			{ stranka: PAKY, pojem: 'maticový klíč', vysvetleni: 'Je to páka: čím delší je rameno síly, tím menší síla stačí ke stejnému účinku.' },
			{ stranka: PAKY, pojem: 'rybářský prut', vysvetleni: 'Rybářský prut využívá páku, poznáš u něj osu otáčení i obě ramena sil.' },
			{ stranka: PAKY, pojem: 'zvedání balvanu tyčí', vysvetleni: 'Tyč slouží jako páka a ulehčuje námahu při zvedání těžkého kamene.' },
			{ stranka: PAKY, pojem: 'pumpa u studny', vysvetleni: 'Pumpa u studny využívá páku, poznáš u ní osu otáčení i obě ramena sil.' },
			{ stranka: PAKY, pojem: 'sval na paži', vysvetleni: 'Sval má velmi krátké rameno síly, proto musí táhnout mnohem větší silou, než jakou zvedáme v ruce.' },
			{ stranka: KLADKA, pojem: 'pevná kladka', vysvetleni: 'Pevná kladka je upevněná nahoře, sama se neposouvá a sílu nešetří.' },
			{ stranka: KLADKA, pojem: 'volná kladka', vysvetleni: 'Břemeno drží dvě části lana, proto stačí poloviční síla, ale lano táhneme po dvojnásobné dráze.' },
			{ stranka: ROVINA, pojem: 'nájezdová rampa', vysvetleni: 'Rampa je nakloněná rovina: stačí menší síla, ale musíme urazit delší dráhu.' },
			{ stranka: ROVINA, pojem: 'dětská skluzavka', vysvetleni: 'Skluzavka je nakloněná rovina, tedy šikmá plocha.' },
			{ stranka: ROVINA, pojem: 'klikatá silnice v horách', vysvetleni: 'Klikaté zatáčky prodlužují dráhu, aby auto nemuselo do prudkého kopce.' },
			{ stranka: ROVINA, pojem: 'šroub', vysvetleni: 'Závit šroubu je vlastně nakloněná rovina navinutá kolem válce.' },
			{ stranka: KLIN, pojem: 'sekera ve špalku', vysvetleni: 'Klín sekery mění úder shora na dvě síly do stran, které dřevo rozevírají a štípou.' },
			{ stranka: KLIN, pojem: 'nůž', vysvetleni: 'Nůž je tenký klín, který krájí a řeže.' },
			{ stranka: KLIN, pojem: 'hřebík', vysvetleni: 'Hrot hřebíku je klín, který se zaráží mezi vlákna dřeva.' },
			{ stranka: KLIN, pojem: 'přední zuby', vysvetleni: 'Přední zuby mají tvar klínu a slouží k ukusování.' },
		],
	},
];
