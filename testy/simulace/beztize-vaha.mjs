#!/usr/bin/env node
// Ověření BeztizeVahaSimulace.astro: váha v padající kabině.
//
// Nejtišeji by tu lhala fyzika: kdyby s klesajícím údajem váhy klesala i gravitační síla,
// kdyby váha ukazovala méně už při stálé rychlosti, nebo kdyby kabina jela jinak, než
// odpovídá údaji na váze. Test proto zrychlení MĚŘÍ z nakreslených poloh kabiny a sílu
// z něj počítá sám (50 kg, 10 N/kg); funkce komponenty k tomu nepoužívá.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const zdroj = readFileSync(process.argv[2] ?? 'src/components/skola2/BeztizeVahaSimulace.astro', 'utf8');
const skript = zdroj.match(/<script>([\s\S]*?)<\/script>/)[1];
const html = zdroj.slice(zdroj.indexOf('<section'), zdroj.indexOf('<script>'));

let chyb = 0;
const ok = (podminka, popis) => {
	console.log(`${podminka ? '✅' : '❌'} ${popis}`);
	if (!podminka) chyb++;
};
const blizko = (a, b, o) => Math.abs(a - b) <= o;

// Každé spuštění má vlastní hodiny; snímky animace pouští test po 20 ms.
function spust(omezitPohyb = false) {
	const prvky = new Map();
	let cas = 1000;
	let fronta = [];
	const prvek = (id) => {
		if (!prvky.has(id)) {
			const znacka = zdroj.match(new RegExp(`<[^>]*id="${id}"[^>]*>`));
			if (!znacka) throw new Error(`Skript sahá na id, které v komponentě není: ${id}`);
			prvky.set(id, {
				id, atributy: {}, textContent: '', posluchaci: {},
				hidden: /\shidden[\s>]/.test(znacka[0]),
				value: (znacka[0].match(/\svalue="([^"]*)"/) || [])[1] ?? '',
				setAttribute(k, v) { this.atributy[k] = String(v); },
				addEventListener(e, f) { (this.posluchaci[e] ||= []).push(f); },
			});
		}
		return prvky.get(id);
	};
	const sandbox = {
		document: { getElementById: prvek }, console, Math,
		performance: { now: () => cas },
		requestAnimationFrame: (f) => { fronta.push(f); },
		matchMedia: (dotaz) => ({ matches: omezitPohyb && dotaz.includes('reduce') }),
	};
	vm.createContext(sandbox);
	vm.runInContext(skript, sandbox);
	const atr = (id, k) => prvek(id).atributy[k];
	const posunY = (id) => +atr(id, 'transform').match(/^translate\(\S+ (\S+)\)$/)[1];
	return {
		prvek, atr, posunY,
		klik: (id) => prvek(id).posluchaci.click.forEach((f) => f()),
		text: (id) => prvek(id).textContent.replace(/\u00a0/g, ' '),
		jizda(i) { prvek('btv-jizda').value = String(i); prvek('btv-jizda').posluchaci.input.forEach((f) => f()); },
		posun(ms) {
			for (let t = 0; t < ms; t += 20) {
				cas += 20;
				const ted = fronta;
				fronta = [];
				ted.forEach((f) => f());
			}
		},
		// délka modré šipky v newtonech (80 jednotek = 500 N), schovaná = 0
		sipka() {
			if (atr('btv-sipka-v', 'display') === 'none') return 0;
			const [, shora, hrot] = atr('btv-sipka-v', 'd').match(/^M166 (\S+)H174V\S+H182L170 ([\d.]+)L158/).map(Number);
			return shora === 326 ? ((hrot - shora) * 500) / 80 : NaN;
		},
		mereni: () => [0, 1, 2, 3, 4, 5, 6].map((i) => prvek('btv-m' + i).textContent),
	};
}

const SILY = [500, 500, 400, 300, 200, 100, 0];
const JMENA = ['stojí', 'stálá rychlost', 'zrychluje málo', 'zrychluje víc', 'zrychluje hodně', 'skoro volný pád', 'volný pád'];
const TIPY = ['porad', 'mene', 'nula'];

console.log('— co je na stránce napsané ——');
{
	const viditelne = html.replace(/<!--[\s\S]*?-->/g, '');
	ok(!/m\/s|tlak na váhu|tíha|tíhov/i.test(viditelne + skript.replace(/\/\/.*$/gm, '')), 'žádné m/s², „tlak“ ani „tíha“ v textu pro žáka');
	ok(/id="btv-udaj-g"[^>]*>Gravitační síla: 500 N</.test(html), 'gravitační síla 500 N je napsaná ve scéně');
	ok((viditelne.match(/<td>500 N<\/td>/g) || []).length === 7, 'tabulka má gravitační sílu 500 N ve všech sedmi řádcích');
	ok(!/btv-(sipka|udaj)-g'/.test(skript), 'skript šipku ani údaj gravitační síly nikdy nemění');
	const [, shora, hrot] = html.match(/id="btv-sipka-g" d="M-4 (-?\d+)H4V-?\d+H12L0 (-?\d+)L-12/).map(Number);
	ok(hrot - shora === 80, 'šipka gravitační síly míří dolů a má délku 80 jednotek = 500 N');
}

console.log('\n— výchozí stav a tip ——');
{
	const s = spust();
	ok(s.prvek('btv-jizda').value === '0' && s.text('btv-jizda-popis') === 'stojí', 'začíná se stojící kabinou');
	ok(s.text('btv-displej') === '500 N' && s.text('btv-udaj-v') === 'Síla, kterou tlačíš na váhu: 500 N' && s.sipka() === 500, 'stojící kabina: displej, údaj i šipka 500 N');
	ok(TIPY.every((t) => s.atr('btv-tip-' + t, 'aria-pressed') === 'false'), 'žádný tip není vybraný předem');
	for (const i of [0, 6]) {
		s.jizda(i);
		s.klik('btv-start');
		s.posun(4000);
		ok(s.mereni().every((m) => m === '?') && s.atr('btv-mala', 'y') === '22' && s.text('btv-stav').startsWith('Nejdřív si tipni'), `bez tipu se nic nezměří (${JMENA[i]}) a stránka řekne proč`);
	}
	for (const [k, veta] of [['porad', 'pořád 500 N'], ['mene', 'méně, ale ne nulu'], ['nula', '0 N']]) {
		s.klik('btv-tip-' + k);
		const stisknute = TIPY.filter((t) => s.atr('btv-tip-' + t, 'aria-pressed') === 'true');
		ok(stisknute.join() === k && s.text('btv-stav').startsWith(`Tvůj tip pro volný pád: ${veta}.`), `tip „${veta}“: stisknuté je jen jeho tlačítko`);
		ok(!/správný|jiného|vznášíš/.test(s.text('btv-stav')) && s.prvek('btv-zaver').hidden, `tip „${veta}“: výsledek se předem neprozradí`);
	}
}

console.log('\n— síly a pohyb v každé poloze ——');
const popisy = new Set();
for (let i = 0; i < 7; i++) {
	const j = JMENA[i];
	const s = spust();
	s.klik('btv-tip-porad');
	s.jizda(i);
	popisy.add(s.text('btv-jizda-popis'));
	ok(s.atr('btv-jizda', 'aria-valuetext') === s.text('btv-jizda-popis') && !/\d/.test(s.text('btv-jizda-popis')), `${j}: popis slovy bez čísel, stejný i pro čtečku`);
	ok(s.text('btv-displej') === '500 N' && s.sipka() === 500 && s.atr('btv-lano', 'display') === 'inline' && s.atr('btv-stoji', 'display') === 'inline', `${j}: před měřením kabina visí na laně a váha ukazuje 500 N`);
	ok([1, 2, 3].every((k) => s.atr('btv-znacka-' + k, 'display') === 'none'), `${j}: před měřením nejsou u věže značky`);
	ok(s.text('btv-start').startsWith(i > 1 ? '▶ Pusť' : '▶ Změř'), `${j}: tlačítko říká, co udělá`);
	ok(s.text('btv-napis') === (i === 0 ? 'kabina stojí' : i === 1 ? 'kabina už jede, začni měřit' : 'kabina čeká nahoře'), `${j}: nápis před měřením odpovídá`);
	s.klik('btv-start');

	if (i === 0) {
		ok(s.mereni()[0] === '500 N' && s.atr('btv-mala', 'y') === '22' && s.posunY('btv-sachta') === 0 && s.posunY('btv-clovek') === 326, 'stojí: kabina se nehne a hned se zapíše 500 N');
		ok([1, 2, 3].every((k) => s.atr('btv-znacka-' + k, 'display') === 'none') && s.text('btv-stav').startsWith('Kabina stojí.'), 'stojí: žádné značky a správné vysvětlení');
		continue;
	}

	const polohy = [0];
	let silaSedi = s.text('btv-displej') === SILY[i] + ' N';
	let sachtaSedi = true, clovekSedi = true, lanoSedi = true, znackySedi = true;
	ok(silaSedi && s.text('btv-start').startsWith('⏹'), `${j}: údaj váhy se změní hned po kliknutí`);
	for (let ms = 20; ms < 3000; ms += 20) {
		s.posun(20);
		const t = ms / 1000;
		const d = (+s.atr('btv-mala', 'y') - 22) / 7;
		polohy.push(d);
		if (s.text('btv-displej') !== SILY[i] + ' N' || !blizko(s.sipka(), SILY[i], 0.1) || !s.text('btv-udaj-v').endsWith(`: ${SILY[i]} N`)) silaSedi = false;
		const ubehlo = (((-s.posunY('btv-sachta') - d * 100) % 300) + 450) % 300 - 150;
		if (Math.abs(ubehlo) > 0.2 || s.posunY('btv-sachta') > 0) sachtaSedi = false;
		if (!blizko(s.posunY('btv-clovek'), i === 6 ? 326 - 10 * t : 326, 0.02)) clovekSedi = false;
		if (s.atr('btv-male-lano', 'y2') !== s.atr('btv-mala', 'y') || s.atr('btv-lano', 'display') !== (i === 6 ? 'none' : 'inline') || s.atr('btv-male-lano', 'display') !== (i === 6 ? 'none' : 'inline')) lanoSedi = false;
		if ([1, 2, 3].some((k) => (s.atr('btv-znacka-' + k, 'display') === 'inline') !== t >= k)) znackySedi = false;
	}
	// zrychlení z nakreslených poloh: druhá diference po 1 s
	const a = polohy[100] - 2 * polohy[50] + polohy[0];
	const v0 = polohy[50] - a / 2;
	ok(blizko(50 * (10 - a), SILY[i], 0.5), `${j}: ze zrychlení nakreslené kabiny vychází na váze ${SILY[i]} N (změřeno ${a.toFixed(2)})`);
	ok(blizko(v0, i === 1 ? 5 : 0, 0.01), `${j}: ${i === 1 ? 'kabina už na začátku jede' : 'kabina se rozjíždí z klidu'}`);
	ok(polohy.every((d, k) => blizko(d, v0 * k * 0.02 + (a * (k * 0.02) ** 2) / 2, 0.01)), `${j}: celou dobu ${i === 1 ? 'stálá rychlost' : 'stejné zrychlení'}`);
	ok(polohy.every((d, k) => !k || d > polohy[k - 1] - 0.002), `${j}: kabina jede jen dolů`);
	ok(silaSedi, `${j}: displej, údaj i délka šipky jsou celou dobu ${SILY[i]} N`);
	ok(sachtaSedi, `${j}: šachta ubíhá nahoru přesně tak, jak klesá kabina u věže`);
	ok(clovekSedi, `${j}: ${i === 6 ? 'člověk se od váhy pomalu vzdaluje' : 'člověk stojí na váze'}`);
	ok((s.atr('btv-vznasi', 'display') === 'inline') === (i === 6) && (s.atr('btv-stoji', 'display') === 'inline') === (i !== 6), `${j}: postoj odpovídá`);
	ok(s.atr('btv-sipka-v', 'display') === (i === 6 ? 'none' : 'inline'), `${j}: modrá šipka ${i === 6 ? 'zmizí' : 'je vidět'}`);
	ok(lanoSedi, `${j}: ${i === 6 ? 'lano je pryč' : 'lano drží kabinu'}`);
	ok(znackySedi, `${j}: značky přibývají po sekundách`);
	ok(s.mereni().every((m) => m === '?') && s.text('btv-stav').startsWith('Sleduj'), `${j}: před koncem ještě není nic zapsané`);
	ok(s.text('btv-napis') === (i === 1 ? 'kabina jede dolů stálou rychlostí' : i === 6 ? 'kabina padá volně, vznášíš se' : 'kabina jede dolů čím dál rychleji'), `${j}: nápis při pohybu odpovídá`);

	s.posun(20);
	ok(s.mereni().every((m, k) => m === (k === i ? SILY[i] + ' N' : '?')), `${j}: po 3 s se zapíše ${SILY[i]} N jen do svého řádku`);
	const zn = [1, 2, 3].map((k) => (s.posunY('btv-znacka-' + k) - 40) / 7);
	ok(zn.every((d, k) => blizko(d, v0 * (k + 1) + (a * (k + 1) ** 2) / 2, 0.02) && s.atr('btv-znacka-' + (k + 1), 'display') === 'inline'), `${j}: značky leží tam, kde kabina byla (${zn.map((x) => x.toFixed(0)).join(', ')} m)`);
	ok(blizko(+s.atr('btv-mala', 'y') + 18, s.posunY('btv-znacka-3'), 0.02) && +s.atr('btv-mala', 'y') + 18 < 396, `${j}: kabina se zastaví u třetí značky a nad zemí`);
	ok(s.text('btv-displej') === SILY[i] + ' N' && s.text('btv-start').startsWith('🔁'), `${j}: zastavený obraz drží naměřenou sílu`);
	const pak = s.atr('btv-mala', 'y');
	s.posun(2000);
	ok(s.atr('btv-mala', 'y') === pak, `${j}: po konci se nic nehýbe`);
	const veta = s.text('btv-stav');
	ok(veta.includes('500 N') && (i === 1 ? veta.includes('pořád silou 500 N') : i === 6 ? veta.includes('Váha ukázala 0 N') && veta.includes('Padáš stejně rychle jako kabina') : veta.includes(`jen silou ${SILY[i]} N`) && veta.includes('Gravitační síla je pořád 500 N')), `${j}: vysvětlení sedí s hodnotou`);
}
ok(popisy.size === 7, 'každá poloha má jiný popis');

console.log('\n— čisté funkce ——');
{
	const p = spust().prvek('btv-svg');
	ok(SILY.every((n, i) => p.__sila(i) === n), 'síla na váhu je vždy celé číslo podle tabulky');
	ok([0, 15, 9, 18, 27, 36, 45].every((d, i) => p.__draha(i, 3) === d && p.__draha(i, 0) === 0), 'dráha za 3 s vychází v celých metrech');
}

console.log('\n— tip a závěr ——');
for (const [k, spravne] of [['porad', false], ['mene', false], ['nula', true]]) {
	const s = spust();
	const pokus = (i) => { s.jizda(i); s.klik('btv-start'); s.posun(3000); };
	s.klik('btv-tip-' + k);
	pokus(6);
	ok(s.text('btv-stav').includes('Tvůj tip byl správný') === spravne && s.text('btv-stav').includes('něco jiného') === !spravne, `tip „${k}“: vyhodnocení ${spravne ? 'správný' : 'jiný výsledek'}`);
	ok(s.prvek('btv-zaver').hidden && s.text('btv-stav').endsWith('Ještě vyzkoušej: jízdu stálou rychlostí, kabinu, která jede dolů čím dál rychleji.'), `tip „${k}“: po jednom měření závěr nepadne, stránka řekne, co zbývá`);
}
for (const stredni of [2, 3, 4, 5]) {
	const s = spust();
	const pokus = (i) => { s.jizda(i); s.klik('btv-start'); s.posun(3000); };
	s.klik('btv-tip-nula');
	pokus(0); pokus(stredni); pokus(1);
	ok(s.prvek('btv-zaver').hidden && s.text('btv-stav').endsWith('Ještě vyzkoušej: volný pád.'), `bez volného pádu závěr nepadne (střední poloha ${stredni})`);
	pokus(6);
	ok(!s.prvek('btv-zaver').hidden && !s.text('btv-stav').includes('Ještě vyzkoušej'), `po třech druzích jízdy přijde závěr (střední poloha ${stredni})`);
	s.klik('btv-tip-mene');
	ok(!s.prvek('btv-zaver').hidden && s.text('btv-stav').endsWith('Můžeš zkoušet dál.') && s.mereni()[6] === '0 N', 'závěr i měření po změně tipu zůstanou');
}
{
	const z = html.match(/id="btv-zaver"[^>]*>([\s\S]*?)<\/p>/)[1].replace(/<[^>]+>/g, '');
	ok(z.includes('Stanice, lidé i věci v ní padají kolem Země společně a stejně rychle.') && z.includes('Kosmonaut proto netlačí na podlahu a váha pod ním by ukázala nulu.') && z.includes('Gravitace tam nechybí'), 'závěr spojuje kabinu s ISS větami z výkladu');
}

console.log('\n— přerušení a omezený pohyb ——');
{
	const s = spust();
	s.klik('btv-tip-mene');
	s.jizda(6);
	s.klik('btv-start');
	s.posun(1000);
	ok(+s.atr('btv-mala', 'y') > 40, 'kabina je na cestě');
	s.klik('btv-start');
	s.posun(4000);
	ok(s.atr('btv-mala', 'y') === '22' && s.mereni()[6] === '?' && s.text('btv-displej') === '500 N' && s.posunY('btv-clovek') === 326, 'druhý klik vrátí kabinu na začátek a nic nezapíše');
	s.klik('btv-start');
	s.posun(1000);
	s.jizda(3);
	s.posun(4000);
	ok(s.mereni().every((m) => m === '?') && s.text('btv-napis') === 'kabina čeká nahoře', 'změna jízdy za pohybu pokus zruší');
	s.klik('btv-start');
	s.posun(3000);
	s.klik('btv-start');
	ok(s.text('btv-start').startsWith('⏹') && s.atr('btv-mala', 'y') === '22' && s.mereni()[3] === '300 N', 'pokus jde hned zopakovat a měření zůstane');

	const k = spust(true);
	k.klik('btv-tip-nula');
	k.jizda(6);
	k.klik('btv-start');
	ok(k.mereni()[6] === '0 N' && k.posunY('btv-clovek') === 296 && k.atr('btv-mala', 'y') === '337' && k.atr('btv-vznasi', 'display') === 'inline', 'při omezeném pohybu je výsledek vidět hned, bez animace');
}

console.log(chyb ? `\n❌ ${chyb} chyb` : '\n✅ Vše v pořádku');
process.exit(chyb ? 1 : 0);
