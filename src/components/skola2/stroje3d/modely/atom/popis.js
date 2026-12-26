// Atom a jeho jádro: texty a kroky. Bez three.js.
// Texty vycházejí z výkladu stránky Elektrický náboj, 8. ročník (oddíly 1, 2 a 5). Přiznání zjednodušení se opírá o stránku Elektrické vlastnosti látek, 6. ročník.
import { nahrada } from './nahrada.js';
import { panel } from './panel.js';
import { popis as izotopy } from './izotopy-popis.js';
import { popis as treni } from './treni-popis.js';

const dil = (id, nazev, pohyb, barva, veta) => ({ id, nazev, pohyb, barva, veta, rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (nazev, dily, elektronu, veta) => ({ nazev, dily, elektronu, veta, rez: false });

export const popis = {
	id: 'atom',
	nadpis: 'Atom a jeho náboj ve 3D',
	uvod: 'Prohlédni si jádro a obal atomu. Pak elektron uber nebo přidej a sleduj, jak se změní náboj.',
	zjednoduseni: 'Tohle je zjednodušený model a není v měřítku. Skutečné jádro je vzhledem k celému atomu velice maličké, takže by tu nebylo vůbec vidět. Také velikost částic, jejich barvy a znaménka jsou jen pomůcka. Obal nemá žádnou stěnu ani ostrý okraj. Dráhy a rychlost elektronů jsou jen názorné. Zkoušet tu můžeš 6, 7 nebo 8 elektronů.',
	popisObrazu: 'Trojrozměrný model atomu. Uprostřed je jádro ze 7 protonů a 7 neutronů, kolem něj se v obalu pohybují elektrony.',
	bez: ['rez', 'rozlozeni'],
	lupaDole: true,
	vyzva: ['Vyzkoušej to', 'Klepni na díl, nebo atomu uber či přidej elektron.'],
	panel: panel(),
	nazevDilu: 'Co v modelu vidíš',
	dily: [
		dil('protony', 'Protony', 'kladný náboj', '#e03131', 'Jsou v jádře. Je jich 7 a jejich počet se nemění, ani když atom ztratí nebo přijme elektron.'),
		dil('neutrony', 'Neutrony', 'bez náboje', '#adb5bd', 'Jsou v jádře spolu s protony. Je jich tu také 7. Náboj nemají.'),
		dil('elektrony', 'Elektrony', 'záporný náboj', '#4c9be8', 'Jsou v obalu atomu. Atom je může ztratit nebo přijmout.'),
		dil('obal', 'Obal atomu', 'kolem jádra', '#cfe3f3', 'Je to prostor kolem jádra, ve kterém jsou elektrony.'),
	],
	kroky: [
		krok('Jádro', ['protony', 'neutrony'], 7, 'V jádře tohoto atomu je 7 kladných protonů a 7 neutronů. Neutrony nemají náboj.'),
		krok('Obal', ['elektrony', 'obal'], 7, 'V obalu je 7 záporných elektronů. Náboj elektronu je stejně velký jako náboj protonu, ale má opačné znaménko.'),
		krok('Neutrální atom', ['protony', 'elektrony'], 7, 'Protonů je 7 a elektronů také 7. Jejich náboje se vyrovnají, a proto je atom elektricky neutrální.'),
		krok('Kladný iont', ['elektrony'], 6, 'Jeden elektron odletí. Protonů je stále 7, ale elektronů zbude jen 6. Převažuje kladný náboj, z atomu je kationt.'),
		krok('Záporný iont', ['elektrony'], 8, 'Neutrální atom přijme jeden elektron. Protonů je stále 7, ale elektronů bude 8. Převažuje záporný náboj, z atomu je aniont.'),
	],
	pohled: { slozeny: [-14, 13], rozlozeny: [-14, 13] },
	nahrada,
};

/** Další nastavení modelu, každé má vlastní soubory: 'izotopy' (9. ročník), 'treni' (6. ročník). */
export const popisPro = (co) => ({ izotopy, treni })[co];
