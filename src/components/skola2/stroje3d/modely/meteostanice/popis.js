// Meteorologická stanice: texty a kroky. Bez three.js.
// Texty vycházejí jen z výkladu stránky Meteorologie a měření tlaku, 7. ročník (oddíl Meteorologické přístroje a jeho obrázek).
import { nahrada } from './nahrada.js';
import { NEJSILNEJSI } from './fyzika.js';
import { KONEC } from './rozlozeni.js';

const dil = (id, nazev, pohyb, barva, veta) => ({ id, nazev, pohyb, barva, veta, rozlozeni: KONEC[id] });
/** `nastav` = co krok na stanici nastaví (počasí, vítr, dveře, kolik hodin už uběhlo). */
const krok = (nazev, dily, nastav, veta) => ({ nazev, dily, nastav, veta });

const STYL = `.m3 .ms-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.4rem .6rem;display:flex;flex-wrap:wrap;gap:.4rem .5rem;align-items:center}
.m3 .ms-vitr{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:0 .6rem}
.m3 .ms-vitr label{display:flex;align-items:center;gap:.5rem;font-weight:700;min-width:0}
.m3 .ms-vitr input{flex:1;min-width:60px;width:100%;height:44px;margin:0;accent-color:#e8590c;cursor:pointer;touch-action:pan-y}
.m3 .ms-udaje{flex:1 1 100%;display:grid;grid-template-columns:repeat(4,auto);gap:.1rem .6rem;margin:0;font-size:1rem;line-height:1.25}
.m3 .ms-udaje b{white-space:nowrap}
.m3[data-pocasi=slunce] .m3-scena{background:linear-gradient(#b5daf3,#e9f1f3 78%)}
.m3[data-pocasi=dest] .m3-scena{background:linear-gradient(#9fb0bd,#d5d9d8 78%)}
@media(min-width:1000px){.m3[data-m3=meteostanice] .m3-hlavni{grid-template-rows:auto auto auto auto 1fr}.m3[data-m3=meteostanice] .m3-ovladani{grid-column:1;grid-row:3}.m3[data-m3=meteostanice] .m3-posuv{order:-1}.m3 .ms-vitr{grid-column:1;grid-row:4}.m3 .ms-panel{grid-column:1;grid-row:5;align-self:start}.m3[data-m3=meteostanice] .m3-dily{grid-row:2/6}}
/* posuvník rozložení hned pod obrazem, aby byl při tažení vidět model */
@media(max-width:999px){[data-m3=meteostanice] .m3-hlavni{display:flex;flex-wrap:wrap;column-gap:.5rem}[data-m3=meteostanice] .m3-hlavni>*{flex:0 0 100%;min-width:0;box-sizing:border-box}[data-m3=meteostanice] .m3-scena{order:-3;flex-basis:calc(100% - 6px);box-sizing:content-box}[data-m3=meteostanice] .m3-ovladani{display:contents}[data-m3=meteostanice] .m3-ovladani>*{order:4}[data-m3=meteostanice] .m3-ovladani>.m3-posuv{flex:0 0 100%;order:-2}[data-m3=meteostanice] .ms-vitr{order:-1}[data-m3=meteostanice] .m3-karta{order:1}[data-m3=meteostanice] .m3-postup{order:2}[data-m3=meteostanice] .ms-panel{order:3}[data-m3=meteostanice] .m3-dily{order:5}.m3 .ms-udaje{grid-template-columns:1fr 1fr}}
@media(max-width:640px){[data-m3=meteostanice] .m3-scena{flex-basis:calc(100vw - 16px);box-sizing:border-box}}
/* Zpět a Další nad seznamem kroků, aby se vešly na jednu obrazovku s modelem a větrem */
@media(min-width:641px) and (max-width:999px){.m3[data-m3=meteostanice] .m3-postup ol{order:1}}
/* čtyři přístroje vedle sebe: celé názvy by se kryly, v rozloženém obraze jsou proto jen čísla, názvy mají tlačítka dílů */
[data-m3=meteostanice] .m3-jmeno i{display:none}[data-m3=meteostanice] .m3-popisky .m3-jmeno{padding:0;border-radius:50%}
@media(min-width:641px) and (max-width:999px){.m3[data-m3=meteostanice] .m3-postup ol{display:grid;grid-template-columns:repeat(4,1fr);width:100%}.m3[data-m3=meteostanice] .m3-postup li+li::before{content:none}.m3[data-m3=meteostanice] .m3-postup li button{width:100%;font-size:.95rem;padding:.3rem .4rem}}
@media(max-width:640px){.m3[data-m3=meteostanice] .m3-postup{flex-wrap:nowrap}.m3[data-m3=meteostanice] .m3-postup ol{flex:1 1 0}.m3 .ms-panel{padding:.25rem .4rem;gap:.3rem;display:grid;grid-template-columns:repeat(6,1fr)}.m3 .ms-panel button{grid-column:span 2;padding:.2rem .3rem;font-size:.9rem}.m3 .ms-panel :is([data-ms=dvere],[data-ms=smer]){grid-column:span 3}.m3 .ms-panel .ms-udaje{grid-column:1/-1}.m3 .ms-vitr{padding:0 .5rem}.m3 .ms-udaje{font-size:.88rem}}`;
const tl = (co, text, stisk) => `<button type="button" data-ms="${co}"${stisk == null ? '' : ` aria-pressed="${stisk}"`}>${text}</button>`;
const panel = `<div class="ms-vitr"><style>${STYL}</style><label>Vítr<input type="range" min="0" max="${NEJSILNEJSI}" step="1" value="2" data-ms="vitr" aria-label="Síla větru" /></label></div><div class="ms-panel" role="group" aria-label="Počasí na stanici">${tl('slunce', 'Slunečno', true)}${tl('dest', 'Déšť', false)}${tl('den', 'Nový den')}${tl('dvere', 'Otevřít budku')}${tl('smer', 'Jiný směr větru')}<p class="ms-udaje"><span>Čas: <b data-udaj="cas"></b></span><span>Vítr: <b data-udaj="vitr"></b></span><span>Srážky: <b data-udaj="mm"></b></span><span>Slunce svítilo: <b data-udaj="svit"></b></span></p></div>`;

export const popis = {
	id: 'meteostanice',
	nadpis: 'Meteorologická stanice',
	uvod: 'Vyzkoušej si přístroje, kterými meteorologové měří počasí. Měň vítr, pusť déšť a otevři budku.',
	zjednoduseni: 'Model je zjednodušený. Přístroje stojí blízko sebe, ve skutečnosti je stanice větší. Srážkoměr a heliograf jsou zvětšené a stožár je nižší. Srážkoměr má v modelu vyříznutou stěnu, abys viděl dovnitř. Den tu ubíhá rychle: jedna hodina trvá 2 sekundy. Kříž anemometru se ale točí opravdovou rychlostí, takže jeho otáčky můžeš počítat. Pomáhá ti oranžová miska. Rozložený model ukazuje přístroje a jejich části oddálené od sebe, takhle stanice nepracuje.',
	popisObrazu: 'Trojrozměrný model meteorologické stanice: bílá budka s teploměrem a vlhkoměrem, stožár s anemometrem a korouhví, heliograf a srážkoměr.',
	nazevDilu: 'Přístroje a jejich části',
	vyzva: ['Klepni na přístroj', 'Přiblíží se. Klepnutím vedle něj nebo na ↺ se vrátíš k celé stanici.'],
	bez: ['rez'],
	panel,
	dily: [
		dil('budka', 'Meteorologická budka', 'stojí', '#f1f3f5', 'Je bílá, aby odrážela sluneční záření a nezahřívala se. Stojí na volném prostranství, daleko od budov a stromů.'),
		dil('teplomer', 'Teploměr', 'v budce', '#ff8787', 'Měří teplotu vzduchu. Je v budce ve stínu, 2 m nad zemí.'),
		dil('vlhkomer', 'Vlhkoměr', 'v budce', '#74c0fc', 'Měří vlhkost vzduchu.'),
		dil('stozar', 'Stožár', 'stojí', '#ced4da', 'Drží anemometr a korouhev.'),
		dil('kriz', 'Anemometr', 'otáčí se', '#ffa94d', 'Měří rychlost větru. Vítr roztáčí miskový kříž. Čím rychlejší je vítr, tím víc otáček udělá za stejný čas.'),
		dil('korouhev', 'Korouhev', 'natáčí se', '#ffd43b', 'Ukazuje směr větru. Její hrot míří tam, odkud vítr fouká.'),
		dil('srazkomer', 'Srážkoměr', 'stojí', '#a9b4be', 'Zachytává dešťovou vodu a nálevkou ji odvádí do odměrné nádoby.'),
		dil('odmerka', 'Odměrná nádoba', 'plní se', '#66d9e8', 'Na stupnici se čte množství srážek v milimetrech. Sníh se nechá roztát a změří se jako voda.'),
		dil('heliograf', 'Heliograf', 'stojí', '#b197fc', 'Zaznamenává, jak dlouho během dne svítilo slunce. Skleněná koule funguje jako lupa.'),
		dil('papir', 'Proužek papíru', 'propaluje se', '#ffec99', 'Koule na něj soustředí sluneční paprsky a ty propálí stopu. Čím delší stopa, tím déle slunce svítilo.'),
	],
	kroky: [
		krok('Bílá budka', ['budka'], { pocasi: 'slunce', vitr: 1, dvere: false }, 'Bílá barva odráží sluneční záření, a budka se proto nezahřívá. Její stěny propouštějí vzduch.'),
		krok('Uvnitř budky', ['teplomer', 'vlhkomer'], { pocasi: 'slunce', vitr: 1, dvere: true }, 'Dveře jsou otevřené. Teploměr měří teplotu vzduchu ve stínu, 2 m nad zemí. Vlhkoměr měří vlhkost vzduchu.'),
		krok('Slabý vítr', ['kriz'], { pocasi: 'slunce', vitr: 1, dvere: false }, 'Vítr roztáčí miskový kříž anemometru. Rychlost větru se určuje podle počtu otáček za časový úsek.'),
		krok('Silný vítr', ['kriz'], { pocasi: 'slunce', vitr: 4, dvere: false }, 'Vítr zesílil. Kříž se teď za stejný čas otočí čtyřikrát víc než při slabém větru.'),
		krok('Směr větru', ['korouhev'], { pocasi: 'slunce', vitr: 3, dvere: false, otoc: true }, 'Vítr změnil směr a korouhev se natočila podle něj. Její hrot míří tam, odkud vítr fouká.'),
		krok('Prší', ['srazkomer', 'odmerka'], { pocasi: 'dest', vitr: 1, dvere: false, od: 0 }, 'Nálevka odvádí dešťovou vodu do odměrné nádoby. Na stupnici čteme, kolik milimetrů napršelo.'),
		krok('Svítí slunce', ['heliograf', 'papir'], { pocasi: 'slunce', vitr: 1, dvere: false, od: 0 }, 'Skleněná koule soustředí sluneční paprsky na proužek papíru za sebou. Paprsky do něj propalují stopu.'),
		krok('Slunce zašlo', ['papir'], { pocasi: 'dest', vitr: 1, dvere: false, od: 4 }, 'Dopoledne svítilo slunce, teď prší. Stopa už nepřibývá. Její délka ukazuje, jak dlouho slunce svítilo.'),
	],
	pohled: { slozeny: [-18, 11], rozlozeny: [0, 9] },
	nahrada,
};
