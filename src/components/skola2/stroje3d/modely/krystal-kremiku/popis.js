// Krystal křemíku a dioda: texty a kroky dvou nastavení. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu stránek Polovodiče, vlastní vodivost polovodičů a Polovodiče typu N a P, dioda (9. ročník).
import { nahrada } from './nahrada.js';

const dil = (id, nazev, pohyb, barva, veta, varianty) => ({ id, nazev, pohyb, barva, veta, ...(varianty && { varianty }), rozlozeni: [0, 0, 0], stitek: 'nahore' });
// zdroj = spínač je sepnutý, otoceno = zdroj je otočený; v těchto stavech krok začíná
const krok = (varianta, nazev, dily, stav, veta) => ({ varianta, nazev, dily, ...stav, veta });
const MRIZ = ['n', 'p'], VRSTVY = ['dioda', 'led'];
const STYL = '<style>@media(max-width:640px){.m3[data-m3^=krystal-kremiku] .m3-varianta button{flex:1 1 auto}}</style>';

export const NASTAVENI = {
	vlastni: {
		nadpis: 'Krystal křemíku zevnitř',
		uvod: 'Zahřej krystal a sleduj, jak se z vazby uvolní elektron a zůstane po něm díra. Pak zapoj zdroj.',
		zjednoduseni: 'Model je zjednodušený. Ukazuje jen malý kousek krystalu, nedokreslené vazby na okraji vedou k dalším atomům. Volný elektron je stejný jako elektron ve vazbě, větší je jen proto, aby byl dobře vidět. Díra není předmět, je to prázdné místo ve vazbě. Atomů je v krystalu nesmírně mnoho a za běžných teplot se elektron uvolní jen velmi vzácně, tady je to vidět mnohem častěji.',
		popisObrazu: 'Trojrozměrný model krystalu křemíku mezi dvěma elektrodami. Každý atom má čtyři vazby. Dole je zdroj se spínačem.',
		vyzva: ['Vyzkoušej to', 'Přepínej teplotu krystalu, zapoj zdroj, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'],
		nazevVariant: 'Krystal je',
		varianty: [{ id: 'studeny', nazev: 'Studený' }, { id: 'zahraty', nazev: 'Zahřátý' }, { id: 'horky', nazev: 'Horký' }],
		vychoziVarianta: 'studeny',
		proud: 'Zapojit zdroj',
		dily: [
			dil('atomy', 'Atomy křemíku', 'kmitají', '#8fa7bf', 'Atom křemíku má 4 valenční elektrony. V krystalu je spojený se 4 dalšími atomy. Čím vyšší je teplota, tím rychleji atomy kmitají.'),
			dil('vazby', 'Vazby', 'drží atomy pohromadě', '#adb5bd', 'Každou vazbu tvoří dvojice elektronů, z nichž každý patří jednomu atomu. Vazba je velmi pevná, jako u diamantu.'),
			dil('valencni', 'Elektrony ve vazbách', 'nejsou volné', '#74a9e0', 'Valenční elektrony jsou součástí pevných vazeb a nemohou se volně pohybovat.'),
			dil('volne', 'Volné elektrony', 'záporné', '#1c6fe0', 'Volný elektron získal víc energie a vytrhl se z vazby. Se zdrojem se pohybuje ke kladnému pólu.'),
			dil('diry', 'Díry', 'jako kladné částice', '#2b8a3e', 'Díra je volné místo po elektronu. Když ji zaplní volný elektron, díra zanikne.'),
			dil('zdroj', 'Zdroj a dráty', 'zapoj ho tlačítkem', '#ffa94d', 'Zdroj má kladný a záporný pól. Drátem se pohybují elektrony od záporného pólu ke kladnému.'),
		],
		kroky: [
			krok('studeny', 'Čtyři sousedé', ['atomy'], { zdroj: false, duraz: 'sousede' }, 'Každý atom křemíku je v krystalu spojený se 4 dalšími atomy. Otoč model: sousedé nejsou v jedné rovině, ale kolem dokola.'),
			krok('studeny', 'Elektrony ve vazbách', ['valencni', 'vazby'], { zdroj: false, duraz: 'elektrony' }, 'Atom křemíku má 4 valenční elektrony. V každé vazbě je dvojice elektronů, z každého atomu jeden.'),
			krok('studeny', 'Studený krystal', ['valencni', 'zdroj'], { zdroj: true }, 'Zdroj je zapojený, ale krystal je studený. Všechny elektrony drží ve vazbách, žádný není volný. Proud téměř neprochází.'),
			krok('zahraty', 'Volný elektron a díra', ['volne', 'diry'], { zdroj: false }, 'Atomy kmitají rychleji. Elektron, který získá víc energie, se vytrhne z vazby. Vznikne pár: volný elektron a díra.'),
			krok('zahraty', 'Díra se posouvá', ['diry', 'valencni'], { zdroj: false, preskok: true }, 'Do díry přeskočí elektron z vazby poblíž. Nová díra je na místě, které opustil. Díra se posouvá opačným směrem než elektrony.'),
			krok('zahraty', 'Zdroj je zapojený', ['volne', 'diry', 'zdroj'], { zdroj: true }, 'Volné elektrony se pohybují ke kladnému pólu zdroje, díry k zápornému. Elektrický proud tvoří pohyb elektronů i děr.'),
			krok('horky', 'Vyšší teplota', ['volne', 'diry'], { zdroj: true }, 'Při vyšší teplotě vzniká víc volných elektronů a děr. Křemík má menší odpor a vede proud lépe.'),
		],
	},
	dioda: {
		nadpis: 'Typ N, typ P a dioda zevnitř',
		uvod: 'Podívej se, co s křemíkem udělá příměs. Pak typ N a typ P spoj a otáčej zdroj.',
		zjednoduseni: 'Model je zjednodušený. Příměsi je ve skutečnosti velmi málo, tady jsou její atomy blízko u sebe, aby byly vidět. U diody už atomy nekreslíme, jen volné elektrony a díry. Vrstvy uvnitř LED jsou ve skutečnosti mnohem menší. Kousek typu N i typu P je navenek neutrální, písmeno říká, kterých nositelů náboje je v něm víc.',
		popisObrazu: 'Trojrozměrný model polovodiče mezi dvěma elektrodami se zdrojem. Dá se přepnout na krystal s příměsí typu N, typu P, na přechod PN a na svítivou diodu.',
		vyzva: ['Vyzkoušej to', 'Vyber, co chceš vidět, a zkus otočit zdroj. Klepnutím do modelu zjistíš, co v něm je.'],
		nazevVariant: 'Ukaž',
		varianty: [{ id: 'n', nazev: 'Typ N' }, { id: 'p', nazev: 'Typ P' }, { id: 'dioda', nazev: 'Přechod PN' }, { id: 'led', nazev: 'LED' }],
		vychoziVarianta: 'n',
		proud: 'Otočit zdroj',
		dily: [
			dil('kremik', 'Atomy křemíku', '4 valenční elektrony', '#8fa7bf', 'Atom křemíku má 4 valenční elektrony, v každé své vazbě jeden.', MRIZ),
			dil('fosfor', 'Atomy fosforu', '5 valenčních elektronů', '#e8730c', 'Fosfor má o 1 valenční elektron víc než křemík. Čtyři jsou ve vazbách, pátý se pohybuje volně.', ['n']),
			dil('hlinik', 'Atomy hliníku', '3 valenční elektrony', '#9c36b5', 'Hliník má o 1 valenční elektron méně než křemík. Do jedné vazby mu elektron chybí a vznikne díra.', ['p']),
			dil('vazby', 'Vazby s elektrony', 'drží atomy pohromadě', '#adb5bd', 'Vazbu tvoří dvojice elektronů, z každého atomu jeden.', MRIZ),
			dil('typn', 'Vrstva typu N', 'převládají elektrony', '#ffb3c1', 'N znamená negativní. Proud v ní nesou hlavně volné elektrony.', VRSTVY),
			dil('typp', 'Vrstva typu P', 'převládají díry', '#ecd6a0', 'P znamená pozitivní. Proud v ní nesou hlavně díry.', VRSTVY),
			dil('hradlova', 'Hradlová vrstva', 'mění šířku', '#868e96', 'Je na styku typu N a typu P. Když se zužuje, proud teče. Když se rozšiřuje, proud neteče.', VRSTVY),
			dil('elektrony', 'Volné elektrony', 'záporné', '#1c6fe0', 'Přitahuje je kladný pól zdroje.', ['n', 'dioda', 'led']),
			dil('diry', 'Díry', 'jako kladné částice', '#2b8a3e', 'Posouvají se k zápornému pólu zdroje. Díra je volné místo ve vazbě, do kterého může přeskočit elektron.', ['p', 'dioda', 'led']),
			dil('pouzdro', 'Pouzdro LED', 'propouští světlo', '#ffe8a3', 'Kryje vrstvy polovodiče. V modelu je rozříznuté, přední půlka chybí.', ['led']),
			dil('zdroj', 'Zdroj a dráty', 'otoč ho tlačítkem', '#ffa94d', 'Drátem se pohybují elektrony od záporného pólu ke kladnému.'),
		],
		kroky: [
			krok('n', 'Příměs fosforu', ['fosfor', 'elektrony'], { zdroj: false }, 'Fosfor má 5 valenčních elektronů, o 1 víc než křemík. Všechny vazby jsou už obsazené, a proto je elektron navíc volný.'),
			krok('n', 'Typ N vede proud', ['elektrony', 'zdroj'], { zdroj: true }, 'Volné elektrony se pohybují ke kladnému pólu zdroje. Proud nesou hlavně ony. N znamená negativní.'),
			krok('p', 'Příměs hliníku', ['hlinik', 'diry'], { zdroj: false }, 'Hliník má 3 valenční elektrony, o 1 méně než křemík. Do jedné vazby elektron chybí. To je díra navíc.'),
			krok('p', 'Typ P vede proud', ['diry', 'zdroj'], { zdroj: true }, 'Elektrony přeskakují do děr, a tak se díry posouvají k zápornému pólu. Proud nesou hlavně díry. P znamená pozitivní.'),
			krok('dioda', 'Propustný směr', ['hradlova', 'zdroj'], { zdroj: true }, 'Typ N je připojený k zápornému pólu, typ P ke kladnému. Hradlová vrstva se zužuje a proud prochází.'),
			krok('dioda', 'Závěrný směr', ['hradlova', 'zdroj'], { zdroj: true, otoceno: true }, 'Zdroj je otočený. Volné elektrony i díry se přesunou k okrajům, hradlová vrstva se rozšiřuje a proud neprochází.'),
			krok('led', 'LED svítí', ['elektrony', 'diry'], { zdroj: true }, 'V propustném směru volné elektrony zaplňují díry. Uvolní se energie ve formě světla. Otoč zdroj a LED zhasne.'),
		],
	},
};

export function popisPro(nastaveni = 'vlastni') {
	return {
		id: nastaveni === 'vlastni' ? 'krystal-kremiku' : 'krystal-kremiku--' + nastaveni, ...NASTAVENI[nastaveni],
		bez: ['rez', 'rozlozeni'], panel: STYL, pohled: { slozeny: [-13, 12], rozlozeny: [-13, 12] }, nahrada: () => nahrada(nastaveni),
	};
}
export const popis = popisPro('vlastni');
