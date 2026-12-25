// Cívka a magnet: texty pěti nastavení. Bez three.js. Výběr: popisPro('indukce' | 'magnet' | 'vodic-civka' | 'elektromagnet' | 'magnet-6').
// Každé nastavení čerpá jen z výkladu své stránky (temata.ts).
import { nahrada } from './nahrada.js';

const skupina = (volba, nazev, moznosti) => `<div class="cm-volba" role="group" aria-label="${nazev}"><span>${nazev}</span>${moznosti.map(([h, t]) => `<button type="button" data-volba="${volba}" data-hodnota="${h}" aria-pressed="false">${t}</button>`).join('')}</div>`;
const panel = (...s) => `<div class="cm-panel">${s.join('')}</div>`;
const cteni = '<p class="cm-cteni"><b data-cteni="ted">Voltmetr: 0 dílků</b><span data-cteni="nej"></span></p>';
const MAGNET = '#e8a0a0', MED = '#c9752f', OCEL = '#adb5bd';
const BEZ_POHYBU = [0, 0.001]; // krok, při kterém se nic nepřehrává

const NASTAVENI = {
	indukce: {
		stranka: 'elektromagneticka-indukce',
		nadpis: 'Cívka a magnet ve 3D',
		uvod: 'Chyť magnet a táhni jím do cívky a ven. Sleduj ručičku voltmetru. Hýbat můžeš i cívkou.',
		zjednoduseni: 'Model je zjednodušený: skutečná cívka mívá mnohem víc závitů. Napětí měříme jen v dílcích. Fialové čáry ukazují pole magnetu, ve skutečnosti nejsou vidět.',
		popisObrazu: 'Trojrozměrný model Faradayova pokusu: tyčový magnet, cívka a voltmetr s nulou uprostřed.',
		proud: 'Magnetické pole',
		panel: panel(cteni, skupina('rychlost', 'Pohyb', [['pomalu', 'pomalu'], ['rychle', 'rychle']]), skupina('zavity', 'Závity', [[6, '6'], [12, '12']]), skupina('otoceny', 'Vpravo je pól', [[false, 'N'], [true, 'S']])),
		dily: [
			{ id: 'magnet', nazev: 'Magnet', pohyb: 'jde táhnout', barva: MAGNET, rozlozeni: [0, 0, 0], stitek: 'dole', odkryj: ['civka', 'valec'],
				veta: 'Má severní pól N a jižní pól S. Napětí v cívce vznikne, jen když se magnet a cívka vůči sobě pohybují.' },
			{ id: 'civka', nazev: 'Cívka', pohyb: 'jde táhnout', barva: MED, rozlozeni: [0.35, 0, 0], stitek: 'dole',
				veta: 'Drát navinutý do závitů. Čím víc závitů má, tím větší je indukované napětí.' },
			{ id: 'valec', nazev: 'Válec', pohyb: 'drží závity', barva: '#dee2e6', rozlozeni: [2.9, 0, 0], stitek: 'nahore', odkryj: ['civka'],
				veta: 'Je z izolačního materiálu, například z plastu. Drát cívky je na něm navinutý.' },
			{ id: 'voltmetr', nazev: 'Voltmetr', pohyb: 'měří', barva: '#fff3bf', rozlozeni: [0.35, 0.35, 0], stitek: 'nahore',
				veta: 'Měří napětí na cívce. Výchylka ukazuje velikost, strana výchylky směr.' },
		],
		kroky: [
			{ nazev: 'Magnet stojí', dily: [], cesta: 'dovnitr', faze: [0.36, 0.49], trvani: 1.2, klid: 0.42,
				veta: 'Magnet stojí v cívce. Magnetické pole se v ní nemění, a proto je ručička na nule.' },
			{ nazev: 'Dovnitř a ven', dily: [], cesta: 'dovnitr', nastav: { otoceny: false, rychlost: 'pomalu', zavity: 6 }, faze: [0, 0.86], trvani: 4.3, klid: 0.17,
				veta: 'Při zasouvání se ručička vychýlí na jednu stranu, při vytahování na opačnou. Když magnet stojí, ukazuje nulu.' },
			{ nazev: 'Rychleji', dily: [], cesta: 'dovnitr', nastav: { otoceny: false, rychlost: 'rychle', zavity: 6 }, faze: [0, 0.86], trvani: 2.15, klid: 0.17,
				veta: 'Čím rychleji se magnet pohybuje, tím větší je indukované napětí.' },
			{ nazev: 'Víc závitů', dily: [], cesta: 'dovnitr', nastav: { otoceny: false, rychlost: 'pomalu', zavity: 12 }, faze: [0, 0.86], trvani: 4.3, klid: 0.17,
				veta: 'Magnet se pohybuje zase pomalu, ale závitů je dvakrát víc. I výchylka je dvakrát větší.' },
			{ nazev: 'Otočený magnet', dily: [], cesta: 'dovnitr', nastav: { otoceny: true, rychlost: 'pomalu', zavity: 6 }, faze: [0, 0.86], trvani: 4.3, klid: 0.17,
				veta: 'Do cívky teď jde napřed pól S. Ručička se vychyluje opačně než v kroku 2.' },
			{ nazev: 'Skrz cívku', dily: [], cesta: 'pruchod', nastav: { otoceny: false, rychlost: 'pomalu', zavity: 6 }, faze: [0, 0.41], trvani: 2.05, klid: 0.1,
				veta: 'Než magnet dojde do středu, pole v cívce se zesiluje. Za středem se zeslabuje, a proto se výchylka obrátí.' },
			{ nazev: 'Hýbe se cívka', dily: [], cesta: 'civka', nastav: { otoceny: false, rychlost: 'pomalu', zavity: 6 }, faze: [0, 0.86], trvani: 4.3, klid: 0.17,
				veta: 'Magnet stojí a pohybuje se cívka. Napětí vzniká také, protože se pole v cívce mění.' },
		],
		pohled: { slozeny: [-20, 14], rez: [-14, 14], rozlozeny: [-8, 10] },
	},

	magnet: {
		stranka: 'magnety-magneticke-pole-opakovani',
		nadpis: 'Pole magnetu ve 3D',
		uvod: 'Chyť magnetku a posouvej ji kolem magnetu. Otoč si model a prohlédni si pole ze všech stran.',
		zjednoduseni: 'Model je zjednodušený: indukční čáry vyplňují celý prostor, kreslíme jen některé. Země není v měřítku a žádný tyčový magnet v ní není.',
		popisObrazu: 'Trojrozměrný model tyčového magnetu s indukčními čarami a magnetkou.',
		proud: 'Indukční čáry', textChodu: ['▶ Magnetka dokola', '■ Zastavit'], bez: ['rez', 'rozlozeni'],
		panel: panel(skupina('pohled', 'Ukázat', [['magnet', 'Magnet'], ['zeme', 'Země jako magnet']])),
		dily: [
			{ id: 'magnet', nazev: 'Magnet', pohyb: 'tyčový', barva: MAGNET, rozlozeni: [0, 0, 0],
				veta: 'Má dva póly: severní N a jižní S. Mezi nimi je netečné pásmo, kde je síla nejslabší.' },
			{ id: 'magnetka', nazev: 'Magnetka', pohyb: 'jde táhnout', barva: '#fff3bf', rozlozeni: [0, 0, 0],
				veta: 'Její severní pól je červený. Ukazuje směr indukčních čar v daném místě.' },
			{ id: 'zeme', nazev: 'Země', pohyb: 'obří magnet', barva: '#8ecae6', rozlozeni: [0, 0, 0],
				veta: 'Chová se jako obrovský tyčový magnet. Magnetické póly leží jen poblíž zeměpisných pólů.' },
		],
		kroky: [
			{ nazev: 'Dva póly', dily: [], rez: false, nastav: { pohled: 'magnet' }, cary: false, faze: BEZ_POHYBU,
				veta: 'Severní pól N je červený, jižní pól S modrý. Na pólech je magnetická síla nejsilnější.' },
			{ nazev: 'Indukční čáry', dily: [], rez: false, nastav: { pohled: 'magnet' }, cary: true, objev: true, faze: BEZ_POHYBU,
				veta: 'Vně magnetu vedou od severního pólu k jižnímu. Jsou všude kolem magnetu, ne jen v jedné rovině.' },
			{ nazev: 'Magnetka', dily: [], rez: false, nastav: { pohled: 'magnet' }, cary: true,
				veta: 'Magnetka jede kolem magnetu a natáčí se podle pole. Severním pólem ukazuje směr indukčních čar.' },
			{ nazev: 'Zeměkoule jako magnet', dily: [], rez: false, nastav: { pohled: 'zeme' }, cary: true,
				veta: 'Severní pól magnetky ukazuje k severu. U severního zeměpisného pólu je proto jižní magnetický pól S.' },
		],
		pohled: { slozeny: [-18, 27], rozlozeny: [-18, 27] },
	},

	'vodic-civka': {
		stranka: 'magneticke-pole-vodice-a-civky',
		nadpis: 'Pole vodiče a cívky ve 3D',
		uvod: 'Zapni proud a sleduj magnetku. Chyť ji a posuň jinam. Žluté šipky ukazují směr proudu od + k −.',
		zjednoduseni: 'Model je zjednodušený: u vodiče kreslíme jen pole jeho svislé části. Indukční čáry ve skutečnosti nejsou vidět.',
		popisObrazu: 'Trojrozměrný model vodiče a cívky se zdrojem, indukčními čarami a magnetkou.',
		proud: 'Indukční čáry', textChodu: ['▶ Zapnout proud', '■ Vypnout proud'], bez: ['rez', 'rozlozeni'],
		panel: panel(skupina('pohled', 'Ukázat', [['vodic', 'Vodič'], ['civka', 'Cívka']]), skupina('obraceny', 'Směr proudu', [[false, 'původní'], [true, 'obrácený']])),
		dily: [
			{ id: 'vodic', nazev: 'Vodič', pohyb: 'vede proud', barva: MED, rozlozeni: [0, 0, 0],
				veta: 'Když jím prochází proud, vzniká kolem něj magnetické pole.' },
			{ id: 'civka', nazev: 'Cívka', pohyb: 'vede proud', barva: MED, rozlozeni: [0, 0, 0],
				veta: 'Dlouhý izolovaný drát navinutý na válci. S proudem se chová jako tyčový magnet.' },
			{ id: 'zdroj', nazev: 'Zdroj', pohyb: 'dodává proud', barva: '#ffd43b', rozlozeni: [0, 0, 0],
				veta: 'Dohodnutý směr proudu je od + k −.' },
			{ id: 'magnetka', nazev: 'Magnetka', pohyb: 'jde táhnout', barva: '#fff3bf', rozlozeni: [0, 0, 0],
				veta: 'Bez proudu ukazuje k severu, tady dozadu. Zapnutý proud ji vychýlí.' },
		],
		kroky: [
			{ nazev: 'Bez proudu', dily: ['magnetka'], rez: false, kyvni: true, nastav: { pohled: 'vodic', obraceny: false }, faze: BEZ_POHYBU,
				veta: 'Vodičem neteče proud. Magnetka ukazuje severním pólem k severu, v modelu dozadu.' },
			{ nazev: 'Proud ve vodiči', dily: [], rez: false, proud: true, nastav: { pohled: 'vodic', obraceny: false },
				veta: 'Proud vytvoří kolem vodiče magnetické pole a magnetka se vychýlí.' },
			{ nazev: 'Pravidlo pravé ruky', dily: [], rez: false, proud: true, nastav: { pohled: 'vodic', obraceny: false },
				veta: 'Indukční čáry jsou soustředné kružnice. Palec pravé ruky míří po směru proudu, zahnuté prsty ukazují směr čar.' },
			{ nazev: 'Obrácený proud', dily: [], rez: false, proud: true, nastav: { pohled: 'vodic', obraceny: true },
				veta: 'Proud teče opačně. Podle pravidla pravé ruky se obrátí i čáry a magnetka se vychýlí na druhou stranu.' },
			{ nazev: 'Cívka', dily: [], rez: false, proud: true, nastav: { pohled: 'civka', obraceny: false },
				veta: 'Cívka s proudem se chová jako tyčový magnet. Nejsilnější pole je uvnitř cívky.' },
			{ nazev: 'Póly cívky', dily: [], rez: false, proud: true, nastav: { pohled: 'civka', obraceny: false },
				veta: 'Prsty pravé ruky ukazují směr proudu v závitech, palec ukazuje severní pól N.' },
			{ nazev: 'Prohozené póly', dily: [], rez: false, proud: true, nastav: { pohled: 'civka', obraceny: true },
				veta: 'Když prohodíme dráty na zdroji, proud teče opačně a póly cívky si vymění místo.' },
		],
		pohled: { slozeny: [-16, 24], rozlozeny: [-16, 24] },
	},

	elektromagnet: {
		stranka: 'elektromagnet',
		nadpis: 'Elektromagnet a zvonek ve 3D',
		uvod: 'Zapni proud a sleduj, co udělá elektromagnet. Pak přepni na zvonek a podívej se, proč zvoní.',
		zjednoduseni: 'Model je zjednodušený: skutečný elektromagnet má mnohem víc závitů a zvonek kmitá mnohem rychleji. Víc fialových čar znamená silnější pole.',
		popisObrazu: 'Trojrozměrný model elektromagnetu a elektrického zvonku.',
		proud: 'Indukční čáry', textChodu: ['▶ Zapnout proud', '■ Vypnout proud'], bez: ['rez'],
		panel: panel(skupina('pohled', 'Ukázat', [['magnet', 'Elektromagnet'], ['zvonek', 'Zvonek']]), skupina('jadro', 'Jádro', [[false, 'venku'], [true, 'v cívce']]), skupina('zavity', 'Závity', [[6, '6'], [12, '12']]), skupina('proudu', 'Proud', [[1, 'menší'], [2, 'větší']]), skupina('obraceny', 'Póly zdroje', [[false, 'původní'], [true, 'prohozené']])),
		dily: [
			{ id: 'civka', nazev: 'Cívka', pohyb: 'vede proud', barva: MED, rozlozeni: [0, 0, 0], stitek: 'nahore',
				veta: 'Vodič navinutý do závitů. Čím víc závitů a čím větší proud, tím silnější magnetické pole.' },
			{ id: 'jadro', nazev: 'Jádro', pohyb: 'zmagnetuje se', barva: OCEL, rozlozeni: [-2.75, 0, 0], stitek: 'nahore', odkryj: ['civka'],
				veta: 'Je z magneticky měkké oceli. Při proudu se velmi rychle zmagnetuje, po vypnutí jeho pole velmi rychle zanikne.' },
			{ id: 'baterie', nazev: 'Baterie', pohyb: 'dodává proud', barva: '#ffd43b', rozlozeni: [0, -0.3, 0], stitek: 'dole',
				veta: 'Je zdrojem proudu pro elektromagnet.' },
			{ id: 'tlacitko', nazev: 'Tlačítko', pohyb: 'spíná obvod', barva: '#f28482', rozlozeni: [-1, -0.3, 0], stitek: 'nahore',
				veta: 'Když ho držíš zmáčknuté, může obvodem téct proud.' },
			{ id: 'kotva', nazev: 'Kotva', pohyb: 'kmitá', barva: '#74c0fc', rozlozeni: [0.6, -0.2, 0], stitek: 'dole',
				veta: 'Pohyblivá část zvonku. Elektromagnet ji přitáhne, po zániku pole se vrátí.' },
			{ id: 'kladivko', nazev: 'Kladívko', pohyb: 'kmitá', barva: '#b197fc', rozlozeni: [0.6, 0.9, 0], stitek: 'nahore',
				veta: 'Pohybuje se s kotvou a udeří na zvonek.' },
			{ id: 'zvonek', nazev: 'Zvonek', pohyb: 'zní', barva: '#e9c46a', rozlozeni: [-0.4, 0.9, 0], stitek: 'nahore',
				veta: 'Zazní pokaždé, když na něj udeří kladívko.' },
			{ id: 'prerusovac', nazev: 'Přerušovač', pohyb: 'spíná a rozpojuje', barva: '#69b87a', rozlozeni: [1.5, 0, 0], stitek: 'nahore',
				veta: 'Dotýká se kotvy. Když se kotva odtrhne, obvod se přeruší a proud přestane téct.' },
		],
		kroky: [
			{ nazev: 'Jádro do cívky', dily: [], odkryj: ['civka'], rez: false, nastav: { pohled: 'magnet', jadro: true }, vklad: true, faze: [0, 0.5], trvani: 2, klid: 0.2,
				veta: 'Do cívky vložíme jádro z magneticky měkké oceli. Tak vznikne elektromagnet.' },
			{ nazev: 'Zapneme proud', dily: [], rez: false, proud: true, nastav: { pohled: 'magnet', jadro: true, zavity: 6, proudu: 1 },
				veta: 'Jádro se zmagnetuje. Elektromagnet má pole jako tyčový magnet. Po vypnutí proudu pole velmi rychle zanikne.' },
			{ nazev: 'Víc závitů', dily: [], rez: false, proud: true, nastav: { pohled: 'magnet', jadro: true, zavity: 12, proudu: 1 },
				veta: 'Čím víc závitů má cívka, tím silnější je magnetické pole.' },
			{ nazev: 'Větší proud', dily: [], rez: false, proud: true, nastav: { pohled: 'magnet', jadro: true, zavity: 12, proudu: 2 },
				veta: 'Čím větší proud cívkou teče, tím je pole silnější.' },
			{ nazev: 'Kotva se přitáhne', dily: [], rez: false, nastav: { pohled: 'zvonek', jadro: true, zavity: 6, proudu: 1 }, faze: [0, 0.5], trvani: 3.2, klid: 0.5,
				veta: 'Zmáčkneme tlačítko. Elektromagnet přitáhne kotvu a ta se odtrhne od přerušovače. Proud přestane téct, kladívko udeří na zvonek.' },
			{ nazev: 'Kotva se vrátí', dily: [], rez: false, nastav: { pohled: 'zvonek', jadro: true, zavity: 6, proudu: 1 }, faze: [0.5, 1], trvani: 3.2, klid: 0.9,
				veta: 'Bez proudu pole zanikne a kotva se vrátí. Přerušovač se zase sepne a proud začne znovu téct.' },
			{ nazev: 'Zvoní dokola', dily: [], rez: false, proud: true, nastav: { pohled: 'zvonek', jadro: true, zavity: 6, proudu: 1 },
				veta: 'Všechno se opakuje stále dokola, dokud držíme tlačítko zmáčknuté.' },
		],
		pohled: { slozeny: [-16, 12], rozlozeny: [0, 5] },
	},

	'magnet-6': {
		stranka: 'magneticke-vlastnosti-latek',
		nadpis: 'Magnet ve 3D',
		uvod: 'Posouvej magnetku kolem magnetu. Pak zkus přiblížit druhý magnet.',
		zjednoduseni: 'Model je zjednodušený: magnetické pole není vidět, čáry ho jen znázorňují.',
		popisObrazu: 'Trojrozměrný model tyčového magnetu, magnetky a druhého magnetu.',
		proud: 'Indukční čáry', textChodu: ['▶ Magnetka dokola', '■ Zastavit'], bez: ['rez', 'rozlozeni'],
		panel: panel(skupina('pohled', 'Ukázat', [['magnet', 'Magnetka'], ['dva', 'Dva magnety']]), skupina('souhlas', 'Póly u sebe', [[false, 'opačné'], [true, 'stejné']])),
		dily: [
			{ id: 'magnet', nazev: 'Magnet', pohyb: 'stojí', barva: MAGNET, rozlozeni: [0, 0, 0],
				veta: 'Má dva póly: severní N je červený, jižní S je modrý.' },
			{ id: 'magnetka', nazev: 'Magnetka', pohyb: 'jde táhnout', barva: '#fff3bf', rozlozeni: [0, 0, 0],
				veta: 'Malý magnet, který se může otáčet. Pomáhá zjistit, že je kolem magnetické pole.' },
			{ id: 'magnet2', nazev: 'Druhý magnet', pohyb: 'jde táhnout', barva: MAGNET, rozlozeni: [0, 0, 0],
				veta: 'Přibliž ho a pusť. Podle toho, které póly jsou u sebe, se přitáhne, nebo odskočí.' },
		],
		kroky: [
			{ nazev: 'Dva póly', dily: [], rez: false, nastav: { pohled: 'magnet' }, cary: false, faze: BEZ_POHYBU,
				veta: 'Magnet má severní pól N a jižní pól S. Na pólech je magnetická síla nejsilnější.' },
			{ nazev: 'Magnetka', dily: [], rez: false, nastav: { pohled: 'magnet' }, cary: true,
				veta: 'Kolem magnetu je magnetické pole. Magnetka se v něm natáčí, její severní pól ukazuje směr čar.' },
			{ nazev: 'Opačné póly', dily: [], rez: false, nastav: { pohled: 'dva', souhlas: false }, pust: true, cary: true, faze: BEZ_POHYBU,
				veta: 'Severní a jižní pól jsou u sebe. Opačné póly se přitahují.' },
			{ nazev: 'Stejné póly', dily: [], rez: false, nastav: { pohled: 'dva', souhlas: true }, pust: true, cary: true, faze: BEZ_POHYBU,
				veta: 'Dva severní póly jsou u sebe. Stejné póly se odpuzují. Čím jsou dál, tím je síla slabší.' },
		],
		pohled: { slozeny: [-18, 27], rozlozeny: [-18, 27] },
	},
};

export const NAZVY = Object.keys(NASTAVENI);
/** id v data-m3: 'civka-a-magnet' = indukce, jinak 'civka-a-magnet--<nastavení>'. */
export const nastaveniZId = (id) => id.split('--')[1] ?? 'indukce';
export function popisPro(nastaveni = 'indukce') {
	const p = NASTAVENI[nastaveni];
	if (!p) throw new Error(`Neznámé nastavení: ${nastaveni} (možnosti: ${NAZVY.join(', ')})`);
	return { ...p, nastaveni, id: 'civka-a-magnet' + (nastaveni === 'indukce' ? '' : '--' + nastaveni), nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro();
