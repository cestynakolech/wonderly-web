// Elektrolytická vana: texty, díly a kroky. Bez three.js.
// Opora: jen výklad stránky Vedení elektrického proudu v kapalinách, elektrolýza (9. ročník, slug vedeni-proudu-v-kapalinach).
import { nahrada } from './nahrada.js';

const dil = (id, nazev, pohyb, barva, veta) => ({ id, nazev, pohyb, barva, veta, rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (varianta, nazev, dily, zapnuto, veta, navic) => ({ varianta, nazev, dily, zapnuto, veta, rez: false, ...navic });

/** Značky iontů v jednotlivých kapalinách: [text ve jménu, znaménko na kuličce]. */
export const IONTY = { voda: [['H⁺', '+'], ['OH⁻', '−']], sul: [['Na⁺', '+'], ['Cl⁻', '−']], med: [['Cu²⁺', '2+'], ['SO₄²⁻', '2−']] };

export const popis = {
	id: 'elektrolyza',
	nadpis: 'Elektrolytická vana ve 3D',
	uvod: 'Vyber kapalinu, zapni proud a sleduj, kam jdou ionty v kapalině a elektrony v drátech.',
	zjednoduseni: 'Model je zjednodušený. Velikost iontů a elektronů není v měřítku. Ve skutečnosti jsou tak malé, že je nevidíš, a je jich nesmírně mnoho. Molekuly vody nejsou nakreslené. Když iont dojde k elektrodě, nakreslí se nový na druhé straně, aby byl pohyb pořád vidět. Jen ionty mědi se doopravdy uvolňují z anody a usazují na lžičce. Vrstva mědi je ve skutečnosti mnohem tenčí. U elektrod probíhají i chemické reakce, které tu nakreslené nejsou. Po vypnutí proudu se model za chvíli zastaví, skutečné ionty se neuspořádaně pohybují dál.',
	popisObrazu: 'Trojrozměrný model skleněné nádoby s kapalinou a dvěma elektrodami. Nad nádobou je baterie, vypínač, žárovka a ampérmetr. Vlevo je záporná katoda, vpravo kladná anoda.',
	nazevVariant: 'Kapalina',
	varianty: [
		{ id: 'voda', nazev: 'Destilovaná voda', dily: {
			kationty: { nazev: 'Kationty H⁺', veta: 'Kladné ionty. V destilované vodě je jich jen nepatrné množství.' },
			anionty: { nazev: 'Anionty OH⁻', veta: 'Záporné ionty. V destilované vodě je jich jen nepatrné množství.' },
			kapalina: { nazev: 'Destilovaná voda', pohyb: 'není vodič', veta: 'Je to čistá voda. Volných iontů má tak málo, že žárovku nerozsvítí.' },
			zarovka: { veta: 'Nesvítí. Proud, který projde destilovanou vodou, je na to moc malý.' },
			amper: { veta: 'Ukazuje jen velmi malý proud, protože i čistá voda obsahuje nepatrné množství iontů.' },
		} },
		{ id: 'sul', nazev: 'Roztok soli' },
		{ id: 'med', nazev: 'Poměďování', dily: {
			katoda: { nazev: 'Lžička (katoda)', veta: 'Železný předmět, který chceme pokrýt mědí. Přitahuje kladné ionty mědi a měď se na ní vylučuje.' },
			anoda: { nazev: 'Měděná anoda', veta: 'Je z mědi a postupně se rozpouští. Její ponořená část je proto čím dál tenčí.' },
			kationty: { nazev: 'Kationty Cu²⁺', veta: 'Kladné ionty mědi. Uvolňují se z anody, putují ke lžičce a pokrývají ji mědí.' },
			anionty: { nazev: 'Anionty SO₄²⁻', veta: 'Záporné ionty. Jdou ke kladné elektrodě, tedy k anodě.' },
			kapalina: { nazev: 'Roztok skalice modré', veta: 'Skalice modrá CuSO₄ se ve vodě rozpadá na ionty Cu²⁺ a SO₄²⁻.' },
			zarovka: { veta: 'Svítí, protože roztok skalice modré vede proud.' },
		} },
	],
	vychoziVarianta: 'sul',
	bez: ['rez', 'rozlozeni'],
	textChodu: ['▶ Zapnout proud', '■ Vypnout proud'],
	vyzva: ['Zapni proud', 'Nebo klepni na díl v modelu či v seznamu.'],
	nazevDilu: 'Co v modelu vidíš',
	panel: '<style>[data-m3=elektrolyza] .m3-lupa{flex-direction:column}[data-m3=elektrolyza] .el-legenda{font-size:1.1rem;display:flex;flex-wrap:wrap;gap:.15rem 1.1rem;margin:0;line-height:1.3}[data-m3=elektrolyza] .el-legenda span{display:inline-flex;align-items:center;gap:.35rem;white-space:nowrap}[data-m3=elektrolyza] .el-legenda i{display:inline-grid;place-items:center;width:1.5em;height:1.5em;font-size:.9em;border-radius:50%;color:#fff;font-style:normal;font-weight:700;line-height:1}[data-m3=elektrolyza] .el-legenda .el-e{width:.8em;height:.8em}@media (min-width:1000px){[data-m3=elektrolyza] .el-legenda{grid-column:1/3}}@media (max-width:640px){[data-m3=elektrolyza] .el-legenda{font-size:.95rem;gap:0 .7rem}}</style>'
		+ '<p class="el-legenda"><span><i style="background:#e03131" data-el="z1">+</i><b data-el="n1">Na⁺</b> kationt</span><span><i style="background:#7048e8" data-el="z2">−</i><b data-el="n2">Cl⁻</b> aniont</span><span><i class="el-e" style="background:#1c7ed6"></i>elektron</span></p>',
	dily: [
		dil('katoda', 'Katoda', 'záporná elektroda', '#74b0ea', 'Přitahuje kladné ionty, tedy kationty. Podle nich se jmenuje.'),
		dil('anoda', 'Anoda', 'kladná elektroda', '#ff8787', 'Přitahuje záporné ionty, tedy anionty. Podle nich se jmenuje.'),
		dil('kationty', 'Kationty Na⁺', 'kladné ionty', '#e03131', 'Kladné ionty sodíku. Po zapnutí proudu jdou k záporné elektrodě, tedy ke katodě.'),
		dil('anionty', 'Anionty Cl⁻', 'záporné ionty', '#7048e8', 'Záporné ionty chloru. Po zapnutí proudu jdou ke kladné elektrodě, tedy k anodě.'),
		dil('kapalina', 'Roztok soli', 'elektrolyt', '#a5d8ff', 'Voda s kuchyňskou solí. Vede proud, protože obsahuje volné ionty.'),
		dil('baterie', 'Baterie', 'zdroj', '#f59f00', 'Její záporný pól je spojený s katodou, kladný pól s anodou.'),
		dil('vypinac', 'Vypínač', 'spíná obvod', '#ced4da', 'Když je rozepnutý, obvod není uzavřený a proud neprochází.'),
		dil('zarovka', 'Žárovka', 'ukazuje proud', '#ffe066', 'Svítí, protože roztok soli vede proud.'),
		dil('amper', 'Ampérmetr', 'měří proud', '#ffffff', 'Ručička se vychýlí, když obvodem prochází proud.'),
		dil('draty', 'Dráty', 'jdou jimi elektrony', '#1c7ed6', 'Modré kuličky jsou volné elektrony. V kovu tvoří elektrický proud právě jejich pohyb.'),
	],
	kroky: [
		krok('voda', 'Čistá voda', ['kapalina', 'zarovka', 'amper'], true, 'V čisté vodě je jen nepatrné množství iontů. Ampérmetr ukáže velmi malý proud a žárovka nesvítí.', { predem: 3 }),
		krok('sul', 'Přidáme sůl', ['kationty', 'anionty'], false, 'Voda naruší krystalovou mřížku soli. Ionty Na⁺ a Cl⁻ se uvolní a mohou se volně pohybovat.', { krystal: true, predem: 4 }),
		krok('sul', 'Bez proudu', ['kationty', 'anionty', 'vypinac'], false, 'Proud neprochází. Ionty se pohybují neuspořádaně, každý jinam. K elektrodám nemíří.', { predem: 1 }),
		krok('sul', 'Zapneme proud', ['kationty', 'anionty', 'katoda', 'anoda'], true, 'Mezi elektrodami je elektrické pole. Kladné kationty jdou ke katodě, záporné anionty jdou k anodě. Žárovka svítí.', { predem: 3 }),
		krok('sul', 'Elektrony', ['draty', 'baterie'], true, 'V drátech se pohybují elektrony, v kapalině ionty. Elektrony jdou od záporného pólu baterie ke katodě a od anody ke kladnému pólu.', { predem: 3 }),
		krok('sul', 'Elektrolýza', ['anoda', 'anionty'], true, 'Průchodem proudu nastávají látkové změny. Z roztoku soli se tak získává plynný chlor. Tady ho ukazují bublinky u anody.', { predem: 9 }),
		krok('med', 'Poměďování', ['katoda', 'anoda', 'kationty'], true, 'Měděná anoda se rozpouští. Ionty mědi Cu²⁺ jdou ke katodě, kterou je železná lžička, a pokrývají ji ze všech stran.', { lzicka: true, predem: 14 }),
	],
	pohled: { slozeny: [-12, 13], rozlozeny: [-12, 13] },
	nahrada,
};
