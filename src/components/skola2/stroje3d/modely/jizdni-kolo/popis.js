// Jízdní kolo: texty a nastavení pro stránky Klid a pohyb tělesa, Posuvný a otáčivý pohyb (7. r.) a Tělesa a látky (6. r.). Bez three.js.
// Texty vycházejí jen z výkladu těch stránek.
import { nahrada } from './nahrada.js';

const UZKE = typeof window !== 'undefined' && window.innerWidth <= 640; // do 640 px mají jmenovky jen číslo, vejdou se jinam než celé názvy
const dil = (id, nazev, pohyb, barva, veta, navic = {}) => ({ id, nazev, pohyb, barva, veta, rozlozeni: [0, 0, 0], stitek: 'nahore', ...navic });
// Každý krok přehraje jednu celou jízdu (2 m). Prázdná doba [0, 0] = tlačítko kroku se při volné jízdě samo nerozsvěcí.
const krok = (nazev, dily, varianta, trvani, veta) => ({ nazev, dily, varianta, faze: [0, 0], stoj: 0.9999, trvani, rez: false, veta });
const POHLED_ROZLOZENY = [-35, 12];
const M2 = '2\u00a0m';

export const NASTAVENI = {
	vztah: {
		nadpis: 'Jede, nebo je v klidu? Kolo ve 3D',
		uvod: 'Jedna jízda, dva pohledy. Vyber, vůči čemu pohyb sleduješ: vůči silnici, nebo vůči jízdnímu kolu.',
		zjednoduseni: 'Model je zjednodušený: kolo jede pomalu a krajina se opakuje. U jezdce sledujeme trup a hlavu. Nohy při šlapání mění polohu i vůči kolu. Model nemá brzdy.',
		popisObrazu: 'Trojrozměrný model jezdce na jízdním kole, které jede po silnici kolem stromu. Pohled jde přepnout: buď stojí silnice, nebo kolo.',
		nazevVariant: 'Pohyb sleduješ',
		varianty: [{ id: 'silnice', nazev: 'Vůči silnici' }, { id: 'kolo', nazev: 'Vůči kolu',
			dily: {
				jezdec: { pohyb: 'v klidu', veta: 'Sedí na sedle a svou polohu vůči kolu nemění. Vůči kolu je v klidu, jen nohy šlapou.' },
				kolo: { pohyb: 'pozorovatel', veta: 'Teď posuzujeme klid a pohyb vůči němu. Proto zůstává uprostřed obrazu.' },
				strom: { pohyb: 'v pohybu', veta: 'Jezdec ho míjí. Strom mění polohu vůči kolu, a proto je vůči němu v pohybu.' },
				silnice: { pohyb: 'v pohybu', veta: 'Vůči kolu ubíhá dozadu i s bílými čarami.' },
			} }],
		dily: [
			dil('jezdec', 'Jezdec', 'v pohybu', '#e03131', 'Mění svou polohu vůči silnici i stromu. Vůči silnici je v pohybu.', { stitekPosun: [-3, 0, 0] }),
			dil('kolo', 'Jízdní kolo', 'v pohybu', '#4dabf7', 'Jede po silnici i s jezdcem. Oranžový bod na zadním kole je ventilek.', { stitekPosun: [-0.35, 0, 0] }),
			dil('strom', 'Strom', 'v klidu', '#69b36b', 'Svou polohu vůči silnici nemění. Vůči silnici je v klidu.'),
			dil('silnice', 'Silnice', 'pozorovatel', '#868e96', 'Teď posuzujeme klid a pohyb vůči ní. Proto v obraze stojí.'),
		],
		kroky: [
			krok('Jezdec vůči silnici', ['jezdec', 'silnice'], 'silnice', 4, 'Jezdec mění svou polohu vůči silnici. Vůči silnici je v pohybu.'),
			krok('Jezdec vůči kolu', ['jezdec', 'kolo'], 'kolo', 4, 'Stejná jízda, jiný pohled. Jezdec svou polohu vůči kolu nemění, proto je vůči kolu v klidu.'),
			krok('Strom vůči kolu', ['strom'], 'kolo', 4, 'I strom se může pohybovat. Vůči kolu mění svou polohu, a je proto v pohybu. Vůči silnici je v klidu.'),
			krok('Trajektorie jezdce', ['jezdec'], 'silnice', 4, `Modrá čára je trajektorie jezdcovy hlavy vůči silnici. Je to úsečka, pohyb je přímočarý. Její délka je dráha s\u00a0=\u00a0${M2}.`),
			krok('Trajektorie ventilku', ['kolo'], 'silnice', 5, 'Ventilek jede dopředu a zároveň se otáčí se zadním kolem. Jeho trajektorie vůči silnici je křivka, pohyb je křivočarý.'),
			krok('Ventilek vůči rámu', ['kolo'], 'kolo', 5, 'Když sledujeme pohyb vůči rámu kola, opíše stejný ventilek kružnici. Na tom, vůči čemu pohyb sledujeme, záleží i tady.'),
		],
		pohled: { slozeny: [-14, 9], rozlozeny: POHLED_ROZLOZENY },
	},
	pohyby: {
		nadpis: 'Posuvný, otáčivý a složený pohyb na kole',
		uvod: 'Nech jízdní kolo jet po silnici, nebo ho dej na stojan. Sleduj, jak se pohybují body rámu a body zadního kola.',
		zjednoduseni: 'Model je zjednodušený: kolo jede pomalu. Na stojanu se točí jen zadní kolo, protože přední řetěz nepohání. Model nemá brzdy.',
		popisObrazu: 'Trojrozměrný model jezdce na jízdním kole. Kolo jede po silnici, nebo stojí na stojanu a točí se jen jeho zadní kolo.',
		nazevVariant: 'Jízdní kolo',
		varianty: [{ id: 'jede', nazev: 'Jede po silnici' }, { id: 'stojan', nazev: 'Je na stojanu',
			dily: {
				ram: { pohyb: 'stojí', veta: 'Stojan ho drží nad zemí. Rám se teď neposouvá.' },
				kola: { pohyb: 'zadní se otáčí', veta: 'Zadní kolo koná otáčivý pohyb. Jeho osa zůstává na místě.' },
				jezdec: { pohyb: 'šlape', veta: 'Šlape, ale nikam nejede.' },
			} }],
		dily: [
			dil('ram', 'Rám', 'posouvá se', '#4dabf7', 'Všechny jeho body se pohybují stejným směrem a stejnou rychlostí.', { stitekPosun: [-0.35, 0, 0] }),
			dil('kola', 'Kola', 'valí se', '#495057', 'Osa každého kola se posouvá a kolo se kolem ní otáčí. Je to složený pohyb.', { stitek: 'dole', stitekPosun: [-1.1, 0, 0] }),
			dil('pohon', 'Kliky a řetěz', 'pohání zadní kolo', '#fab005', 'Jezdec otáčí klikami. Řetěz přenáší otáčení na zadní kolo.', UZKE ? { stitekPosun: [-0.15, 0, 0] } : { stitek: 'dole', stitekPosun: [-0.3, 0.2, 0] }),
			dil('jezdec', 'Jezdec', 'šlape', '#e03131', 'Jeho trup se posouvá spolu s rámem. Nohy přitom šlapou.'),
			dil('silnice', 'Silnice', 'stojí', '#868e96', 'Kola se po ní valí a nekloužou. Za jednu jejich otáčku ujede jezdec ' + M2 + '.', { varianty: ['jede'] }),
			dil('stojan', 'Stojan', 'stojí', '#868e96', 'Drží jízdní kolo nad zemí, aby se zadní kolo mohlo točit na místě.', { varianty: ['stojan'] }),
		],
		kroky: [
			krok('Rám se posouvá', ['ram'], 'jede', 4, 'Každý bod rámu se pohybuje stejným směrem a stejnou rychlostí. Dráhy jsou stejně dlouhé. Rám koná posuvný pohyb.'),
			krok('Zadní kolo se otáčí', ['kola'], 'stojan', 5, 'Body zadního kola se pohybují po kružnicích. Středy kružnic leží na ose otáčení. Zadní kolo koná otáčivý pohyb.'),
			krok('Dál od osy rychleji', ['kola'], 'stojan', 5, 'Ventilek je dál od osy než žlutá odrazka. Za stejný čas opíše větší kružnici, a proto se pohybuje rychleji.'),
			krok('Kolo se valí', ['kola'], 'jede', 4, 'Osa zadního kola se posouvá rovně a zadní kolo se kolem ní zároveň otáčí. Valící se kolo koná složený pohyb.'),
			krok('Cesta ventilku', ['kola'], 'jede', 5, 'Ventilek se otáčí a zároveň posouvá. Z obou pohybů dohromady vznikne tahle křivka.'),
		],
		pohled: { slozeny: [-14, 9], rozlozeny: POHLED_ROZLOZENY },
	},
	latky: {
		nadpis: 'Z jakých látek je jízdní kolo?',
		uvod: 'Jízdní kolo je jedno těleso z více látek. Rozlož ho posuvníkem a klepni na díl. Dozvíš se, z jaké látky je.',
		zjednoduseni: 'Model je zjednodušený: skutečná kola mívají díly i z jiných látek. Vzduch je nakreslený modře, ve skutečnosti vidět není. Stojan ke kolu nepatří. Model nemá brzdy.',
		popisObrazu: 'Trojrozměrný model jízdního kola na stojanu. Jde rozložit na díly z oceli, gumy, plastu a vzduchu.',
		textChodu: ['▶ Roztočit kolo', '■ Zastavit'],
		dily: [
			dil('ram', 'Rám', 'z oceli', '#74a9d8', 'Rám s vidlicí a řídítky je z oceli. Ocel je tvrdá.', { stitek: 'dole', stitekPosun: [-0.03, 0, 0] }),
			dil('kola', 'Ráfky a dráty', 'z oceli', '#74a9d8', 'Ráfky, dráty i středy kol jsou z oceli.', { stitek: 'dole', stitekPosun: [-0.8, 0, 0] }),
			dil('pohon', 'Kliky a řetěz', 'z oceli', '#74a9d8', 'Kliky, ozubená kola i řetěz jsou také z oceli.', UZKE ? { stitek: 'dole', stitekPosun: [-0.55, 0.25, 0] } : { stitek: 'dole', stitekPosun: [0.16, 0.02, 0] }),
			dil('pneu', 'Pneumatiky', 'z gumy', '#868e96', 'Pneumatiky jsou z gumy. Guma je pružná.', { stitekPosun: [-1.15, 0, -0.3] }),
			dil('vzduch', 'Vzduch v pneumatikách', 'ze vzduchu', '#4dabf7', 'Vzduch v pneumatice je také těleso, i když ho nevidíme. Tady je nakreslený modře.', { stitekPosun: [1.5, 0, 0.6], odkryj: ['pneu'] }),
			dil('plast', 'Sedlo, držadla, pedály', 'z plastu', '#f59f00', 'Tyhle díly jsou tu z plastu. Dotýká se jich tělo jezdce.', { stitekPosun: [-0.65, 0.045, 0] }),
		],
		kroky: [
			{ nazev: 'Jedno těleso', dily: ['ram', 'kola', 'pohon', 'pneu', 'vzduch', 'plast'], veta: 'Jízdní kolo je těleso. Má určitý tvar, velikost a hmotnost. A dá se spočítat: jedno jízdní kolo, dvě jízdní kola.' },
			{ nazev: 'Ocel', dily: ['ram', 'kola', 'pohon'], veta: 'Ocel je látka. Vyrobili z ní rám, ráfky, dráty, kliky i řetěz.' },
			{ nazev: 'Guma', dily: ['pneu'], veta: 'Pneumatiky jsou z gumy. Mají i její vlastnosti, třeba pružnost.' },
			{ nazev: 'Plast', dily: ['plast'], veta: 'Sedlo, držadla a pedály jsou tu z plastu. Stejná látka, a přitom různá tělesa.' },
			{ nazev: 'Vzduch', dily: ['vzduch'], veta: 'V pneumatikách je vzduch. Vzduch je látka, ale vzduch v pneumatice je už těleso.' },
			{ nazev: 'Více látek', dily: [], veta: 'Celé jízdní kolo je jedno těleso z více látek: z oceli, gumy, plastu a vzduchu.' },
		].map((k) => ({ faze: [0, 0], stoj: 0, trvani: 1, rez: false, ...k })),
		pohled: { slozeny: [-24, 12], rozlozeny: POHLED_ROZLOZENY },
	},
};
const SKRYTE = { vztah: [1, 3, 4], pohyby: [4, 5, 6], latky: [] }; // čísla dílů, které rozložené kolo neukazuje (jezdec a okolí)
for (const [n, skryte] of Object.entries(SKRYTE)) {
	const K = `[data-m3=jizdni-kolo${n === 'vztah' ? '' : '--' + n}]`, p = NASTAVENI[n]; p.bez = ['rez'];
	// do 999 px je posuvník Složený–Rozložený hned pod obrazem; lupa je dole, aby nahoře nezakrývala nápisy
	p.panel = `<style>${skryte.map((i) => `${K} .m3-jmeno:nth-child(${i}){display:none!important}`).join('')}${K} .m3-lupa{top:auto;bottom:8px}@media(max-width:999px){${K} .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}${K} .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}${K} .m3-varianta{order:-3}${K} .m3-scena{order:-2;flex-basis:calc(100% - 6px);box-sizing:content-box}${K} .m3-ovladani{display:contents}${K} .m3-posuv{flex:0 0 100%;order:-1}}@media(max-width:640px){${K} .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}${K} .m3-ovladani>*{order:3}${K} .m3-posuv{order:-1}}@media(max-width:999px) and (max-height:500px){${K} .m3-jmeno i{display:none}${K} .m3-popisky .m3-jmeno{padding:0;border-radius:50%}}@media(max-width:340px){${K} .m3-posuv{gap:.3rem}${K} .m3-posuv button{padding:.3rem .2rem}}@media(max-width:374px){${K} .m3-dily{grid-template-columns:1fr}}</style>`;
}

export const VYCHOZI = 'vztah';
export function popisPro(nastaveni = VYCHOZI) {
	const p = NASTAVENI[nastaveni]; if (!p) throw new Error('Neznámé nastavení jízdního kola: ' + nastaveni);
	return { id: 'jizdni-kolo' + (nastaveni === VYCHOZI ? '' : '--' + nastaveni), nastaveni, chodRusiKrok: true, lupaDole: true, ...p, nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro();
