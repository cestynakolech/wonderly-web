// Slunce, Země, Měsíc: texty, díly a kroky. Bez three.js.
// Opora: výklad stránky Stín a fáze Měsíce, 7. ročník, a popis původní prezentace (Světelné jevy 7, Cosmic Shadows).
import { nahrada } from './nahrada.js';
import { panel } from './panel.js';

const F = 'faze', M = 'mine', Z = 'zatmeni';
const dil = (id, nazev, pohyb, barva, varianty, veta) => ({ id, nazev, pohyb, barva, varianty, veta, rozlozeni: [0, 0, 0], stitek: 'nahore' });
const krok = (varianta, nazev, dily, faze, stoj, trvani, veta) => ({ varianta, nazev, dily, faze, stoj, trvani, veta, rez: false });

export const popis = {
	id: 'slunce-zeme-mesic',
	nadpis: 'Slunce, Země a Měsíc ve 3D',
	uvod: 'Nech Měsíc obíhat kolem Země a v okénku sleduj, jak ho právě vidíme na obloze. Potom zjisti, kdy nastane zatmění.',
	zjednoduseni: 'Pozor: na Slunce se dívej jen přes ochranné brýle, i při zatmění. '
		+ 'Model není v měřítku. Slunce je ve skutečnosti mnohem větší a mnohem dál, i Měsíc je od Země dál. Sklon dráhy Měsíce je zvětšený, aby byl vidět. Otáčení Země a její cestu kolem Slunce model neukazuje. Tvary D a C platí při pohledu od nás, ze severní polokoule Země.',
	popisObrazu: 'Trojrozměrný model Slunce, Země a Měsíce. Měsíc obíhá kolem Země a jeho polovina přivrácená ke Slunci je osvětlená. V okénku je pohled ze Země.',
	nazevVariant: 'Co chceš vidět',
	varianty: [{ id: F, nazev: 'Fáze Měsíce' }, { id: M, nazev: 'Bez zatmění' }, { id: Z, nazev: 'Zatmění' }],
	vychoziVarianta: F,
	bez: ['rez', 'rozlozeni'],
	chodRusiKrok: true,
	textChodu: ['▶ Spustit oběh', '■ Zastavit'],
	panel: panel(),
	nazevDilu: 'Co v modelu vidíš',
	vyzva: ['Spusť oběh Měsíce', 'Nebo posuň Měsíc posuvníkem. Klepnout můžeš i na Slunce, Zemi a další části modelu.'],
	dily: [
		dil('slunce', 'Slunce', 'svítí', '#ffd43b', [F, M, Z], 'Osvětluje Zemi i Měsíc. Vždy svítí jen na tu polovinu, která je k němu přivrácená.'),
		dil('zeme', 'Země', 'odtud se díváme', '#4dabf7', [F, M, Z], 'Měsíc obíhá kolem ní. Jak ho ze Země právě vidíme, ukazuje okénko v obraze.'),
		dil('mesic', 'Měsíc', 'sám nesvítí', '#dee2e6', [F, M, Z], 'Vidíme jen tu část, kterou osvětluje Slunce. Osvětlená je pořád polovina, ale ze Země z ní vidíme pokaždé jinak velký kus.'),
		dil('draha', 'Dráha Měsíce', 'kolem Země', '#ffa94d', [F, M, Z], 'Celý cyklus fází, od novu k dalšímu novu, trvá necelých 30 dní.'),
		dil('rovina', 'Rovina dráhy Země', 'myšlená plocha', '#91a7ff', [M], 'V téhle rovině Země obíhá kolem Slunce. Měsíc v ní neobíhá, jeho dráha je nakloněná.'),
		dil('stinZeme', 'Stín Země', 'bez světla', '#5c6bc0', [M, Z], 'Prostor za Zemí, kam ze Slunce nedopadá žádné světlo. Když do něj vstoupí Měsíc, nastane zatmění Měsíce.'),
		dil('stinMesice', 'Stín Měsíce', 'bez světla', '#868e96', [M, Z], 'Prostor za Měsícem, kam ze Slunce nedopadá žádné světlo. Kde se dotkne Země, tam je úplné zatmění Slunce.'),
		dil('polostin', 'Polostín', 'jen část světla', '#b197fc', [Z], 'Sem dopadá světlo jen z části Slunce. Kdo na Zemi stojí v polostínu Měsíce, vidí částečné zatmění Slunce.'),
	],
	kroky: [
		krok(F, 'Nov', ['mesic'], [0.875, 1], 1, 3, 'Měsíc je mezi Zemí a Sluncem. Osvětlenou polovinu má odvrácenou od nás, a proto ho nevidíme.'),
		krok(F, 'První čtvrť', ['mesic'], [0.125, 0.375], 0.25, 3, 'Měsíc dorůstá. Ze Země vidíme osvětlenou jeho pravou stranu. Má tvar písmene D.'),
		krok(F, 'Úplněk', ['mesic'], [0.375, 0.625], 0.5, 3, 'Země je mezi Sluncem a Měsícem. Vidíme celou osvětlenou polovinu Měsíce.'),
		krok(F, 'Poslední čtvrť', ['mesic'], [0.625, 0.875], 0.75, 3, 'Měsíc couvá. Ze Země vidíme osvětlenou jeho levou stranu. Má tvar písmene C.'),
		krok(M, 'Bez zatmění', ['draha', 'stinZeme'], [0.375, 0.625], 0.5, 4, 'Je úplněk, ale zatmění nenastalo. Dráha Měsíce je nakloněná, a tak Měsíc prošel mimo stín Země.'),
		krok(Z, 'Zatmění Měsíce', ['mesic', 'stinZeme'], [0.42, 0.58], 0.5, 6, 'Je úplněk a Měsíc vstoupil do stínu Země. Ztmavne nebo zčervená. Dívat se můžeš pouhým okem.'),
		krok(Z, 'Zatmění Slunce', ['mesic', 'stinMesice'], [0.92, 1], 1, 6, 'Je nov, Měsíc zakryl Slunce a jeho stín dopadl na malé místo na Zemi. Dívej se jen přes ochranné brýle.'),
	],
	pohled: { slozeny: [-8, 30], rozlozeny: [-8, 30] },
	nahrada,
};
