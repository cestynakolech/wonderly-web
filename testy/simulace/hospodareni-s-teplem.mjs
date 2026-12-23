#!/usr/bin/env node
// Ověření HospodareniSTeplemSimulace.astro: poklice na hrnci a dveře lednice.
//
// Nejtišeji by tu lhalo srovnání pruhů. Kdyby užitečná část vyšla s poklicí jinak
// než bez ní, scéna by učila, že poklice vodě teplo přidává. Výklad říká opak:
// voda dostane stejné teplo, menší je jen ztráta. Druhá kotva je směr děje:
// teplý vzduch a pára nahoru, studený vzduch z lednice dole ven, teplý horem dovnitř.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const zdroj = readFileSync(process.argv[2], 'utf8');
const skript = zdroj.match(/<script>([\s\S]*?)<\/script>/)[1];

let chyb = 0;
const ok = (podminka, popis) => {
	console.log(`${podminka ? '✅' : '❌'} ${popis}`);
	if (!podminka) chyb++;
};

// Každé spuštění má vlastní hodiny; snímky animace pouští test po 50 ms.
function spust(omezitPohyb = false) {
	const prvky = new Map();
	let cas = 1000;
	let fronta = [];
	const prvek = (id) => {
		if (!prvky.has(id)) {
			if (!zdroj.includes(`id="${id}"`)) throw new Error(`Skript sahá na id, které v komponentě není: ${id}`);
			prvky.set(id, {
				id, atributy: {}, textContent: '', innerHTML: '', hidden: false, checked: false, posluchaci: {},
				value: (zdroj.match(new RegExp(`id="${id}"[^>]*value="([^"]*)"`)) || [])[1] ?? '',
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
	return {
		prvek,
		udalost: (id, e) => prvek(id).posluchaci[e].forEach((f) => f()),
		posun(ms) {
			for (let t = 0; t < ms; t += 50) {
				cas += 50;
				const ted = fronta;
				fronta = [];
				ted.forEach((f) => f());
			}
		},
		ceka: () => fronta.length,
	};
}

// Pruhy pod scénou: plné díly každého řádku podle y.
function radky(html) {
	const r = new Map();
	for (const m of html.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="([^"]+)"/g)) {
		const [, x, y, sirka, vyska, fill] = m;
		if (!r.has(y)) r.set(y, []);
		r.get(y).push({ x: +x, y: +y, sirka: +sirka, vyska: +vyska, fill });
	}
	return [...r.values()];
}
const plne = (radek) => radek.filter((d) => d.fill !== 'none');
const lomene = (html) => [...html.matchAll(/<polyline points="([^"]+)"[^>]*stroke="([^"]+)" stroke-width="(\d+)"/g)]
	.map((m) => ({ body: m[1].split(' ').map((b) => b.split(',').map(Number)), barva: m[2], sila: +m[3] }));
const hroty = (html) => [...html.matchAll(/<polygon points="([^"]+)"/g)].map((m) => m[1]);
const texty = (html) => [...html.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)</g)].map((m) => ({ x: +m[1], y: +m[2], text: m[3] }));

// ── 1) Výpočet ───────────────────────────────────────────────────────
{
	const s = spust();
	const b = s.prvek('hst-svg').__bilance;
	const bez = b('bez', 999), sPok = b('s', 999);
	ok(bez.uzitecna === 120 && sPok.uzitecna === 120, 'voda dostane v obou pokusech stejné teplo');
	ok(bez.celkem === 300 && sPok.celkem === 200, 'ze zásuvky se s poklicí vezme méně energie');
	ok(bez.ztrata === 180 && sPok.ztrata === 80, 'rozdíl je celý ve ztrátě');
	ok(sPok.ztrata > 0, 'ani s poklicí se nevyužije všechno');
	ok(!b('bez', 29).vari && b('bez', 30).vari && !b('s', 19).vari && b('s', 20).vari, 's poklicí začne var dřív');
	let sedi = true;
	for (const d of ['bez', 's']) for (let n = 0; n <= 40; n++) {
		const x = b(d, n);
		if (x.uzitecna + x.ztrata !== x.celkem || ![x.uzitecna, x.ztrata, x.celkem].every((h) => Number.isInteger(h) && h >= 0)) sedi = false;
	}
	ok(sedi, 'užitečná + ztráta = celkem v každém kroku, vše celé');
	const stejne = [1, 7, 20].every((n) => b('bez', n).celkem === b('s', n).celkem);
	ok(stejne, 'plotna bere v obou pokusech stejný příkon');
	const T = [...s.prvek('hst-svg').__TEPLO_DOVNITR];
	ok(T[0] > 0 && T[0] < T[1] && T[1] < T[2], 'do lednice jde teplo i zavřenými dveřmi, čím déle otevřeno, tím víc');
}

// ── 2) Hrnec ─────────────────────────────────────────────────────────
{
	const s = spust();
	const p = s.prvek;
	const pruhy = () => radky(p('hst-pruhy').innerHTML);
	ok(p('hst-voda-popis').textContent === 'studená' && p('hst-voda').atributy.fill === 'rgb(165,216,255)', 'na začátku je voda studená a modrá');
	ok(p('hst-plotna').atributy.fill === '#343a40' && p('hst-unik').innerHTML === '', 'vypnutá plotna: nic neuniká');
	ok(p('hst-knoflik').atributy.x2 === '100' && p('hst-knoflik').atributy.y2 === '252', 'knoflík ukazuje vypnuto');
	ok(p('hst-poklice').atributy.display === 'none', 'na začátku je hrnec bez poklice');
	ok(pruhy().length === 2 && pruhy().every((r) => r.length === 1 && r[0].fill === 'none' && r[0].sirka === 240), 'před pokusem jsou oba pruhy prázdné');
	ok(s.ceka() === 0, 'v klidu neběží žádná animace');

	s.udalost('hst-start', 'click');
	ok(p('hst-plotna').atributy.fill === '#e03131' && p('hst-knoflik').atributy.x2 === '108' && p('hst-knoflik').atributy.y2 === '260', 'klik hned rozsvítí plotnu a otočí knoflík');
	ok(p('hst-start').textContent.includes('Vypni'), 'tlačítko nabízí vypnutí');
	ok(p('hst-stav').textContent.includes('odnášejí teplo do kuchyně'), 'hláška popisuje únik');
	s.posun(200);
	ok(p('hst-unik').innerHTML === '' && p('hst-voda-popis').textContent === 'studená', 'v prvním okamžiku ještě nic neuniká');
	s.posun(1050);                 // 1250 ms = 5 kroků
	ok(p('hst-voda-popis').textContent === 'ohřívá se', 'voda se ohřívá');
	let r = pruhy();
	ok(plne(r[0]).map((d) => d.sirka).join() === '16,24' && plne(r[1]).length === 0, 'roste jen pruh „bez poklice“ (5 kroků)');
	ok(!p('hst-pruhy').innerHTML.includes('užitečná'), 'popisek se do úzkého dílu nevkládá');
	const u = lomene(p('hst-unik').innerHTML);
	ok(u.length === 5 && u.every((x) => x.barva === '#c92a2a'), 'tři proudy nad hrncem a dvě šipky záření');
	// 1250 ms : 60 = 20,8 → posun 8,8 → 9 px
	ok(u.slice(0, 3).map((x) => x.body.map((b) => b.join(',')).join(' ')).join('|')
		=== '152,113 147,98 157,81 152,65 152,57|180,113 175,98 185,81 180,65 180,57|208,113 203,98 213,81 208,65 208,57', 'teplý vzduch a pára stoupají vzhůru');
	ok(hroty(p('hst-unik').innerHTML)[0] === '152,41 160,57 144,57', 'hrot šipky míří nahoru');
	ok(hroty(p('hst-unik').innerHTML)[3] === '298,204 291,215 285,205', 'záření míří od plotny do kuchyně');
	s.posun(2500);                 // 3750 ms = 15 kroků = polovina
	ok(p('hst-voda-popis').textContent === 'teplá' && p('hst-voda').atributy.fill === 'rgb(210,192,212)', 'v půli cesty je voda teplá');
	ok(p('hst-bubliny').innerHTML === '', 'před varem nejsou bubliny');
	s.posun(3700);                 // 7450 ms
	ok(p('hst-voda-popis').textContent === 'teplá', 'bez poklice v 7,45 s ještě nevře');
	s.posun(50);
	ok(p('hst-voda-popis').textContent === 'vaří se' && p('hst-voda').atributy.fill === 'rgb(255,168,168)', 'bez poklice vře v 7,5 s');
	ok((p('hst-bubliny').innerHTML.match(/<circle/g) || []).length === 5, 'při varu jsou bubliny');
	ok(p('hst-plotna').atributy.fill === '#8b2b2b' && p('hst-knoflik').atributy.x2 === '100' && s.ceka() === 0, 'po uvaření se plotna vypne a animace skončí');
	ok(p('hst-stav').textContent.includes('dej na hrnec poklici'), 'hláška vede k druhému pokusu');
	ok(p('hst-start').textContent.includes('Znovu'), 'tlačítko nabízí nový pokus');

	p('hst-s-poklici').checked = true;
	s.udalost('hst-s-poklici', 'change');
	ok(p('hst-poklice').atributy.display === 'inline' && p('hst-voda-popis').textContent === 'studená' && p('hst-unik').innerHTML === '', 'nová poklice = nový pokus se studenou vodou');
	ok(plne(pruhy()[0]).map((d) => d.sirka).join() === '96,144' && plne(pruhy()[1]).length === 0, 'výsledek prvního pokusu zůstal');
	s.udalost('hst-start', 'click');
	ok(p('hst-stav').textContent.includes('Poklice zastoupila cestu'), 'hláška popisuje poklici');
	s.posun(1250);
	const v = lomene(p('hst-unik').innerHTML);
	ok(v.length === 4 && v[0].sila === 2 && v[1].sila === 2, 's poklicí uniká kolem okraje jen málo');
	ok(v[0].body.join('|') === '114,119.5|110,103.5' && v[1].body.join('|') === '246,119.5|250,103.5', 'i ten zbytek stoupá nahoru po obou stranách');
	ok(v.slice(2).map((x) => x.body.join()).join('|') === u.slice(3).map((x) => x.body.join()).join('|'), 'záření z plotny je v obou pokusech stejné');
	s.posun(3700);
	ok(p('hst-voda-popis').textContent === 'teplá', 's poklicí v 4,95 s ještě nevře');
	s.posun(50);
	ok(p('hst-voda-popis').textContent === 'vaří se', 's poklicí vře už v 5 s');
	r = pruhy();
	ok(plne(r[0])[0].sirka === plne(r[1])[0].sirka && plne(r[0])[0].fill === plne(r[1])[0].fill, 'užitečná část obou pruhů je stejně dlouhá');
	ok(plne(r[1]).map((d) => d.sirka).join() === '96,64', 'ztráta s poklicí je kratší');
	ok(r.every((x) => x[0].x === 106 && x[1].x === 202 && x[1].x + x[1].sirka <= 346), 'díly na sebe navazují a vejdou se');
	const t = texty(p('hst-pruhy').innerHTML);
	ok(t.map((x) => x.text).join() === 'bez poklice,užitečná,ztráta,s poklicí,užitečná,ztráta', 'popisky pruhů');
	ok(t.map((x) => `${x.x}/${x.y}`).join() === '8/336,154/336,274/336,8/382,154/382,234/382', 'popisky stojí uprostřed svých dílů');
	ok(p('hst-stav').textContent.includes('stejné teplo') && p('hst-stav').textContent.includes('Účinnost vaření s poklicí je vyšší'), 'závěr srovnání odpovídá výkladu');

	// vypnutí uprostřed: zpět na studenou vodu, starý snímek nic nepřekreslí
	s.udalost('hst-start', 'click');
	s.posun(1000);
	s.udalost('hst-start', 'click');
	s.posun(1000);
	ok(p('hst-voda-popis').textContent === 'studená' && p('hst-plotna').atributy.fill === '#343a40' && s.ceka() === 0, 'vypnutí zastaví ohřev');
	ok(plne(pruhy()[1]).map((d) => d.sirka).join() === '96,64', 'dokončený výsledek po vypnutí nezmizí');
	ok(p('hst-stav').textContent.startsWith('V hrnci je zase studená voda. Porovnej oba pruhy'), 'po obou pokusech a vypnutí hláška mluví o studené vodě');
}
{
	const s = spust();
	s.prvek('hst-s-poklici').checked = true;
	s.udalost('hst-s-poklici', 'change');
	s.udalost('hst-start', 'click');
	s.posun(6000);
	ok(s.prvek('hst-stav').textContent.includes('poklici sundej'), 'kdo začne s poklicí, dostane radu ji sundat');
}

// Hláška musí v KAŽDÉM pořadí kroků odpovídat vodě a poklici. Nález S1 (kolo 0):
// po přidání poklice byla voda studená, ale hláška dál tvrdila, že se vaří.
{
	const AKCE = {
		poklice: (s) => { const c = s.prvek('hst-s-poklici'); c.checked = !c.checked; s.udalost('hst-s-poklici', 'change'); },
		tlačítko: (s) => s.udalost('hst-start', 'click'),
		'počkej 1 s': (s) => s.posun(1000),
		'počkej 8 s': (s) => s.posun(8000),
		'lednice a zpět': (s) => { s.udalost('hst-vyber-lednice', 'click'); s.udalost('hst-vyber-hrnec', 'click'); },
	};
	const vady = [];
	const videne = new Set();
	const jmena = Object.keys(AKCE);
	const DELKA = 5;
	for (let c = 0; c < jmena.length ** DELKA; c++) {
		const s = spust();
		const kroky = [];
		for (let i = 0, z = c; i < DELKA; i++, z = Math.floor(z / jmena.length)) {
			const jmeno = jmena[z % jmena.length];
			AKCE[jmeno](s);
			kroky.push(jmeno);
			const h = s.prvek('hst-stav').textContent;
			const voda = s.prvek('hst-voda-popis').textContent;
			const hreje = s.prvek('hst-plotna').atributy.fill === '#e03131';
			const sPoklici = s.prvek('hst-poklice').atributy.display === 'inline';
			videne.add(h);
			const stoji = voda === 'studená' && !hreje;
			const sedi = h.startsWith('V hrnci je') === stoji
				&& (!h.includes('Voda se vaří') || voda === 'vaří se')
				&& (!h.includes('dej na hrnec poklici') || !sPoklici)
				&& (!h.includes('poklici sundej') || sPoklici)
				&& h.includes('Sleduj') === hreje;
			if (!sedi) { vady.push(`${kroky.join(' → ')}: voda „${voda}“, hláška „${h}“`); break; }
		}
	}
	ok(vady.length === 0, `hláška odpovídá vodě a poklici v každém pořadí ${DELKA} kroků${vady.length ? ` (${vady.length} vad, např. ${vady.sort((a, b) => a.length - b.length)[0]})` : ''}`);
	ok(videne.size >= 9, `prošlo se ${videne.size} různých hlášek`);
}

// ── 3) Lednice ───────────────────────────────────────────────────────
{
	const s = spust();
	const p = s.prvek;
	s.udalost('hst-start', 'click');
	s.posun(500);
	s.udalost('hst-vyber-lednice', 'click');
	ok(p('hst-scena-hrnec').atributy.display === 'none' && p('hst-scena-lednice').atributy.display === 'inline', 'přepnutí ukáže lednici');
	ok(p('hst-ovladani-hrnec').hidden === true && p('hst-ovladani-lednice').hidden === false, 'a její ovládání');
	ok(p('hst-vyber-lednice').atributy['aria-pressed'] === 'true' && p('hst-vyber-hrnec').atributy['aria-pressed'] === 'false', 'a stav tlačítek pro čtečku');
	s.posun(500);
	ok(s.ceka() === 0 && texty(p('hst-pruhy').innerHTML)[0].text === 'zavřené', 'ohřev hrnce na pozadí neběží');

	const zavrene = p('hst-vzduch').innerHTML;
	const a = lomene(zavrene);
	ok(a.length === 1 && a[0].sila === 2 && a[0].body[0][0] > 200 && a[0].body[1][0] < 150, 'zavřeno: slabá šipka tepla z kuchyně dovnitř');
	ok(hroty(zavrene)[0] === '116,88 126,83 126,93', 'hrot míří dovnitř');
	ok(p('hst-stav').textContent.includes('Izolant') && !zavrene.includes('#1864ab'), 'zavřeno: studený vzduch nevytéká');
	const r0 = radky(p('hst-pruhy').innerHTML);
	ok(r0.map((r) => r[0].fill).join() === '#ffa94d,none,none' && r0[0][0].sirka === 48, 'zatím je známý jen první pruh');
	ok(r0.map((r) => r[0].y).join() === '310,341,372' && r0.every((r) => r[0].y + r[0].vyska <= 404), 'tři řádky pod sebou uvnitř scény');

	const nastav = (h) => { p('hst-doba').value = String(h); s.udalost('hst-doba', 'input'); };
	const vnitrky = [p('hst-vnitrek').atributy.fill];
	const sily = [];
	for (const i of [1, 2]) {
		nastav(i);
		const html = p('hst-vzduch').innerHTML;
		const [teply, studeny] = lomene(html);
		ok(teply.barva === '#c92a2a' && teply.body[0][0] > 208 && teply.body.at(-1)[0] < 150, `poloha ${i}: teplý vzduch jde dovnitř`);
		ok(studeny.barva === '#1864ab' && studeny.body[0][0] < 150 && studeny.body.at(-1)[0] > 208, `poloha ${i}: studený vzduch jde ven`);
		ok(teply.body[0][1] < 100 && studeny.body.at(-1)[1] > studeny.body[0][1] && studeny.body[0][1] > 200, `poloha ${i}: teplý horem, studený dole a klesá`);
		sily.push(teply.sila);
		ok(teply.sila === studeny.sila, `poloha ${i}: dovnitř i ven stejně silný proud`);
		const kruhy = () => [...p('hst-vzduch').innerHTML.matchAll(/<circle cx="(\d+)" cy="(\d+)" r="(\d+)"/g)].map((m) => m.slice(1).map(Number));
		ok(kruhy().map((k) => k[0]).join() === '340,260,180,180,227,273', `poloha ${i}: kuličky vzduchu rovnoměrně po šipkách`);
		ok(kruhy().every((k) => k[2] === teply.sila), `poloha ${i}: velikost kuliček odpovídá proudu`);
		s.posun(600);              // pětina oběhu
		ok(kruhy().map((k) => k[0]).join() === '292,212,132,208,255,301', `poloha ${i}: teplé kuličky putují dovnitř, studené ven`);
		ok(s.ceka() === 1, `poloha ${i}: běží právě jedna animace`);
		vnitrky.push(p('hst-vnitrek').atributy.fill);
		ok(p('hst-doba').atributy['aria-valuetext'] === p('hst-doba-popis').textContent && p('hst-doba-popis').textContent.startsWith('otevřené'), `poloha ${i}: název polohy i pro čtečku`);
	}
	ok(sily.join() === '4,8', 'déle otevřeno = silnější šipky');
	ok(new Set(vnitrky).size === 3, 'vnitřek lednice v každé poloze změní barvu');
	ok(p('hst-stav').textContent.includes('víc elektrické energie'), 'dlouho otevřeno: lednice spotřebuje víc');
	const r2 = radky(p('hst-pruhy').innerHTML).map((r) => r[0]);
	ok(r2.map((d) => d.sirka).join() === '48,96,240' && r2.every((d) => d.x + d.sirka <= 346), 'pruhy rostou s dobou otevření a vejdou se');
	ok(r2.map((d) => d.fill).join() === '#ffe8cc,#ffe8cc,#ffa94d', 'zvýrazněný je pruh aktuální polohy');
	nastav(0);
	s.posun(100);
	ok(s.ceka() === 0 && p('hst-vzduch').innerHTML === zavrene, 'zavření dveří proudění hned zastaví');

	s.udalost('hst-vyber-hrnec', 'click');
	ok(p('hst-scena-hrnec').atributy.display === 'inline' && p('hst-scena-lednice').atributy.display === 'none' && p('hst-voda-popis').textContent === 'studená', 'návrat k hrnci');
	ok(p('hst-ovladani-hrnec').hidden === false && p('hst-ovladani-lednice').hidden === true, 'návrat ovládání hrnce');
	s.udalost('hst-start', 'click');
	s.posun(1000);
	s.udalost('hst-vyber-hrnec', 'click');
	ok(p('hst-voda-popis').textContent === 'ohřívá se', 'klik na už vybranou scénu ohřev nepřeruší');
}

// ── 4) Omezený pohyb ─────────────────────────────────────────────────
{
	const s = spust(true);
	s.udalost('hst-start', 'click');
	ok(s.ceka() === 0 && s.prvek('hst-voda-popis').textContent === 'vaří se', 'omezený pohyb: výsledek pokusu hned');
	ok(plne(radky(s.prvek('hst-pruhy').innerHTML)[0]).map((d) => d.sirka).join() === '96,144', 'omezený pohyb: pruh je celý');
	s.udalost('hst-vyber-lednice', 'click');
	s.prvek('hst-doba').value = '2';
	s.udalost('hst-doba', 'input');
	ok(s.ceka() === 0 && lomene(s.prvek('hst-vzduch').innerHTML).length === 2, 'omezený pohyb: šipky jsou, nic se nehýbe');
}

// ── 5) Zdroj ─────────────────────────────────────────────────────────
ok(!/https?:\/\/|\bimport\b/.test(zdroj), 'žádné externí odkazy ani knihovny');
ok(zdroj.includes('Nejsou to naměřené hodnoty'), 'žák ví, že pruhy nejsou naměřené');

console.log(chyb ? `❌ Hospodaření s teplem: ${chyb} chyb.` : '✅ Hospodaření s teplem: vše sedí.');
process.exit(chyb ? 1 : 0);
