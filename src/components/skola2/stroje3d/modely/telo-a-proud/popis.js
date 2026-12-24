// Cesta proudu tělem: texty, díly a kroky. Bez three.js.
// Opora: výklad 9. r. Účinky proudu na organismus, bezpečnost (slug ucinky-proudu-bezpecnost); jistič a cesta z ruky do nohou i 8. r. (ucinky-proudu-a-bezpecnost).
import { nahrada } from './nahrada.js';
import { USEKY } from './dej.js';

const TELO = ['ruka', 'hlava'], POMOC = ['pomoc'];
const dil = (varianty, id, nazev, pohyb, barva, veta) => ({ id, nazev, pohyb, barva, veta, varianty, rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (varianta, nazev, dily, veta, navic) => ({ varianta, nazev, dily, veta, rez: false, ...navic });
const doba = (i, trvani) => ({ faze: USEKY[i], stoj: USEKY[i][1] - 0.001, trvani });

export const popis = {
	id: 'telo-a-proud',
	nadpis: 'Cesta proudu tělem ve 3D',
	uvod: 'Podívej se, kudy proud tělem prochází a proč je to nebezpečné. Pak si projdi první pomoc.',
	zjednoduseni: '<strong>Účinky proudu nikdy nezkoušej na sobě ani na druhých.</strong> Zásuvka je nebezpečná vždycky, ať jsi suchý, nebo mokrý. Model je zjednodušený: postava je jen náznak, srdce, mozek, svaly a nervy jsou nakreslené zhruba. Fialové šipky ukazují jen cestu proudu, ne jeho velikost. Střídavý proud svůj směr pořád mění, cesta je ale stejná. Žlutá záře kolem drátu je jen pomůcka, ve skutečnosti na pohled nepoznáš, jestli je drát pod napětím. Děj první pomoci je zkrácený, na 155 volej hned. <strong>U vysokého napětí se vůbec nepřibližuj.</strong>',
	popisObrazu: 'Trojrozměrný model. Průhledná postava se srdcem, mozkem, svaly a nervy a s vyznačenou cestou proudu. V části První pomoc místnost s jističem, ležícím zraněným, zachráncem a dospělým.',
	nazevVariant: 'Ukaž',
	varianty: [
		{ id: 'ruka', nazev: 'Levá ruka' },
		{ id: 'hlava', nazev: 'Hlava', dily: { cesta: { veta: 'Proud tu jde hlavou přes mozek a trupem do nohou. I tahle cesta je nebezpečná.' } } },
		{ id: 'pomoc', nazev: 'První pomoc' },
	],
	vychoziVarianta: 'ruka',
	bez: ['rez', 'rozlozeni'],
	textChodu: ['▶ Přehrát', '■ Zastavit'],
	vyzva: ['Klepni na Přehrát', 'Nebo klepni na díl v modelu či v seznamu.'],
	nazevDilu: 'Co v modelu vidíš',
	panel: '<style>[data-m3=telo-a-proud] .m3-popisky .tp-155{font-size:1.5rem;color:#fff!important;background:#c92a2a;padding:0 .6rem}</style>',
	dily: [
		dil(TELO, 'cesta', 'Cesta proudu', 'kudy proud jde', '#845ef7', 'Proud tu jde levou rukou přes hrudník a srdce do nohou. To je nejnebezpečnější cesta.'),
		dil(TELO, 'srdce', 'Srdce', 'pumpuje krev', '#e03131', 'Od zhruba 30 mA při delším průchodu roste riziko, že se roztřese a přestane pravidelně pumpovat.'),
		dil(TELO, 'mozek', 'Mozek', 'leží v hlavě', '#f29cb7', 'Do mozku vede cesta proudu přes hlavu. Také je nebezpečná.'),
		dil(TELO, 'svaly', 'Svaly', 'proud je stáhne', '#e8875f', 'Proud v nich vyvolá křeč. Člověk se pak nemůže sám pustit.'),
		dil(TELO, 'nervy', 'Nervy', 'proud jim škodí', '#ffd43b', 'Proud je může poškodit.'),
		dil(TELO, 'telo', 'Tělo a kůže', 'vede proud', '#cfe3ee', 'Suchá kůže a suchá obuv mají velký odpor, asi 150 000 Ω, vlhká kůže jen asi 2 000 Ω. Spoléhat se na sucho ale nejde.'),
		dil(POMOC, 'jistic', 'Jistič', 'vypíná proud', '#f8f9fa', 'Proud vypneš jističem, vypínačem nebo pojistkami. To je první, co uděláš.'),
		dil(POMOC, 'zraneny', 'Zraněný', 'nedotýkej se ho', '#9775fa', 'Dokud není proud vypnutý, nedotýkej se ho ani jeho oděvu.'),
		dil(POMOC, 'zachrance', 'Zachránce', 'to jsi ty', '#4dabf7', 'Nejdřív myslí na vlastní bezpečí. Pak vypne proud a volá pomoc.'),
		dil(POMOC, 'telefon', 'Telefon', 'volej 155', '#ced4da', 'Zapni hlasitý odposlech, ať máš volné ruce.'),
		dil(POMOC, 'dospely', 'Dospělý', 'přivolej ho', '#69b578', 'Přivolej ho, když proud vypnout nejde.'),
		dil(POMOC, 'tyc', 'Suchá tyč', 'nevodivá', '#c49a6c', 'Dřevěná nebo plastová. Dospělý s ní může odsunout drát, nikdy ne zraněného. Ty ji neber.'),
		dil(POMOC, 'drat', 'Drát', 'nesahej na něj', '#ff922b', 'Drát může být pod napětím. Nesahej na něj.'),
	],
	kroky: [
		krok('ruka', 'Přes levou ruku', ['cesta', 'srdce'], 'Lidské tělo vede proud. Nejnebezpečnější je cesta přes levou ruku do srdce.'),
		krok('ruka', 'Srdce', ['srdce'], 'Od zhruba 30 mA při delším průchodu roste riziko, že se srdce roztřese a přestane pravidelně pumpovat. Říkáme tomu fibrilace.'),
		krok('ruka', 'Křeč svalů', ['svaly'], 'Přibližně při 5 až 15 mA přijde křeč svalů a člověk se nemůže sám pustit. Čím déle proud prochází, tím víc škodí.'),
		krok('hlava', 'Přes hlavu', ['cesta', 'mozek'], 'Nebezpečná je i cesta přes hlavu do mozku.'),
		krok('pomoc', 'Vypni proud', ['jistic', 'zachrance'], 'Nejdřív vypni proud vypínačem, jističem nebo pojistkami. Zraněného ani jeho oděvu se nedotýkej.', doba(0, 3.8)),
		krok('pomoc', 'Nejde to vypnout?', ['dospely', 'tyc', 'drat'], 'Jiný případ: proud vypnout nejde a drát je pořád pod napětím. Přivolej dospělého a zůstaň stranou. Jen dospělý může odsunout drát suchou nevodivou tyčí, nikdy ne zraněného. U vysokého napětí se nepřibližuje nikdo.', doba(1, 3.8)),
		krok('pomoc', 'Volej 155', ['telefon', 'zachrance'], 'Volej hned, i když proud vypnout nejde. Zapni hlasitý odposlech, nebo pošli volat někoho jiného.', doba(2, 2)),
		krok('pomoc', 'Stlačuj hrudník', ['zachrance', 'zraneny'], 'Zraněný nedýchá normálně? Až nehrozí zásah proudem, začni stlačovat hrudník. Puls nehledej. Operátor tě povede.', doba(3, 4.6)),
	],
	pohled: { slozeny: [-8, 6], rozlozeny: [-8, 6] },
	nahrada,
};
