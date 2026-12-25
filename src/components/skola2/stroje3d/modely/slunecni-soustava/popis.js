// Sluneční soustava: texty a kroky. Bez three.js.
// Texty vycházejí jen ze stránky Sluneční soustava, 9. ročník (výklad a simulace oběhů: doby oběhu a vzdálenosti v AU).
import { nahrada } from './nahrada.js';
import { KAMENNE, PLYNNE } from './data.js';

const O = 'obeh', D = 'dalky', V = 'velikosti', Z = 'zblizka';
const dil = (id, nazev, pohyb, barva, varianty, veta) => ({ id, nazev, pohyb, barva, varianty, veta, rozlozeni: [0, 0, 0] });
const krok = (varianta, rozvrzeni, nazev, dily, veta, rez = false) => ({ varianta, rozvrzeni, nazev, dily, rez, veta });
const t = (pohyb, veta) => ({ pohyb, veta });

/** Co je v kterém pohledu v měřítku: pevný pruh pod obrazem. */
export const MERITKO = {
	[O]: 'Doby oběhu jsou ve správném poměru. Vzdálenosti a velikosti ne.',
	[D]: 'Vzdálenosti jsou ve správném poměru. Slunce a planety jsou zvětšené, jinak by nebyly vidět.',
	[V]: 'Velikosti jsou ve správném poměru. Vzdálenosti ne.',
	[Z]: 'Každá planeta je zvětšená jinak. Velikosti tady neporovnávej.',
};

export const popis = {
	id: 'slunecni-soustava',
	nadpis: 'Sluneční soustava v prostoru',
	uvod: 'Spusť oběh planet a sleduj, která je nejrychlejší. Pak si přepni skutečné vzdálenosti, skutečné velikosti a planety zblízka.',
	zjednoduseni: 'Čísla u planet říkají pořadí od Slunce. Vzdálenosti a velikosti nejdou ukázat ve správném poměru najednou, proto mají každý svůj pohled. V modelu leží všechny dráhy v jedné rovině. Měsíce, komety a trpasličí planety model nekreslí. Povrch planet je nakreslený zjednodušeně a otáčení kolem osy není ve správném poměru. Řez ukazuje jen to, jestli má planeta pevný povrch. Tloušťka vrstvy není přesná. Co je hluboko uvnitř, neukazuje.',
	popisObrazu: 'Trojrozměrný model sluneční soustavy: Slunce a osm planet na oběžných drahách. Dá se přepnout na skutečné vzdálenosti, skutečné velikosti a planety zblízka.',
	nazevVariant: 'Pohled',
	varianty: [
		{ id: O, nazev: 'Oběh', dily: {
			merkur: t('oběh 88 dní', 'První planeta od Slunce, kamenná. Oběhne ho nejrychleji ze všech planet.'),
			venuse: t('oběh asi 7 měsíců', 'Druhá planeta od Slunce, kamenná. Oběhne ho dřív než Země.'),
			zeme: t('oběh 1 rok', 'Třetí planeta od Slunce, kamenná. Díky jejímu pohybu kolem Slunce máme 4 roční období.'),
			mars: t('oběh asi 2 roky', 'Čtvrtá planeta od Slunce, poslední kamenná.'),
			jupiter: t('oběh asi 12 let', 'Pátá planeta od Slunce, první plynná.'),
			saturn: t('oběh asi 30 let', 'Šestá planeta od Slunce, plynná.'),
			uran: t('oběh 84 let', 'Sedmá planeta od Slunce, plynná.'),
			neptun: t('oběh 165 let', 'Osmá planeta od Slunce, plynná. Je nejdál, a proto jí oběh trvá nejdéle.'),
		} },
		{ id: D, nazev: 'Vzdálenosti', dily: {
			jupiter: t('asi 5 AU', 'Je asi 5krát dál od Slunce než Země.'),
			saturn: t('asi 10 AU', 'Je asi 10krát dál od Slunce než Země.'),
			uran: t('asi 19 AU', 'Je asi 19krát dál od Slunce než Země.'),
			neptun: t('asi 30 AU', 'Je asi 30krát dál od Slunce než Země. Je to nejvzdálenější planeta.'),
		} },
		{ id: V, nazev: 'Velikosti', dily: {
			merkur: t('kamenná', 'Nejmenší planeta.'),
			venuse: t('kamenná', 'Je téměř stejně velká jako Země.'),
			zeme: t('kamenná', 'Porovnej ji s Venuší. Jsou téměř stejně velké.'),
			mars: t('kamenná', 'Má poloviční průměr než Země.'),
			jupiter: t('plynná', 'Největší planeta sluneční soustavy.'),
			saturn: t('plynná', 'Je menší než Jupiter, ale mnohem větší než Země.'),
			uran: t('plynná', 'Je menší než Saturn, ale větší než všechny kamenné planety.'),
			neptun: t('plynná', 'Je skoro stejně velký jako Uran.'),
			slunce: t('hvězda', 'Má průměr asi 1,4 milionu km. Váží jako 330 tisíc Zemí. Vedle něj je i Jupiter malý.'),
		} },
		{ id: Z, nazev: 'Zblízka' },
	],
	vychoziVarianta: O,
	bez: ['rez', 'rozlozeni'], // vlastní tlačítko Řez je jen v pohledu Zblízka
	rychlosti: [{ nasobek: 1, nazev: '1 měsíc', vychozi: true }, { nasobek: 6, nazev: 'půl roku' }], nazevRychlosti: 'Jedna sekunda je',
	vyzva: ['Klepni na planetu', 'Klepni přímo do modelu, nebo na název v seznamu.'], nazevDilu: 'Tělesa sluneční soustavy',
	panel: `<style>
.m3[data-m3=slunecni-soustava] .m3-scena{display:flex;flex-direction:column;background:#0d1226}
.m3[data-m3=slunecni-soustava] .m3-scena canvas{flex:1 1 0;height:0;min-height:0}
.m3 .ss-meritko{flex:none;margin:0;padding:.25rem .6rem;border-top:3px solid #2b2a26;background:#ffe066;color:#2b2a26;font-size:.85rem;line-height:1.2;font-weight:700;text-align:center}
.m3 .ss-cas{position:absolute;left:8px;top:8px;margin:0;padding:.1rem .5rem;border-radius:8px;background:#fff;color:#2b2a26;font-size:.9rem;line-height:1.3;font-weight:700;pointer-events:none}
.m3 .ss-text{color:#2b2a26}
.m3 .ss-cisla .m3-jmeno{padding:0;border-radius:50%}
.m3 .ss-cisla .m3-jmeno i{display:none}
@media(max-width:640px){.m3 .ss-meritko{font-size:.88rem;padding:.2rem .4rem;min-height:2.4em;display:grid;place-items:center}.m3[data-m3=slunecni-soustava] .m3-varianta{gap:.25rem}.m3[data-m3=slunecni-soustava] .m3-varianta button{padding:.3rem .4rem;font-size:.9rem}}
</style>`,
	dily: [
		dil('merkur', 'Merkur', 'kamenná', '#c3c0ba', [O, V, Z], 'Nejmenší planeta. Je plná kráterů, má jen velmi řídkou atmosféru a nemá žádný měsíc.'),
		dil('venuse', 'Venuše', 'kamenná', '#f0d58c', [O, V, Z], 'Má nejhustší atmosféru ze všech planet. Kvůli skleníkovému efektu je na povrchu asi 460 °C.'),
		dil('zeme', 'Země', 'kamenná', '#74b9f5', [O, V, Z], 'Jediná planeta s podmínkami pro život. Díky otáčení kolem osy se na ní střídá den a noc.'),
		dil('mars', 'Mars', 'kamenná', '#f08c5a', [O, V, Z], 'Rudá planeta. Barvu jí dávají horniny s oxidem železa.'),
		dil('jupiter', 'Jupiter', 'plynná', '#e8b98c', [O, D, V, Z], 'Největší planeta. V jeho atmosféře zuří obří bouře, Velká rudá skvrna.'),
		dil('saturn', 'Saturn', 'plynná', '#ecd08a', [O, D, V, Z], 'Má nažloutlou barvu a výrazné prstence z ledu, prachu a kamení.'),
		dil('uran', 'Uran', 'plynná', '#8fe0e0', [O, D, V, Z], 'Modrozelený ledový obr se slabšími prstenci. Jako jediná planeta má osu otáčení naležato.'),
		dil('neptun', 'Neptun', 'plynná', '#8ea8ff', [O, D, V, Z], 'Také ledový obr. V jeho atmosféře je extrémně silné proudění.'),
		dil('slunce', 'Slunce', 'hvězda', '#ffd43b', [O, V], 'Žhavá koule plazmatu ve středu sluneční soustavy. V jejím gravitačním poli se pohybují planety.'),
		dil('pas', 'Pás planetek', 'mezi Marsem a Jupiterem', '#cbb79a', [O], 'Planetky jsou drobná kamenná a kovová tělesa. Většina jich obíhá v hlavním pásu mezi Marsem a Jupiterem.'),
		dil('stred', 'Slunce a kamenné planety', 'do 2 AU', '#ffe08a', [D], 'Merkur, Venuše, Země a Mars jsou namačkané u Slunce. Země je od něj asi 150 milionů km, tomu říkáme astronomická jednotka (AU).'),
	],
	kroky: [
		krok(O, 'obeh', 'Osm planet', [...KAMENNE, ...PLYNNE], 'Kolem Slunce obíhá osm planet. Číslo u planety říká, kolikátá je od Slunce.'),
		krok(O, 'obeh', 'Čím dál, tím déle', ['merkur', 'neptun'], 'Merkur oběhne Slunce za 88 dní, Neptun za 165 let. Čím dál je planeta od Slunce, tím déle jí oběh trvá.'),
		krok(O, 'elipsa', 'Dráha je elipsa', ['merkur'], 'Planety obíhají po elipsách. V přísluní je Merkur ke Slunci nejblíž a letí nejrychleji. V odsluní je nejdál a letí nejpomaleji.'),
		krok(D, 'dalky', 'Skutečné vzdálenosti', ['stred', 'neptun'], 'Kamenné planety jsou blízko u Slunce. Plynné planety jsou mnohem dál, Neptun asi 30krát dál než Země.'),
		krok(V, 'velikosti', 'Skutečné velikosti', ['merkur', 'jupiter'], 'Jupiter je největší planeta, Merkur nejmenší. Venuše je téměř stejně velká jako Země. Proti Slunci jsou všechny planety malé.'),
		krok(Z, 'zblizka', 'Kamenné planety', KAMENNE, 'Merkur, Venuše, Země a Mars mají pevný povrch. Na řezu je to tmavá vrstva na okraji.', true),
		krok(Z, 'zblizka', 'Plynné planety', PLYNNE, 'Jupiter, Saturn, Uran a Neptun nemají pevný povrch. Jsou složené hlavně z vodíku a helia, stejně jako Slunce.', true),
	],
	pohled: { slozeny: [0, 42], rozlozeny: [0, 42] },
	nahrada,
};
