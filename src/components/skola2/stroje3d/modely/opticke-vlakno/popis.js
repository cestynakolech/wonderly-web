// Lom ve skle a optické vlákno: texty a kroky. Bez three.js.
// Texty vycházejí jen ze stránky Lom světla, 7. ročník (výklad, obrázky, kvíz, simulace).
import { nahrada } from './nahrada.js';
import { panel } from './panel.js';

const S = ['dovnitr', 'ven'], V = ['vlakno'], N = [0, 0, 0];
const dil = (id, nazev, pohyb, barva, varianty, veta, stitek = 'nahore') => ({ id, nazev, pohyb, barva, varianty, veta, rozlozeni: N, stitek }); // svítilnu odsouvá model.js ve směru paprsku
const krok = (varianta, nastav, nazev, dily, veta) => ({ varianta, nastav, nazev, dily, veta }); // nastav = úhel dopadu α, u vlákna ohyb

export const popis = {
	id: 'opticke-vlakno',
	nadpis: 'Lom ve skle a optické vlákno ve 3D',
	uvod: 'Vyber, kudy jde světlo, a posuvníkem měň úhel dopadu. Najdi mezní úhel. Potom ohni optické vlákno a sleduj, kudy světlo projde.',
	zjednoduseni: 'Žluté kuličky ukazují pohyb světla mnohokrát zpomaleně. Ve skle letí světlo pomaleji, proto jsou tam blíž u sebe. Kulatou stěnou skla prochází paprsek kolmo, a proto se na ní neláme. Model počítá se sklem s indexem lomu 1,5 a úhly zaokrouhluje na celé stupně. I při lomu se malá část světla odrazí, tenhle slabý odraz model nekreslí. Vlákno je nakreslené mnohem tlustší, než doopravdy je.',
	popisObrazu: 'Trojrozměrný model lomu světla na rozhraní skla a vzduchu. Dá se přepnout na ohebné optické vlákno, ve kterém se paprsek opakovaně úplně odráží.',
	nazevVariant: 'Kudy jde světlo',
	varianty: [{ id: 'dovnitr', nazev: 'Vzduch → sklo' }, { id: 'ven', nazev: 'Sklo → vzduch' }, { id: 'vlakno', nazev: 'Optické vlákno' }],
	vychoziVarianta: 'dovnitr',
	bez: ['rez'], // rozložit jde jen vlákno se svítilnou, u jednoho kusu skla posuvník schová panel.js
	textChodu: ['▶ Ukázat pohyb světla', '■ Zastavit pohyb'],
	// do 999 px: posuvník rozložení hned pod obrazem, aby byl při tažení vidět model; pod ním karta a teprve potom ostatní tlačítka
	panel: panel() + '<style>@media(max-width:999px){[data-m3=opticke-vlakno] .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}[data-m3=opticke-vlakno] .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}[data-m3=opticke-vlakno] .m3-varianta{order:-3}[data-m3=opticke-vlakno] .m3-scena{order:-2;flex-basis:calc(100% - 6px);box-sizing:content-box}[data-m3=opticke-vlakno] .m3-ovladani{display:contents}[data-m3=opticke-vlakno] .m3-posuv{flex:0 0 100%;order:-1}}@media(max-width:640px){[data-m3=opticke-vlakno] .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}[data-m3=opticke-vlakno] .m3-ovladani>*{order:3}[data-m3=opticke-vlakno] .m3-posuv{order:-1}}@media(max-width:340px){[data-m3=opticke-vlakno] .m3-posuv{gap:.3rem}[data-m3=opticke-vlakno] .m3-posuv button{padding:.3rem .2rem}[data-m3=opticke-vlakno] .m3-dily{grid-template-columns:1fr}}</style>',
	dily: [
		dil('svitilna', 'Svítilna', 'zdroj světla', '#ffd43b', S, 'Posílá úzký paprsek vždy do stejného místa na rozhraní. Posuvníkem měníš, pod jakým úhlem tam dopadne.'),
		dil('dopadajici', 'Dopadající paprsek', 'úhel dopadu α', '#b197fc', S, 'Letí k rozhraní skla a vzduchu. Úhel dopadu α měříme od kolmice dopadu.'),
		dil('dalsi', 'Paprsek po dopadu', 'úhel lomu β', '#ffa94d', S, 'Když projde rozhraním, láme se a svírá s kolmicí úhel lomu β. Při úplném odrazu se vrací do skla.'),
		dil('sklo', 'Sklo', 'opticky hustší', '#66d9e8', S, 'Světlo v něm letí asi 200 000 km/s. Ve vzduchu letí rychleji, asi 300 000 km/s.'),
		dil('rozhrani', 'Rozhraní', 'sklo a vzduch', '#3bc9db', S, 'Tady se stýkají dvě prostředí s různými optickými vlastnostmi. Světlo tu mění rychlost, a proto se láme.'),
		dil('kolmice', 'Kolmice dopadu', 'pomyslná čára', '#ced4da', S, 'Je kolmá na rozhraní. Měříme od ní úhel dopadu i úhel lomu.'),
		dil('deska', 'Deska se stupnicí', 'dílek 10°', '#ffe8cc', S, 'Pomáhá odhadnout úhly. Stupnice začíná u kolmice, jeden dílek je 10°.'),
		dil('svitilna2', 'Svítilna', 'zdroj světla', '#ffd43b', V, 'Svítí na konec vlákna. Při vstupu do skla se paprsek láme ke kolmici.', 'dole'),
		dil('vlakno', 'Optické vlákno', 'sklo', '#66d9e8', V, 'Tenký skleněný vodič světla. Sklo je opticky hustší než vzduch okolo, proto v něm může nastat úplný odraz.'),
		dil('paprsek', 'Paprsek', 've vlákně', '#ffa94d', V, 'Od stěny ke stěně letí rovně. Druhým koncem vyjde ven a láme se od kolmice.'),
		dil('odrazy', 'Místa odrazu', 'úplný odraz', '#b197fc', V, 'Paprsek tu dopadá na stěnu pod větším úhlem, než je mezní úhel. Proto se celý odrazí zpět do skla.'),
	],
	kroky: [
		krok('dovnitr', 0, 'Kolmý dopad', ['dopadajici', 'dalsi'], 'Paprsek dopadá na sklo přesně po kolmici. Zpomalí, ale vůbec se neláme.'),
		krok('dovnitr', 50, 'Lom ke kolmici', ['dopadajici', 'dalsi'], 'Ze vzduchu do skla se paprsek láme ke kolmici. Úhel lomu β je menší než úhel dopadu α.'),
		krok('ven', 30, 'Lom od kolmice', ['dopadajici', 'dalsi'], 'Ze skla do vzduchu se paprsek láme od kolmice. Úhel lomu β je větší než úhel dopadu α.'),
		krok('ven', 42, 'Mezní úhel', ['dopadajici', 'dalsi'], 'Mezní úhel je těsně pod 42°. Úhel lomu je při něm 90° a paprsek běží podél rozhraní.'),
		krok('ven', 56, 'Úplný odraz', ['dopadajici', 'dalsi'], 'Úhel dopadu je větší než mezní. Paprsek se už ven nezlomí a celý se odrazí zpět do skla.'),
		krok('vlakno', 60, 'Cesta vláknem', ['paprsek', 'odrazy'], 'Paprsek dopadá na stěnu pokaždé pod větším úhlem, než je mezní. Proto se vždy úplně odrazí.'),
		krok('vlakno', 180, 'Ohnuté vlákno', ['paprsek', 'odrazy'], 'Vlákno je ohnuté zpátky. Úhel dopadu na stěnu je i tady větší než mezní. Světlo dojde až na konec.'),
	],
	pohled: { slozeny: [-18, 13], rozlozeny: [-18, 13] },
	nahrada,
};
