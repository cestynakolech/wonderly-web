// Kuličková dráha: texty a kroky. Bez three.js, aby šly použít i při sestavení stránky.
// Výchozí nastavení patří podtématu Pohybová a polohová energie tělesa, `zachovani` podtématu Zákon zachování mechanické energie. Texty vycházejí jen z jejich výkladu.
import { popisGalileo } from './galileo-popis.js';
import { nahrada } from './nahrada.js';
import { dej, fazeKdy, KLID, KONEC } from './draha.js';

export const BARVY = { ep: '#1971c2', ek: '#e8590c', epr: '#2b8a3e', q: '#c92a2a' };
/** Číslo a jednotka zůstanou na jednom řádku. */
const spoj = (t) => t.replace(/(\d) (J|m|kg)(?![\p{L}])/gu, '$1\u00a0$2').replace(/ ([·=]) (?=\d)/g, '\u00a0$1\u00a0');
/** O kolik se díl při rozložení posune: dráha klesne, pružina se zvedne, kulička a výšky zůstanou, takže energie na panelu platí i potom. */
export const DOLU = -1;
const ROZLOZENI = { draha: [0, DOLU, 0], pruzina: [2.4, 1, 0], meritko: [3.1, 0, 0], start: [-0.7, DOLU, 0], hrbol: [0, DOLU, 0], cil: [0.7, DOLU, 0] };
const dil = (id, nazev, pohyb, barva, veta) => ({ id, nazev, pohyb, barva, veta: spoj(veta), rozlozeni: ROZLOZENI[id] ?? [0, 0, 0], stitek: ROZLOZENI[id]?.[1] < 0 ? 'dole' : 'nahore', ...({ meritko: { stitekPosun: [0, 0.35, 0] }, pruzina: { stitekPosun: [0, -0.25, 0] } })[id] });
/** Krok: nastav = co se před ním nastaví, od a stoj = fáze děje; doba odpovídá skutečnému času jízdy (kromě výjimky `trvani`). */
const krok = (varianta, nazev, dily, nastav, od, stoj, veta, navic) => ({ varianta, nazev, dily, nastav, faze: [od, Math.max(stoj, od + 0.002)], stoj, veta: spoj(veta), ...navic });

const STYL = `.m3 .kd-energie{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.25rem .6rem .35rem}
.m3 .kd-cisla{display:grid;grid-template-columns:repeat(4,1fr);gap:0 .3rem;text-align:center;font-size:.95rem;line-height:1.15;font-weight:700}
.m3 .kd-cisla span{white-space:nowrap}.m3 .kd-cisla b{display:block;font-size:1.15em}
.m3 .kd-pruh{display:flex;height:16px;margin-top:.2rem;border:2px solid #2b2a26;border-radius:6px;overflow:hidden;background:#f1f3f5}
.m3 .kd-pruh i{flex:none;width:0;height:100%}
.m3 .kd-volby{display:flex;flex-wrap:wrap;gap:.4rem 1.2rem}
.m3[data-m3^=kulickova-draha] .m3-lupa{top:auto;bottom:8px}
@media(min-width:1000px){.m3 .kd-energie,.m3 .kd-volby{grid-column:1/3}}
@media(max-width:640px){.m3 .kd-energie{padding:.15rem .4rem .3rem}.m3 .kd-cisla{font-size:.85rem}.m3[data-m3^=kulickova-draha] .m3-scena{height:clamp(220px,36vh,300px)}.m3[data-m3$=draha--zachovani] .m3-scena{height:clamp(215px,33vh,300px)}.m3[data-m3^=kulickova-draha] .m3-postup ol{flex-basis:205px}.m3 .kd-pruh{height:14px}.m3 .kd-volby{gap:.4rem .6rem}.m3 [data-kd-volba=h]>span,.m3 [data-kd-volba=m]>span{display:none}}
@media(max-width:999px){.m3[data-m3^=kulickova-draha] .m3-varianta{order:-5}.m3[data-m3^=kulickova-draha] .m3-scena{order:-4}.m3[data-m3^=kulickova-draha] .m3-ovladani{order:-3}.m3[data-m3^=kulickova-draha] .m3-posuv{order:-3}.m3[data-m3^=kulickova-draha] .kd-volby{order:-2}.m3[data-m3^=kulickova-draha] .kd-energie{order:-1}}
@media(max-width:640px){.m3[data-m3^=kulickova-draha] .m3-hlavni{grid-template-columns:auto minmax(0,1fr);gap:.3rem}.m3[data-m3^=kulickova-draha] .m3-sila{font-size:.75rem;line-height:1.05;padding:0 .25rem}.m3[data-m3^=kulickova-draha] .m3-hlavni>*,.m3[data-m3^=kulickova-draha] .m3-posuv{grid-column:1/-1}.m3[data-m3^=kulickova-draha] .m3-ovladani,.m3[data-m3^=kulickova-draha] .kd-volby{display:contents}.m3[data-m3^=kulickova-draha] .m3-posuv{order:-4}.m3[data-m3^=kulickova-draha] .m3-ovladani>button{order:-3;justify-self:start}.m3[data-m3^=kulickova-draha] .m3-volba{order:-1;grid-column:1/-1}.m3[data-m3^=kulickova-draha] .m3-varianta{order:-5}.m3[data-m3^=kulickova-draha] [data-kd-volba=m]{order:-2;grid-column:2}.m3[data-m3^=kulickova-draha] .kd-energie{order:0}.m3[data-m3^=kulickova-draha][data-m3] .m3-hlavni .m3-ovladani>button~button{order:3}}
@media(max-width:999px) and (max-height:500px){.m3[data-m3^=kulickova-draha] .m3-jmeno i{display:none}.m3[data-m3^=kulickova-draha] .m3-popisky .m3-jmeno{padding:0;border-radius:50%}.m3[data-m3^=kulickova-draha] .m3-sila{font-size:.75rem;line-height:1.05;padding:0 .25rem}}`;
const cislo = (id, nazev) => `<span style="color:${BARVY[id] ?? '#2b2a26'}">${nazev}<b data-kd="${id}">0 J</b></span>`;
const volba = (pole, nazev, moznosti) => `<div class="m3-volba" role="group" aria-label="${nazev}" data-kd-volba="${pole}"><span>${nazev}:</span>${moznosti.map(([h, t]) => `<button type="button" data-kd-${pole}="${h}" aria-pressed="false">${t}</button>`).join('')}</div>`;
const panel = (cisla, volby) => `<div class="kd-energie"><style>${STYL}</style><div class="kd-cisla">${cisla.map((c) => cislo(...c)).join('')}</div><div class="kd-pruh" aria-hidden="true">${cisla.slice(0, 3).map(([id]) => `<i data-kd-pruh="${id}" style="background:${BARVY[id]}"></i>`).join('')}</div></div><div class="kd-volby">${volby}</div>`;

const zVysky = (h, m) => ({ draha: 'kopec', z: 'vyska', h, m }), zPruziny = (e, m) => ({ draha: 'kopec', z: 'pruzina', e, m });
const DOLE = 0.25; // kde se dole zastavit: na rovině těsně pod kopcem
const doleFaze = (h) => fazeKdy({ draha: 'kopec', m: 1, E: 10 * h }, (s) => s.x >= DOLE);
const Z = { draha: 'kopce', m: 1, E: 10 }, T = { ...Z, treni: true };
const f46 = fazeKdy(Z, (s) => s.Ep <= 6), fDole = fazeKdy(Z, (s) => s.x >= -3.6), fKopec = fazeKdy(Z, (s) => s.x >= 0);
const fNiz = fazeKdy(T, (s) => s.smer < 0) - 1e-6;

export const NASTAVENI = {
	energie: {
		nadpis: 'Kulička, výška a pružina',
		uvod: 'Vyber výšku, hmotnost nebo stlačení pružiny a sleduj, kolik energie kulička má.',
		zjednoduseni: 'Model je zjednodušený: tření a odpor vzduchu neukazuje. Kulička je nakreslená větší a jede zpomaleně. Těžší kulička je stejně velká, jen z jiného materiálu. Výšku měříme od nejnižšího místa dráhy a g = 10 N/kg. Modrá šipka ukazuje výšku, oranžová rychlost. Čím je oranžová šipka delší, tím je kulička rychlejší.',
		popisObrazu: 'Trojrozměrný model: vlevo kopec s kuličkou, vpravo rovina, na jejím konci pružina a měřítko výšky v metrech.',
		vyzva: ['Vyzkoušej to', 'Vyber výšku a hmotnost a pusť kuličku. Nebo přepni na pružinu a vystřel ji nahoru.'],
		nazevVariant: 'Kulička získá energii',
		varianty: [
			{ id: 'vyska', nazev: 'Ve výšce' },
			{ id: 'pruzina', nazev: 'Od pružiny' },
		],
		vychoziVarianta: 'vyska',
		vychoziNastaveni: { ...zVysky(3, 1), e: 20 },
		plny: 80,
		panel: panel([['ep', 'polohová'], ['ek', 'pohybová'], ['epr', 'v pružině'], ['celkem', 'celkem']],
			volba('h', 'Výška', [1, 2, 3, 4].map((h) => [h, h + ' m'])) + volba('e', 'Stlačení', [[20, 'menší'], [40, 'větší']]) + volba('m', 'Hmotnost', [[1, '1 kg'], [2, '2 kg']])),
		dily: [
			dil('kulicka', 'Kulička', 'valí se', '#9775fa', 'Ve výšce má polohovou energii, za jízdy pohybovou. Těžší kulička má ve stejné výšce víc energie.'),
			dil('draha', 'Dráha', 'stojí', '#d9a066', 'Kulička po ní jede dolů a zase nahoru.'),
			dil('pruzina', 'Pružina', 'stlačuje se', '#51cf66', 'Stlačená pružina má polohovou energii pružnosti. Když ji uvolníme, vystřelí kuličku jako v pinballu.'),
			dil('meritko', 'Měřítko výšky', 'stojí', '#74c0fc', 'Ukazuje výšku kuličky nad nejnižším místem dráhy v metrech.'),
		],
		kroky: [
			krok('vyska', 'Ve výšce', ['kulicka', 'meritko'], zVysky(2, 1), 0, 0, 'Kulička stojí, a přece má polohovou energii. Hmotnost je 1 kg, výška 2 m: 1 · 10 · 2 = 20 J.'),
			krok('vyska', 'Větší výška', ['kulicka', 'meritko'], zVysky(4, 1), 0, 0, 'Výška je dvakrát větší, polohová energie také: 1 · 10 · 4 = 40 J.'),
			krok('vyska', 'Větší hmotnost', ['kulicka'], zVysky(2, 2), 0, 0, 'Kulička je zase ve výšce 2 m, ale má 2 kg. Polohová energie je 2 · 10 · 2 = 40 J.'),
			krok('vyska', 'Dole', ['kulicka'], zVysky(1, 1), 0, doleFaze(1), 'Kulička sjela z výšky 1 m. Dole je výška nulová a všech 10 J je pohybová energie.', { sipky: [1] }),
			krok('vyska', 'Dvakrát rychlejší', ['kulicka'], zVysky(4, 1), 0, doleFaze(4), 'Z výšky 4 m je dole dvakrát rychlejší než z 1 m. Pohybová energie je 2 · 2 = 4krát větší: 40 J.', { sipky: [4, 1] }),
			krok('pruzina', 'Pružina', ['pruzina', 'kulicka'], zPruziny(20, 1), 0, 0.5, 'Práce vykonaná při stlačení se uložila v pružině: 20 J. Pak vystřelila kuličku do výšky 2 m.'),
			krok('pruzina', 'Větší stlačení', ['pruzina', 'kulicka'], zPruziny(40, 1), 0, 0.5, 'Pružina je stlačená víc a má 40 J. Stejná kulička vystoupala do výšky 4 m.'),
		],
		pohled: { slozeny: [-10, 13], rozlozeny: [-10, 13] },
	},
	zachovani: {
		nadpis: 'Kulička na dráze',
		uvod: 'Pusť kuličku a sleduj součet energií. Pak zapni tření a uvidíš, co se změní.',
		zjednoduseni: 'Model je zjednodušený: kulička je nakreslená větší a jede zpomaleně, jen v posledním kroku zrychleně. Energie je zaokrouhlená na celé jouly. U tření ukazujeme jen energii, která přešla na vnitřní. Modrá šipka ukazuje výšku, oranžová rychlost.',
		popisObrazu: 'Trojrozměrný model: kulička na dráze se dvěma údolími a nižším kopcem uprostřed. Přerušovaná čára ukazuje výšku startu.',
		vyzva: ['Vyzkoušej to', 'Pusť kuličku a sleduj, kam na druhé straně vystoupá. Zkus i start z menší výšky.'],
		nazevVariant: 'Dráha',
		varianty: [
			{ id: 'bez', nazev: 'Bez tření', dily: { cil: { veta: 'Když kulička přejede kopec, vystoupá tu do stejné výšky, ze které vyjela.' } } },
			{ id: 'treni', nazev: 'S třením', dily: { cil: { veta: 'Když kulička přejede kopec, vystoupá sem níž, než byl start. Část energie se třením změnila na vnitřní.' } } },
		],
		vychoziVarianta: 'bez',
		vychoziNastaveni: { draha: 'kopce', z: 'vyska', m: 1, e: 10 },
		plny: 10,
		panel: panel([['ep', 'polohová'], ['ek', 'pohybová'], ['q', 'na vnitřní'], ['celkem', 'součet']], volba('e', 'Start', [[10, 'výš než kopec'], [4, 'níž než kopec']])),
		dily: [
			dil('kulicka', 'Kulička', 'valí se', '#9775fa', 'Její polohová energie se mění na pohybovou a zase zpátky.'),
			dil('start', 'Start', 'stojí', '#e0ac74', 'Odtud kulička vyjíždí. Na začátku má jen polohovou energii.'),
			dil('hrbol', 'Kopec', 'stojí', '#c98d52', 'Je nižší než horní start, kulička ho proto přejede. Když vyjede z menší výšky, než je kopec, vrátí se.'),
			dil('cil', 'Druhá strana', 'stojí', '#e0ac74', 'Tady se ukáže, do jaké výšky kulička vystoupá.'),
		],
		kroky: [
			krok('bez', 'Nahoře', ['kulicka', 'start'], { e: 10 }, 0, 0, 'Kulička stojí nahoře. Pohybovou energii má 0 J, polohovou 10 J.'),
			krok('bez', 'Cestou dolů', ['kulicka'], { e: 10 }, 0, f46, 'Výška se zmenšuje a rychlost roste. Pohybová energie je 4 J, polohová 6 J, součet pořád 10 J.', { trvani: 1.8 }),
			krok('bez', 'Dole', ['kulicka'], { e: 10 }, f46, fDole, 'Výška je nulová a rychlost největší. Všech 10 J je pohybová energie.', { trvani: 1.2 }),
			krok('bez', 'Na kopci', ['kulicka', 'hrbol'], { e: 10 }, fDole, fKopec, 'Kulička vyjela na kopec a zpomalila. Pohybová energie je 5 J, polohová také 5 J.', { trvani: 1.8 }),
			krok('bez', 'Stejná výška', ['kulicka', 'cil'], { e: 10 }, fKopec, 0.5, 'Na druhé straně kulička vystoupala do stejné výšky. Polohová energie je zase 10 J.'),
			krok('treni', 'S třením níž', ['kulicka', 'cil'], { e: 10 }, 0, fNiz, 'Tření změnilo 2 J na vnitřní energii. Zbylo 8 J, a ty stačí jen na menší výšku.'),
			krok('treni', 'Nakonec stojí', ['kulicka'], { e: 10 }, fNiz, 0.985, 'Tření změnilo všech 10 J na vnitřní energii. Energie se neztratila, ale k pohybu ji už nevyužijeme.', { trvani: 9 }),
		],
		pohled: { slozeny: [-8, 13], rozlozeny: [-8, 13] },
	},
};
/** Celková energie, kterou volby dávají. */
export const energie = (n) => (n.draha === 'kopec' && n.z === 'vyska' ? n.m * 10 * n.h : n.e);

export function popisPro(nastaveni = 'energie') {
	if (nastaveni === 'galileo') return popisGalileo(); // 6. ročník, vlastní soubory galileo-*.js
	const N = NASTAVENI[nastaveni];
	const kroky = N.kroky.map((k) => { const n = { ...N.vychoziNastaveni, ...k.nastav }; return { ...k, trvani: k.trvani ?? Math.max(0.3, (k.stoj - k.faze[0]) * dej({ ...n, E: energie(n), treni: k.varianta === 'treni' }).cyklus) }; });
	return { id: nastaveni === 'energie' ? 'kulickova-draha' : 'kulickova-draha--' + nastaveni, nastaveni, ...N, kroky, bez: ['rez'], chodRusiKrok: true, lupaDole: true, proudJde: (s) => !(s.rozlozeniCil > 0), textChodu: ['▶ Pustit kuličku', '■ Zastavit'], proud: 'Šipky', nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro();
