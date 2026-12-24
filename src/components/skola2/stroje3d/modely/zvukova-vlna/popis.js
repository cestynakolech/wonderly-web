// Vlna a ladička: texty a nastavení pro dvě stránky. Bez three.js, aby šly použít i při sestavení stránky.
// Texty vycházejí jen z výkladu stránek Kmitání a vlnění a Zvuk, vznik a šíření zvuku, 8. ročník.
import { nahrada } from './nahrada.js';

const dil = (id, nazev, pohyb, barva, varianty, veta) => ({ id, nazev, pohyb, barva, varianty, veta, rozlozeni: [0, 0, 0], stitek: 'nahore' });
/** stav: co má model v kroku udělat, viz zacniKrok v model.js */
const krok = (varianta, nazev, dily, stav, veta) => ({ varianta, nazev, dily, stav, veta });
const STYL = `.m3 .zv-panel{border:2px solid #2b2a26;border-radius:10px;background:#fff;color:#2b2a26;padding:.3rem .7rem;margin:0;font-weight:700;display:flex;flex-wrap:wrap;gap:.1rem 1.6rem}.m3 .zv-panel span{white-space:nowrap}
@media(min-width:1000px){.m3 .zv-panel{grid-column:1/3}}
@media(max-width:640px){.m3 .zv-panel{order:0;padding:.2rem .5rem;gap:.1rem 1.2rem}}`;

const Z = ['zavazi'], L = ['pricne'], P = ['podelne'], VZ = ['vzduch'], VSE = ['vzduch', 'vakuum'];
export const NASTAVENI = {
	zvuk: {
		nadpis: 'Ladička a zvuková vlna',
		uvod: 'Uhoď do ladičky a sleduj, co dělají částice vzduchu. Pak zkus vyšší tón a vakuum.',
		zjednoduseni: 'Model je zjednodušený a hodně zpomalený: skutečná ladička s komorním tónem „a“ kmitne 440krát za sekundu. Pohyb ladičky i částic je mnohem větší než ve skutečnosti a částic je tu jen málo. Zvuk se šíří na všechny strany, model ukazuje jednu vodorovnou vrstvu vzduchu a vpředu ji nekreslí, aby byla vidět ladička. Tmavší barva znamená, že jsou částice blíž u sebe. Skutečná ladička i její zvuk postupně slábnou, to model neukazuje.',
		popisObrazu: 'Trojrozměrný model ladičky, kolem které jsou částice vzduchu. Od kmitající ladičky se šíří zhuštění a zředění částic.',
		nazevVariant: 'Kde ladička zní', varianty: [{ id: 'vzduch', nazev: 'Ve vzduchu' }, { id: 'vakuum', nazev: 'Ve vakuu' }], vychoziVarianta: 'vzduch',
		nazevRychlosti: 'Tón', rychlosti: [{ nasobek: 1, nazev: 'Hluboký', vychozi: true }, { nasobek: 2, nazev: 'Vysoký' }],
		textChodu: ['▶ Uhodit do ladičky', '■ Chytit ladičku'],
		vyzva: ['Vyzkoušej to', 'Uhoď do ladičky, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'],
		pohled: { slozeny: [-12, 30], rozlozeny: [-12, 30] },
		dily: [
			dil('ladicka', 'Ladička', 'chvěje se', '#adb5bd', VSE, 'Je to zdroj zvuku. Po úderu se její ramena chvějí.'),
			dil('podstavec', 'Podstavec', 'stojí', '#c79a63', VSE, 'Drží ladičku.'),
			dil('vzduch', 'Částice vzduchu', 'kmitají', '#4c9be8', VZ, 'Chvějící se ladička je střídavě stlačuje a zřeďuje.'),
			dil('castice', 'Označená částice', 'kmitá na místě', '#e03131', VZ, 'Je to jedna z částic vzduchu, jen obarvená. Kmitá sem a tam kolem svého místa na černé tyčce.'),
		],
		kroky: [
			krok('vzduch', 'Ladička se chvěje', ['ladicka'], { jak: 'zacatek', ton: 1 }, 'Po úderu se ramena ladičky chvějí. Střídavě stlačují a zřeďují částice vzduchu kolem sebe.'),
			krok('vzduch', 'Zhuštění a zředění', ['vzduch'], { jak: 'drz', faze: 0.5, ton: 1 }, 'V místě zhuštění jsou částice blíž u sebe, v místě zředění dál od sebe.'),
			krok('vzduch', 'Tlaková vlna', ['vzduch', 'ladicka'], { jak: 'jede', ton: 1 }, 'Zhuštění a zředění postupují od ladičky dál. To je tlaková vlna a my ji slyšíme jako zvuk.'),
			krok('vzduch', 'Částice neputuje', ['castice'], { jak: 'jede', ton: 1 }, 'Sleduj červenou částici. Jen kmitá kolem svého místa. Dál postupuje vlna, ne částice.'),
			krok('vzduch', 'Vyšší frekvence', ['ladicka', 'vzduch'], { jak: 'jede', ton: 2 }, 'Jiná ladička kmitá s vyšší frekvencí. Slyšíme vyšší tón. Zhuštění jsou blíž za sebou.'),
			krok('vakuum', 'Ve vakuu', ['ladicka'], { jak: 'zacatek', ton: 1 }, 'Ladička se chvěje, ale nejsou tu žádné částice, které by se zhušťovaly a zřeďovaly. Zvuk se ve vakuu nešíří.'),
		],
	},
	kmitani: {
		nadpis: 'Od kmitání k vlně',
		uvod: 'Začni závažím na pružině. Pak rozkmitej lano a částice a sleduj, jak se kmitání šíří dál.',
		zjednoduseni: 'Model je zjednodušený: částic je málo a jsou mnohem větší než ve skutečnosti. Tření ukazuje jen krok Tlumené kmitání. Lano i řada částic pokračují vpravo dál, nakreslený je jen kus. U podélného vlnění znamená tmavší barva, že jsou částice blíž u sebe.',
		popisObrazu: 'Trojrozměrný model závaží na pružině. Dá se přepnout na příčné vlnění lana a na podélné vlnění částic.',
		nazevVariant: 'Co chceš vidět', varianty: [{ id: 'zavazi', nazev: 'Závaží na pružině' }, { id: 'pricne', nazev: 'Příčné vlnění' }, { id: 'podelne', nazev: 'Podélné vlnění' }], vychoziVarianta: 'zavazi',
		textChodu: ['▶ Spustit', '■ Zastavit obraz'],
		vyzva: ['Vyzkoušej to', 'Klepni na Spustit, nebo pusť kroky. Klepnutím do modelu zjistíš, co v něm je.'],
		panel: `<p class="zv-panel"><style>${STYL}</style><span data-zv="cas">Čas: 0 s</span><span data-zv="kmitu">Počet kmitů: 0</span></p>`,
		pohled: { slozeny: [-14, 9], rozlozeny: [-14, 9] },
		dily: [
			dil('zavazi', 'Závaží', 'kmitá', '#e8590c', Z, 'Opakovaně se vychyluje z rovnovážné polohy a vrací se zpět.'),
			dil('pruzina', 'Pružina', 'natahuje se', '#868e96', Z, 'Drží závaží a při kmitání se natahuje a zkracuje.'),
			dil('deska', 'Deska se značkami', 'stojí', '#f1e4c8', Z, 'Prostřední čára je rovnovážná poloha. Krajní čáry jsou krajní polohy závaží.'),
			dil('stojan', 'Stojan', 'stojí', '#5c677d', Z, 'Drží pružinu.'),
			dil('zdroj', 'Zdroj kmitání', 'nahoru a dolů', '#f08c00', L, 'Rozkmitá konec lana. Kmitání se pak šíří po laně dál.'),
			dil('lano', 'Částice lana', 'nahoru a dolů', '#4c9be8', L, 'Každá kmitá kolmo na směr šíření, jen s malým zpožděním za předchozí.'),
			dil('castice', 'Označené částice', 'kmitají stejně', '#e03131', L, 'Kmitají na svém místě na černé tyčce. Jsou od sebe vzdálené jednu vlnovou délku, a proto kmitají stejně.'),
			dil('pist', 'Deska', 'sem a tam', '#f08c00', P, 'Je to zdroj kmitání. Střídavě stlačuje a zřeďuje částice před sebou.'),
			dil('rada', 'Částice', 'sem a tam', '#4c9be8', P, 'Kmitají ve směru šíření. Místy jsou nahuštěné a místy zředěné.'),
			dil('jedna', 'Označená částice', 'kmitá na místě', '#e03131', P, 'Je to jedna z částic, jen obarvená. Kmitá sem a tam kolem svého místa na černé tyčce.'),
		],
		kroky: [
			krok('zavazi', 'Rovnovážná poloha', ['zavazi', 'deska'], { jak: 'klid' }, 'Závaží visí v klidu. Místo, kde je v klidu, je rovnovážná poloha.'),
			krok('zavazi', 'Kmit', ['zavazi'], { jak: 'kmit', doT: 1, tempo: 1 / 3 }, 'Závaží jsme stáhli dolů a pustili. Z jedné krajní polohy jde do druhé a zpět, to je kmit. Cesta jen jedním směrem je kyv. Pohyb je zpomalený.'),
			krok('zavazi', 'Amplituda', ['zavazi', 'deska'], { jak: 'kmit', doT: 0.5, tempo: 1 / 2, znacka: 'amplituda' }, 'Závaží je v krajní poloze. Velikost největší výchylky z rovnovážné polohy je amplituda.'),
			krok('zavazi', 'Perioda a frekvence', ['zavazi', 'pruzina'], { jak: 'kmita' }, 'Jeden kmit trvá 1 sekundu, perioda je T = 1 s. Za 1 sekundu proběhne 1 kmit, frekvence je f = 1 Hz.'),
			krok('zavazi', 'Tlumené kmitání', ['zavazi'], { jak: 'kmita', tlumi: true }, 'Výchylka se kvůli tření postupně zmenšuje, až se závaží zastaví.'),
			krok('pricne', 'Příčné vlnění', ['lano', 'zdroj'], { jak: 'zacatek' }, 'Kmitání se šíří po laně dál, vznikají kopečky a údolí. Částice lana kmitají kolmo na směr šíření a nikam neputují.'),
			krok('pricne', 'Vlnová délka', ['castice'], { jak: 'drz', faze: 0.75, znacka: 'lambda' }, 'Obě červené částice kmitají stejně. Nejmenší taková vzdálenost je vlnová délka. Rychlost je 2 m/s a perioda 3 s: λ = v · T = 2 · 3 = 6 m.'),
			krok('podelne', 'Podélné vlnění', ['rada', 'jedna'], { jak: 'jede' }, 'Částice kmitají ve směru šíření. Nahuštění a zředění postupují dál, částice jen kmitají kolem svých míst. Tak se šíří i zvuk.'),
		],
	},
};

export function popisPro(nastaveni = 'zvuk') {
	const p = NASTAVENI[nastaveni]; if (!p) throw new Error('Neznámé nastavení vlny: ' + nastaveni);
	return { id: 'zvukova-vlna' + (nastaveni === 'zvuk' ? '' : '--' + nastaveni), nastaveni, bez: ['rez', 'rozlozeni'], nazevDilu: 'Co v modelu vidíš', ...p, nahrada: () => nahrada(nastaveni) };
}
export const popis = popisPro('zvuk');
