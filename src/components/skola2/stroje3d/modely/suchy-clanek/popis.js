// Suchý článek a plochá baterie: texty a kroky. Bez three.js.
// Texty vycházejí jen ze stránky Chemické zdroje elektrického napětí, 9. ročník (výklad, zvídavé otázky, obrázek řezu, simulace) a z téže stránky 8. ročníku.
import { nahrada } from './nahrada.js';
import { DRAHY } from './rozmery.js';

const C = ['clanek'], B = ['baterie'];
const POSUN = { clanky: [-4.9, -0.75, 0], izolace: [1.1, 0, 0] }; // jmenovky v rozloženém pohledu
const dil = (id, nazev, pohyb, barva, varianty, veta, stitek = 'dole') => ({ id, nazev, pohyb, barva, varianty, veta, stitek, rozlozeni: DRAHY[id](1), ...(POSUN[id] && { stitekPosun: POSUN[id] }) });
const krok = (varianta, nazev, dily, zapnuto, veta) => ({ varianta, nazev, dily, zapnuto, rez: true, veta });

export const BEZPECNOST = 'Skutečnou baterii nerozebírej. Nenabíjej ji, když není nabíjecí. Vybitou vrať do sběru.';
export const popis = {
	id: 'suchy-clanek',
	nadpis: 'Suchý článek a plochá baterie v řezu',
	uvod: 'Podívej se, co je uvnitř suchého článku. Pak přepni na plochou baterii a uvidíš, jak se napětí tří článků sečte.',
	zjednoduseni: 'Dovnitř se dívej jen tady v modelu. ' + BEZPECNOST + ' Model je zjednodušený: vnější obal článku chybí a tloušťky vrstev nejsou přesné. Modré kuličky jsou elektrony. V drátu jsou i při vypnutém spínači, jen se neposouvají. Ve skutečnosti jsou nepatrné a je jich nesmírně mnoho. Uvnitř článku uzavírají obvod ionty v pastě, ty model nekreslí. Oranžové šipky ukazují dohodnutý směr proudu.',
	popisObrazu: 'Trojrozměrný model suchého článku v řezu, zapojeného do obvodu se spínačem a žárovkou. Dá se přepnout na plochou baterii ze tří článků.',
	nazevVariant: 'Co chceš vidět',
	varianty: [{ id: 'clanek', nazev: 'Suchý článek' }, { id: 'baterie', nazev: 'Plochá baterie' }],
	vychoziVarianta: 'clanek',
	rezNaZacatku: true,
	textChodu: ['▶ Zapnout', '■ Vypnout'],
	proud: 'Směr proudu', proudJde: (s) => !!s.bezi,
	// věta o bezpečnosti je pevný pruh pod obrazem: model ji nikdy nezakryje a při otáčení zůstane na místě
	panel: '<style>[data-m3=suchy-clanek] .m3-scena{display:flex;flex-direction:column}[data-m3=suchy-clanek] .m3-scena canvas{flex:1 1 0;height:0;min-height:0}.m3 .sc-pozor{flex:none;margin:0;padding:.25rem .6rem;border-top:3px solid #2b2a26;background:#ffe066;color:#2b2a26;font-size:.8rem;line-height:1.2;font-weight:700;text-align:center}@media(max-width:640px){.m3 .sc-pozor{font-size:.92rem;padding:.2rem .4rem}[data-m3=suchy-clanek] .m3-postup{order:3}}'
		// do 999 px: posuvník rozložení hned pod obrazem, aby byl při tažení vidět model; pod ním karta a teprve potom ostatní tlačítka
		+ '@media(max-width:999px){[data-m3=suchy-clanek] .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}[data-m3=suchy-clanek] .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}[data-m3=suchy-clanek] .m3-varianta{order:-3}[data-m3=suchy-clanek] .m3-scena{order:-2;flex-basis:calc(100% - 6px);box-sizing:content-box}[data-m3=suchy-clanek] .m3-ovladani{display:contents}[data-m3=suchy-clanek] .m3-posuv{flex:0 0 100%;order:-1}}@media(max-width:640px){[data-m3=suchy-clanek] .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}[data-m3=suchy-clanek] .m3-ovladani>*{order:2}[data-m3=suchy-clanek] .m3-posuv{order:-1}}@media(max-width:340px){[data-m3=suchy-clanek] .m3-posuv{gap:.3rem}[data-m3=suchy-clanek] .m3-posuv button{padding:.3rem .2rem}[data-m3=suchy-clanek] .m3-dily{grid-template-columns:1fr}}</style>',
	dily: [
		dil('zinek', 'Zinková nádoba', 'záporná', '#b6c0ca', C, 'Je to záporná elektroda, říká se jí anoda. Hromadí se na ní elektrony.'),
		dil('pasta', 'Salmiaková pasta', 'elektrolyt', '#f3e7bd', C, 'Je to pasta chloridu amonného. V článku slouží jako elektrolyt mezi elektrodami.'),
		dil('oxid', 'Oxid manganičitý', 'uvnitř', '#c49a7c', C, 'Obklopuje uhlíkovou tyčinku.', 'nahore'),
		dil('uhlik', 'Uhlíková tyčinka', 'kladná', '#a7adb4', C, 'Je to kladná elektroda, říká se jí katoda. Kovová čepička na konci je její vývod.'),
		dil('izolace', 'Izolační vrstva', 'nevede proud', '#74b9e8', C, 'Odděluje kovovou čepičku od zinkové nádoby.', 'nahore'),
		dil('obvod', 'Obvod se žárovkou', 'spínač a dráty', '#ffd43b', C, 'Když spínač zapneš, obvod se uzavře a žárovka svítí. Modré kuličky v drátu jsou elektrony.', 'nahore'),
		dil('clanky', 'Tři suché články', 'po 1,5 V', '#b6c0ca', B, 'Každý má napětí 1,5 V. Uvnitř jsou stejné vrstvy jako v samostatném suchém článku.', 'nahore'),
		dil('propojky', 'Kovové propojky', 'spojují články', '#63e6be', B, 'Spojují kladný pól jednoho článku se záporným pólem dalšího. Články jsou tak zapojené za sebou.', 'nahore'),
		dil('vyvody', 'Vývody baterie', 'póly', '#ffa94d', B, 'V modelu je delší plíšek záporný pól a kratší plíšek kladný pól.', 'nahore'),
		dil('obal', 'Obal', 'drží články', '#7ea8e0', B, 'Drží tři články pohromadě.'),
		dil('obvod2', 'Obvod se žárovkou', 'spínač a dráty', '#ffd43b', B, 'Je tu stejná žárovka jako u jednoho článku. Při 4,5 V svítí jasněji než při 1,5 V.'),
	],
	kroky: [
		krok('clanek', 'Dvě elektrody', ['zinek', 'uhlik'], false, 'Zinková nádoba je záporná elektroda. Uhlíková tyčinka je kladná elektroda.'),
		krok('clanek', 'Elektrolyt', ['pasta'], false, 'Mezi elektrodami je salmiaková pasta. Slouží jako elektrolyt, tedy vodivá látka, ve které jsou elektrody.'),
		krok('clanek', 'Napětí', ['zinek', 'uhlik'], false, 'Chemické reakce přesouvají náboj. Na zinku se elektrony hromadí, na uhlíku ubývají. Mezi elektrodami je napětí 1,5 V.'),
		krok('clanek', 'Elektrony v obvodu', ['obvod'], true, 'Elektrony jdou drátem od záporného pólu přes žárovku ke kladnému. Dohodnutý směr proudu je opačný: od kladného pólu k zápornému.'),
		krok('baterie', 'Tři články', ['clanky'], false, 'V ploché baterii jsou tři suché články. Každý má napětí 1,5 V.'),
		krok('baterie', 'Zapojení za sebou', ['propojky'], false, 'Kladný pól jednoho článku je spojený se záporným pólem dalšího. Napětí se sečtou: 3 · 1,5 V = 4,5 V.'),
		krok('baterie', 'Baterie svítí', ['obvod2', 'vyvody'], true, 'Také tady jdou elektrony vnějším obvodem od záporného pólu ke kladnému. Žárovka má 4,5 V a svítí jasněji než u jednoho článku.'),
	],
	pohled: { slozeny: [-22, 14], rozlozeny: [-12, 14] },
	nahrada,
};
