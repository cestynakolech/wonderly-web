// Kladky: texty a kroky dvou nastavení. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu stránek Kladka — pevná a volná (7. ročník) a Účinnost (8. ročník).
import { nahrada } from './nahrada.js';

// kam díly odjedou při rozložení, je v model.js (každá sestava má díly jinde); stitek = strana jmenovky
const dil = (id, nazev, pohyb, barva, veta, stitek = 'nahore') => ({ id, nazev, pohyb, barva, veta, rozlozeni: [0, 0, 0], stitek });
const slozeno = (s) => !(s.rozlozeni > 0.02);
// ukaz = co je v kroku vidět navíc: sily, drahy, prikon, kola, lano, vykon, ztraty
const krok = (nazev, dily, faze, trvani, ukaz, veta, rez = false) => ({ nazev, dily, faze, stoj: faze[1], trvani, ukaz, veta, rez });
const M = '.m3[data-m3^=kladkostroj]';
// do 999 px: posuvník rozložení hned pod obrazem, aby byl při tažení vidět model; karta, kroky, tlačítka a díly jsou za ním
const STYL = `<style>@media(max-width:999px){${M} .m3-hlavni{grid-template-columns:auto auto minmax(0,1fr)}${M} .m3-hlavni>*{grid-column:1/-1}${M} .m3-varianta{order:-3}${M} .m3-scena{order:-2}${M} .m3-ovladani{display:contents}${M} .m3-posuv{grid-column:1/-1;order:-1}${M} .m3-karta{order:1}${M} .m3-postup{order:2}${M} .m3-ovladani>button{order:3;justify-self:start}${M} .m3-dily{order:4}}</style>`;

export const NASTAVENI = {
	kladka: {
		nadpis: 'Kladka ve 3D',
		uvod: 'Stiskni Spustit a sleduj pruhy na laně i otáčení kola. Pak přepni na volnou kladku a porovnej sílu a délku vytaženého lana.',
		zjednoduseni: 'Počítáme bez tření a bez hmotnosti kladky. Kladka je proti výšce zdvihu kreslená větší, aby byla dobře vidět. Pruhy na laně jsou jen pomůcka, ukazují, jak se lano posouvá.',
		popisObrazu: 'Trojrozměrný model kladky, na které lano zvedá závaží 2 kg. Na druhém konci lana je držadlo, za které se táhne.',
		vyzva: ['Vyzkoušej to', 'Stiskni Spustit, nebo pusť kroky. Posuvníkem kladku rozložíš na díly.'],
		nazevVariant: 'Druh kladky',
		varianty: [
			{ id: 'pevna', nazev: 'Pevná kladka', dily: {
				kladka: { nazev: 'Pevná kladka', veta: 'Kolo s drážkou pro lano. Je upevněná nahoře a sama se neposouvá, jen se otáčí kolem osy.' },
				osa: { pohyb: 'stojí' }, zaves: { pohyb: 'stojí', veta: 'Drží osu u stropu.' }, strop: { veta: 'Drží celou kladku.' },
				drzadlo: { pohyb: 'jde dolů', veta: 'Tady táhneme za lano. U pevné kladky táhneme dolů, a to je pohodlnější.' } } },
			{ id: 'volna', nazev: 'Volná kladka', dily: {
				kladka: { nazev: 'Volná kladka', pohyb: 'otáčí se a stoupá', veta: 'Kolo s drážkou pro lano. Visí na laně a stoupá spolu se závažím.' },
				osa: { pohyb: 'stoupá' }, zaves: { pohyb: 'stoupá', veta: 'Visí na ose kladky a drží závaží.' },
				drzadlo: { pohyb: 'jde nahoru', veta: 'Tady táhneme za lano. U volné kladky táhneme nahoru.' },
				strop: { veta: 'Je k němu upevněná jedna část lana. Strop tak drží polovinu tíhy.' } },
				kroky: [
					{ veta: 'Jedna část lana je upevněná ke stropu. Lano jde drážkou pod kladkou a druhou část držíme my.' },
					{ veta: 'Závaží drží dvě části lana. Každá nese 10 N, protože 10 + 10 = 20. Táhneme tedy silou 10 N.' },
					{ veta: 'Táhneme lano nahoru. Kladka se otáčí a stoupá i se závažím.' },
					{ veta: 'Závaží stouplo o 1 m, ale lano jsme vytáhli o 2 m. Síla je poloviční, dráha dvojnásobná.' },
				] },
		],
		vychoziVarianta: 'pevna',
		proud: 'Síly', proudJde: (s) => slozeno(s) && ![0, 3].includes(s.krok),
		dily: [
			dil('kladka', 'Kladka', 'otáčí se', '#e0a526', 'Kolo s drážkou pro lano. Otáčí se kolem osy.', 'dole'),
			dil('osa', 'Osa', 'neotáčí se', '#5c6770', 'Kolo se otáčí kolem ní.'),
			dil('zaves', 'Závěs', 'drží osu', '#93a1ad', 'Drží osu kladky.', 'dole'),
			dil('lano', 'Lano', 'posouvá se', '#b5743a', 'Leží v drážce kladky. Jeho délka se nemění.', 'dole'),
			dil('zavazi', 'Závaží 2 kg', 'stoupá', '#4a6fa5', 'Má tíhu 20 N, protože 2 · 10 = 20.', 'dole'),
			dil('drzadlo', 'Držadlo', 'posouvá se', '#d6453d', 'Tady táhneme za lano.', 'dole'),
			dil('strop', 'Strop', 'stojí', '#9aa3ab', 'Drží pevnou kladku. U volné kladky drží jeden konec lana.'),
		],
		kroky: [
			krok('Kudy vede lano', ['lano'], [0, 0.004], 1, [], 'Lano vede přes kladku v její drážce. Na jednom konci visí závaží, na druhém táhneme.', true),
			krok('Kdo nese závaží', ['lano', 'zavazi'], [0, 0.004], 1, ['sily'], 'Závaží visí na jedné části lana. Ta nese celých 20 N a stejně velkou silou 20 N táhneme my.'),
			krok('Táhneme za lano', ['drzadlo', 'kladka'], [0.004, 0.5], 4, ['sily'], 'Táhneme lano dolů. Kladka se otáčí na místě a závaží stoupá.'),
			krok('Kolik lana jsme vytáhli', ['drzadlo', 'zavazi'], [0.5, 0.64], 1, ['drahy'], 'Závaží stouplo o 1 m a lano jsme vytáhli také o 1 m. Pevná kladka sílu nešetří.'),
		],
	},
	ucinnost: {
		nadpis: 'Kde kladkostroj ztrácí práci',
		uvod: 'Kladkostroj z příkladu má pevnou a volnou kladku. Pusť kroky a najdi místa, kde se část práce ztrácí třením.',
		zjednoduseni: 'Čísla jsou z příkladu Kladkostroj na této stránce: výkon 0,4 W a příkon 0,48 W. Kolik se ztratí v kladkách a kolik v laně, příklad neříká. Oranžová záře jen označuje místa, kde vzniká teplo, skutečné kladky nesvítí. Kladky jsou kreslené větší, aby byly dobře vidět.',
		popisObrazu: 'Trojrozměrný model kladkostroje z jedné volné a jedné pevné kladky. Závaží visí na volné kladce, za lano se táhne dolů přes pevnou kladku.',
		vyzva: ['Vyzkoušej to', 'Pusť kroky, nebo stiskni Spustit. Posuvníkem kladkostroj rozložíš na díly.'],
		rezNaZacatku: true, proud: 'Teplo z tření', proudJde: (s) => slozeno(s) && s.krok !== 0,
		dily: [
			dil('pevna', 'Pevná kladka', 'otáčí se', '#e0a526', 'Je upevněná u stropu. Lano přes ni jde dolů k držadlu.'),
			dil('volna', 'Volná kladka', 'otáčí se a stoupá', '#8fb339', 'Visí na laně a stoupá spolu se závažím.', 'dole'),
			dil('osa', 'Osy', 'neotáčejí se', '#5c6770', 'Kola se otáčejí kolem os a třou se o ně. Tření mění část práce v teplo.', 'dole'),
			dil('zaves', 'Závěsy', 'neotáčejí se', '#93a1ad', 'Jeden drží pevnou kladku u stropu, na druhém visí závaží.', 'nahore'),
			dil('lano', 'Lano', 'posouvá se', '#b5743a', 'Na kladkách se ohýbá a tře. I tady se část práce mění v teplo.', 'dole'),
			dil('zavazi', 'Závaží', 'stoupá', '#4a6fa5', 'Zvednout ho je užitečná práce.', 'dole'),
			dil('drzadlo', 'Držadlo', 'jde dolů', '#d6453d', 'Tady táhneme a dodáváme kladkostroji práci.', 'dole'),
			dil('strop', 'Strop', 'stojí', '#9aa3ab', 'Drží pevnou kladku i konec lana.'),
		],
		kroky: [
			krok('Dodáváme práci', ['drzadlo'], [0.004, 0.2], 2, ['prikon'], 'Táhneme za lano. Práci, kterou tak kladkostroj dostane za 1 s, říkáme příkon P₀. To je celých 100 %.', true),
			krok('Tření v kladkách', ['osa'], [0.2, 0.28], 2.4, ['kola'], 'Kola se otáčejí a třou se o osy. Část práce se tu změní v teplo.', true),
			krok('Tření v laně', ['lano'], [0.28, 0.36], 2.4, ['lano'], 'Lano se na kladkách ohýbá a tře. I tady se část práce změní v teplo.', true),
			krok('Užitečná práce', ['zavazi'], [0.36, 0.5], 2.4, ['vykon'], 'Zbytek práce zvedá závaží. Užitečné práci za 1 s říkáme výkon P. Je to asi 83 % příkonu.', true),
			krok('Účinnost', ['zavazi', 'drzadlo'], [0.5, 0.64], 1, ['prikon', 'vykon', 'ztraty', 'kola', 'lano'], 'Účinnost kladkostroje je asi 83 %. Zbylých asi 17 % jsou ztráty, hlavně třením v kladkách a laně.', true),
		],
	},
};

export function popisPro(nastaveni = 'kladka') {
	return { id: nastaveni === 'kladka' ? 'kladkostroj' : 'kladkostroj--' + nastaveni, ...NASTAVENI[nastaveni], panel: STYL, chodRusiKrok: true, lupaDole: true,
		pohled: { slozeny: [-20, 7], rozlozeny: [-32, 12], rez: [-20, 7] }, nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro('kladka');
