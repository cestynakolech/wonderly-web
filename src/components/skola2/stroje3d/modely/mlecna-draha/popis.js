// Mléčná dráha: texty a kroky. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu 9. ročníku Vesmír a jeho vznik, galaxie (oddíly Galaxie, Naše galaxie, Jak vidíme Mléčnou dráhu na obloze, Černé díry a obrázky k nim).
import { nahrada } from './nahrada.js';

/** Číslo ani jednopísmenná předložka nezůstanou na konci řádku samy. */
const drz = (t) => t.replace(/(\d) (?=\d)/g, '$1\u00a0').replace(/(^| )([vzskuoaiVZSKUOAI]) /g, '$1$2\u00a0');
const dil = (id, nazev, pohyb, barva, varianty, veta) => ({ id, nazev, pohyb, barva, varianty, veta: drz(veta), rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (i, varianta, nazev, dily, veta) => ({ varianta, nazev, dily, faze: [i * 0.01, (i + 1) * 0.01], stoj: (i + 1) * 0.01, trvani: 0.3, veta: drz(veta) });
const STYL = `.m3[data-m3=mlecna-draha] .m3-scena{background:#070b1f}.m3[data-m3=mlecna-draha] .m3-lupa{top:auto;bottom:8px}`;

export const popis = {
	id: 'mlecna-draha',
	nadpis: 'Mléčná dráha, naše galaxie',
	uvod: 'Prohlédni si naši galaxii shora a z boku. Pak se přesuň ke Slunci a uvidíš, proč je na noční obloze světlý pás.',
	zjednoduseni: 'Model není v měřítku. Slunce a černá díra jsou hodně zvětšené. Tečky jsou jen malá část hvězd, v galaxii jsou jich stovky miliard. Tvar ramen je zjednodušený a barvy jen odlišují části galaxie. Pás na obloze je ve skutečnosti mnohem slabší. Tlačítkem se otáčí jen náš pohled, ne galaxie.',
	popisObrazu: 'Trojrozměrný model Mléčné dráhy: spirální galaxie s příčkou, ve spirálním rameni je vyznačené Slunce.',
	vyzva: ['Odkud se díváš?', 'Přepni pohled, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'],
	nazevVariant: 'Pohled',
	varianty: [
		{ id: 'shora', nazev: 'Shora' },
		{ id: 'zboku', nazev: 'Z boku', dily: { slunce: { veta: 'Leží uvnitř tenkého disku. Šipky ukazují, kudy se díváme podél hlavní roviny galaxie.' }, disk: { veta: 'Z boku je vidět, jak je tenký. Je silný asi 3\u00a0000 světelných let.' } } },
		{ id: 'odslunce', nazev: 'Od Slunce', dily: { dira: { veta: 'Sagittarius A* leží tímto směrem, uprostřed galaxie. Vidět ji nemůžeme, z černé díry neunikne ani světlo.' } } },
	],
	vychoziVarianta: 'shora',
	bez: ['rez', 'rozlozeni'],
	chodRusiKrok: true,
	lupaDole: true,
	textChodu: ['▶ Otáčet pohled', '■ Zastavit'],
	nazevDilu: 'Části galaxie',
	panel: `<style>${STYL}</style>`,
	dily: [
		dil('disk', 'Disk', 'hvězdy, plyn a prach', '#9db2f5', ['shora', 'zboku'], 'Je plochý a kulatý. Průměr má asi 100 000 světelných let. Pohromadě ho drží gravitace.'),
		dil('pricka', 'Příčka', 'uprostřed galaxie', '#ffe08a', ['shora', 'zboku'], 'Protáhlé seskupení hvězd, které vede přes střed. Proto říkáme spirální galaxie s příčkou.'),
		dil('ramena', 'Spirální ramena', 'vinou se ven', '#d0dcff', ['shora'], 'Vinou se kolem středu směrem ven. V jednom z nich leží Slunce.'),
		dil('slunce', 'Slunce', 'jedna z mnoha hvězd', '#ffd43b', ['shora', 'zboku'], 'Leží v jednom ze spirálních ramen. Je to jedna obyčejná hvězda z mnoha.'),
		dil('pas', 'Mléčný pás', 'na noční obloze', '#d0dcff', ['odslunce'], 'Tak vidíme disk zevnitř. Díváme se podél hlavní roviny galaxie, kde je hvězd nejvíc.'),
		dil('mimo', 'Obloha mimo pás', 'málo hvězd', '#a3aed6', ['odslunce'], 'Tady se díváme ven z tenkého disku. V tomto směru je hvězd málo.'),
		dil('dira', 'Černá díra', 'Sagittarius A*', '#adb5bd', ['shora', 'zboku', 'odslunce'], 'Obří černá díra Sagittarius A* je uprostřed galaxie. Je hmotná jako miliony Sluncí dohromady.'),
	],
	kroky: [
		krok(0, 'shora', 'Naše galaxie', ['disk'], 'Mléčná dráha je obrovské seskupení hvězd, plynu a prachu. Její disk má průměr asi 100 000 světelných let.'),
		krok(1, 'shora', 'Příčka a ramena', ['pricka', 'ramena'], 'Je to spirální galaxie s příčkou. Příčka vede přes střed a kolem se vinou spirální ramena.'),
		krok(2, 'shora', 'Kde jsme my', ['slunce'], 'Slunce leží v jednom ze spirálních ramen. Je to jedna obyčejná hvězda z mnoha. U ní jsme i my na Zemi.'),
		krok(3, 'zboku', 'Tenký disk', ['disk'], 'Z boku je vidět, že disk je tenký. Je silný asi 3 000 světelných let.'),
		krok(4, 'zboku', 'Kam se díváme', ['slunce'], 'Slunce i Země jsou uvnitř disku. Podél hlavní roviny galaxie se díváme přes nejvíc hvězd.'),
		krok(5, 'odslunce', 'Mléčný pás', ['pas'], 'Teď jsme u Slunce. Hvězdy disku vidíme jako světlý pás. V noci na tmavém místě ho uvidíš na obloze.'),
		krok(6, 'odslunce', 'Mimo pás', ['mimo'], 'Když se podíváme mimo pás, hledíme ven z tenkého disku. Hvězd je tam mnohem méně.'),
	],
	pohled: { slozeny: [0, 76], rozlozeny: [0, 76] },
	nahrada,
};
