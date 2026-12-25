// Ucho: texty a kroky. Bez three.js.
// Texty vycházejí jen z výkladu stránky Vnímání zvuku, hlasitost zvuku (8. ročník).
import { nahrada } from './nahrada.js';
import { CIL } from './tvar.js';

const CELE = ['cele'];
const dil = (id, nazev, pohyb, barva, veta, navic = {}) => ({ id, nazev, pohyb, barva, veta, rozlozeni: CIL[id], ...navic });
const krok = (varianta, nazev, dily, veta, navic = {}) => ({ varianta, nazev, dily, veta, rez: true, ...navic });

export const popis = {
	id: 'ucho',
	nadpis: 'Cesta zvuku uchem',
	uvod: 'Pusť zvuk a sleduj, jak kmity postupují od ušního boltce až k nervu. Změň hlasitost a porovnej, jak moc se bubínek hýbe.',
	zjednoduseni: 'Kmity jsou v modelu zvětšené a zpomalené, jinak by nebyly vidět. Bubínek, kůstky a hlemýžď jsou proti boltci větší než ve skutečnosti. Modré tečky ukazují vzduch, jeho zhuštěná místa jsou ve skutečnosti mnohem dál od sebe. Vláskové buňky jsou ve skutečnosti drobounké a je jich mnohem víc. Oranžové kroužky na nervu znázorňují signál.',
	popisObrazu: 'Trojrozměrný model ucha v řezu: boltec, zvukovod, bubínek, kladívko, kovadlinka, třmínek, pružné okénko, hlemýžď s kapalinou, vláskové buňky a sluchový nerv.',
	nazevVariant: 'Co chceš vidět',
	varianty: [{ id: 'cele', nazev: 'Celé ucho' }, { id: 'zblizka', nazev: 'Kůstky a hlemýžď zblízka' }],
	vychoziVarianta: 'cele',
	rezNaZacatku: true, lupaDole: true,
	textChodu: ['▶ Pustit zvuk', '■ Vypnout zvuk'],
	panel: '<style>@media(max-width:999px){[data-m3=ucho] .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}[data-m3=ucho] .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}[data-m3=ucho] .m3-varianta{order:-4}[data-m3=ucho] .m3-scena{order:-3;flex-basis:calc(100% - 6px);box-sizing:content-box}[data-m3=ucho] .m3-ovladani{display:contents}[data-m3=ucho] .m3-posuv{flex:0 0 100%;order:-2}[data-m3=ucho] .m3-hlas{order:-1}}@media(max-width:640px){[data-m3=ucho] .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}[data-m3=ucho] .m3-ovladani>*{order:3}[data-m3=ucho] .m3-posuv{order:-2}[data-m3=ucho] .m3-hlas{order:-1}}@media(max-width:999px) and (max-height:500px),(min-width:1000px) and (max-width:1129px),(min-width:1130px) and (max-width:1279px) and (max-height:799px),(min-width:1000px) and (max-height:700px){[data-m3=ucho] .m3-jmeno i{display:none}[data-m3=ucho] .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}@media(max-width:340px){[data-m3=ucho] .m3-jmeno:nth-child(9){margin-top:-5px}[data-m3=ucho] .m3-posuv{gap:.3rem}[data-m3=ucho] .m3-posuv button{padding:.3rem .2rem}[data-m3=ucho] .m3-dily{grid-template-columns:1fr}}</style><div class="m3-volba m3-hlas" role="group" aria-label="Hlasitost"><span>Hlasitost:</span><button type="button" data-hlas="0" aria-pressed="false">Tichý</button><button type="button" data-hlas="1" aria-pressed="true">Střední</button><button type="button" data-hlas="2" aria-pressed="false">Hlasitý</button></div>',
	dily: [
		dil('boltec', 'Ušní boltec', 'zachytí zvuk', '#eeb79b', 'Zachytí zvuk z okolí a nasměruje ho do zvukovodu.', { varianty: CELE }),
		dil('zvukovod', 'Zvukovod', 'vede zvuk', '#d98f6f', 'Vede zvuk dál k bubínku. Kmitá v něm vzduch.', { varianty: CELE }),
		dil('bubinek', 'Ušní bubínek', 'kmitá', '#aebccb', 'Rozkmitá ho dopad zvukové vlny. Pohne se nanejvýš asi o 1 mm, většinou mnohem méně.', { odkryj: ['zvukovod', 'boltec'], stitek: 'dole', stitekPosun: [-0.15, 0, 0] }),
		dil('kladivko', 'Kladívko', 'kůstka', '#f5e6bd', 'První ze tří kůstek. Je spojené s bubínkem a předává kmity kovadlince.', { odkryj: ['zvukovod', 'boltec'] }),
		dil('kovadlinka', 'Kovadlinka', 'kůstka', '#e3bf7c', 'Prostřední kůstka. Předává kmity od kladívka třmínku.', { stitek: 'dole', stitekPosun: [0.5, 0, 0] }),
		dil('trminek', 'Třmínek', 'kůstka', '#c98f4a', 'Poslední ze tří kůstek. Předává kmity pružnému okénku.'),
		dil('okenko', 'Pružné okénko', 'pružné', '#a978e8', 'Přes něj jdou kmity od třmínku do vnitřního ucha.', { odkryj: ['hlemyzd'], stitek: 'dole' }),
		dil('hlemyzd', 'Hlemýžď', 's kapalinou', '#9a8ad6', 'Uvnitř je kapalina a v ní vláskové buňky.', { stitek: 'dole' }),
		dil('kapalina', 'Kapalina', 'kmitá', '#6cc0f2', 'Kmity se do ní přenesou přes pružné okénko. Kapalina pak rozkmitá vlásky buněk.', { odkryj: ['hlemyzd'], stitek: 'dole' }),
		dil('bunky', 'Vláskové buňky', 'velmi jemné', '#f0719a', 'Kapalina je rozkmitá a ony vyšlou nervový signál. Když se poškodí, už se neobnoví.', { odkryj: ['hlemyzd'], stitek: 'dole' }),
		dil('nerv', 'Sluchový nerv', 'vede signál', '#f5c542', 'Pošle signál do mozku, který ho vnímá jako zvuk.', { stitek: 'dole' }),
	],
	kroky: [
		krok('cele', 'Boltec', ['boltec', 'zvukovod'], 'Ušní boltec zachytí zvuk a nasměruje ho do zvukovodu. Ten ho vede dál k bubínku.', { znovu: true }),
		krok('zblizka', 'Bubínek', ['bubinek'], 'Dopadem zvukové vlny se rozkmitá ušní bubínek.'),
		krok('zblizka', 'Kůstky', ['kladivko', 'kovadlinka', 'trminek'], 'Kladívko je spojené s bubínkem. Kmity předá kovadlince a ta třmínku.'),
		krok('zblizka', 'Kapalina', ['okenko', 'kapalina'], 'Třmínek přenese kmity přes pružné okénko do kapaliny v hlemýždi.'),
		krok('zblizka', 'Buňky', ['bunky'], 'Kapalina rozkmitá vlásky. Vláskové buňky pak vyšlou nervový signál.'),
		krok('zblizka', 'Nerv', ['nerv'], 'Sluchový nerv pošle signál do mozku. Teprve mozek ho vnímá jako zvuk.'),
		krok('zblizka', 'Hlasitěji', ['bubinek', 'kladivko', 'kovadlinka', 'trminek'], 'Hlasitější zvuk rozkmitá bubínek víc. Větší výchylku mají i kůstky a kapalina.', { hlas: 2 }),
	],
	pohled: { slozeny: [-24, 14], rozlozeny: [-20, 10] },
	nahrada,
};
