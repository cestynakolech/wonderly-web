#!/usr/bin/env node
// Ověření LavinySimulace.astro: tah dolů proti největšímu držení, ve všech 36 nastaveních.
//
// Nejtišeji by tu lhala kresba (šipka nebo pruh jiné délky, než jaké je číslo) a text, který by
// svah prohlásil za bezpečný. Proto test čte nakreslené délky a sklon a porovnává je se svou
// vlastní tabulkou z návrhu (tah = stupeň sklonu × vrstvy, držení 7, 3, 1), ne s funkcí komponenty.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const zdroj = readFileSync(process.argv[2] ?? 'src/components/skola2/LavinySimulace.astro', 'utf8');
const skript = zdroj.match(/<script>([\s\S]*?)<\/script>/)[1];

let chyb = 0;
const ok = (podminka, popis) => {
	console.log(`${podminka ? '✅' : '❌'} ${popis}`);
	if (!podminka) chyb++;
};
const blizko = (a, b, o = 0.02) => Math.abs(a - b) <= o;

function spust(omezitPohyb = false, spodekEnergie = 100) {
	const prvky = new Map();
	let cas = 1000;
	let fronta = [];
	const posuny = [];
	const prvek = (id) => {
		if (!prvky.has(id)) {
			if (!zdroj.includes(`id="${id}"`)) throw new Error(`Skript sahá na id, které v komponentě není: ${id}`);
			prvky.set(id, {
				id, atributy: {}, textContent: '', innerHTML: '', posluchaci: {},
				setAttribute(k, v) { this.atributy[k] = String(v); },
				addEventListener(e, f) { (this.posluchaci[e] ||= []).push(f); },
				getBoundingClientRect: () => ({ bottom: id === 'lav-energie' ? spodekEnergie : 0 }),
				scrollIntoView(o) { posuny.push({ id, ...o, faze: prvek('lav-stav').textContent.includes('Sleduj') ? 'praska' : 'dole' }); },
			});
		}
		return prvky.get(id);
	};
	const sandbox = {
		document: { getElementById: prvek }, console, Math, innerHeight: 667,
		performance: { now: () => cas },
		requestAnimationFrame: (f) => { fronta.push(f); },
		matchMedia: (dotaz) => ({ matches: omezitPohyb && dotaz.includes(': reduce') }),
	};
	vm.createContext(sandbox);
	vm.runInContext(skript, sandbox);
	const klik = (id) => prvek(id).posluchaci.click.forEach((f) => f());
	return {
		prvek, klik, posuny,
		text: (id) => prvek(id).textContent,
		atr: (id, a) => prvek(id).atributy[a],
		cislo: (id, a) => Number(prvek(id).atributy[a]),
		nastav(s, n, v) { klik('lav-sklon-' + s); klik('lav-snih-' + n); klik('lav-spoj-' + v); },
		posun(ms) {
			for (let i = 0; i < ms; i += 20) {
				cas += 20;
				const ted = fronta;
				fronta = [];
				ted.forEach((f) => f());
			}
		},
		ceka: () => fronta.length,
		body: (id) => (prvek(id).atributy.points || '').split(' ').filter(Boolean).map((b) => b.split(',').map(Number)),
		x: (id) => Number(prvek(id).atributy.transform.match(/^translate\((\S+) 0\)$/)[1]),
	};
}

const SKLONY = ['mírný', 'střední', 'strmý'];
const SPOJENI = ['pevné', 'slabá vrstva', 'mokré'];
const DRZENI_NAVRH = [7, 3, 1];
const VETY = ['pevně přimrzlé', 'větší zrnka, která u sebe špatně drží', 'Voda oslabila spojení'];
const osaX = (b) => b.map((p) => p[0]);
const sirkaV = (b, x) => { const y = b.filter((p) => blizko(p[0], x)).map((p) => p[1]); return Math.max(...y) - Math.min(...y); };
const stredY = (b) => (Math.max(...b.map((p) => p[1])) + Math.min(...b.map((p) => p[1]))) / 2;
const uhelZ = (s) => Number(s.atr('lav-svah', 'transform').match(/^translate\(160 190\) rotate\((\S+)\)$/)[1]);
const textyVse = (s) => ['lav-stav', 'lav-napis1', 'lav-napis2'].map((i) => s.text(i)).join(' ');
const stisknute = (s, jm, od, po) => Array.from({ length: po - od + 1 }, (_, i) => od + i).filter((i) => s.atr(`lav-${jm}-${i}`, 'aria-pressed') === 'true').join();

console.log('— výchozí stav ——');
{
	const s = spust();
	ok(stisknute(s, 'sklon', 0, 2) === '1' && stisknute(s, 'snih', 1, 4) === '1' && stisknute(s, 'spoj', 0, 2) === '1', 'začíná středním svahem, 1 vrstvou a slabou vrstvou');
	ok(s.text('lav-napis1') === 'Zatím leží.' && s.ceka() === 0, 'sníh zatím leží a nic se nehýbe');
	s.klik('lav-snih-2');
	ok(s.text('lav-napis1') === 'Sníh se utrhl!' && s.atr('lav-trhlina', 'display') === 'inline', 'jedna vrstva navíc a sníh se utrhne');
}

console.log('\n— všech 36 nastavení ——');
const tahy = {}, treni = {}, soudr = {};
for (let k = 0; k < 3; k++) for (let n = 1; n <= 4; n++) for (let v = 0; v < 3; v++) {
	const s = spust();
	s.nastav(k, n, v);
	const jm = `${SKLONY[k]}, ${n}, ${SPOJENI[v]}`;
	const cekam = (k + 1) * n > DRZENI_NAVRH[v];
	const tah = Number(s.text('lav-cislo-tah')), drzi = Number(s.text('lav-cislo-drzi'));
	const uhel = uhelZ(s);
	const vrch = -20 - 14 * n;
	ok(Number.isInteger(tah) && Number.isInteger(drzi) && (tah > drzi) === cekam && (s.text('lav-napis1') === 'Sníh se utrhl!') === cekam, `${jm}: tah ${tah}, držení ${drzi}, ${cekam ? 'utrhne se' : 'leží'} podle tabulky návrhu`);
	ok(stisknute(s, 'sklon', 0, 2) === String(k) && stisknute(s, 'snih', 1, 4) === String(n) && stisknute(s, 'spoj', 0, 2) === String(v), `${jm}: stisknutá jsou právě zvolená tlačítka`);

	// pruhy
	const pT = s.cislo('lav-pruh-tah', 'width'), pS = s.cislo('lav-pruh-soudrznost', 'width'), pF = s.cislo('lav-pruh-treni', 'width');
	ok(pT === 8 * tah && pS + pF === 8 * drzi && s.cislo('lav-pruh-treni', 'x') === 10 + pS && s.cislo('lav-cislo-tah', 'x') === 15 + pT && s.cislo('lav-cislo-drzi', 'x') === 15 + pS + pF && 10 + Math.max(pT, pS + pF) <= 330, `${jm}: pruhy odpovídají číslům, navazují a vejdou se`);
	const rysky = [...s.atr('lav-dilky', 'd').matchAll(/M(\d+) (\d+)v21/g)].map((m) => [+m[1], +m[2]]);
	const horni = rysky.filter((r) => r[1] === 367), dolni = rysky.filter((r) => r[1] === 391);
	ok(rysky.length === tah + drzi && horni.length === tah && dolni.length === drzi && [horni, dolni].every((r) => r.every((q, i) => q[0] === 10 + 8 * i)), `${jm}: každý dílek je v pruhu vidět`);
	tahy[`${k}${n}`] = tah; treni[`${k}${n}`] = pF / 8; soudr[v] = pS / 8;

	// šipky: celé, správný směr, délka = číslo
	const t = s.body('lav-sipka-tah'), c = s.body('lav-soudrznost'), f = s.body('lav-treni');
	const max = Math.max(...osaX(t));
	ok(Math.min(...osaX(t)) === 0 && blizko(max, 4 * tah) && blizko(sirkaV(t, 0), 10) && blizko(sirkaV(t, max), 0) && blizko(stredY(t), -20 - 7 * n), `${jm}: šipka tahu jde z prostředku sněhu po svahu dolů a je celá`);
	const krkT = Math.max(...osaX(t).filter((x) => x < max - 0.01));
	ok(blizko(max - krkT, Math.min(16, 2.4 * tah)) && blizko(sirkaV(t, krkT), 22), `${jm}: šipka tahu má hrot`);
	ok(Math.max(...osaX(c)) === 0 && blizko(Math.min(...osaX(c)), -pS / 2) && blizko(Math.max(...osaX(f)), -pS / 2) && blizko(Math.min(...osaX(f)), -4 * drzi) && blizko(sirkaV(f, -4 * drzi), 0) && blizko(sirkaV(c, 0), 10) && (pS / 2 > 4 * drzi - Math.min(16, 2.4 * drzi) || blizko(sirkaV(c, -pS / 2), 10)), `${jm}: držení míří vzhůru po svahu, soudržnost a tření na sebe navazují`);
	const krkD = 4 * drzi - Math.min(16, 2.4 * drzi);
	ok(blizko(sirkaV(krkD >= pS / 2 ? f : c, -krkD), 22) && blizko(sirkaV(f, -pS / 2), pS / 2 < krkD ? 10 : 22 * (4 * drzi - pS / 2) / (4 * drzi - krkD), 0.05) && blizko(stredY(f), -16) && blizko(stredY(c), -16), `${jm}: hrot držení je celý a leží v místě styku`);
	// konec šipek uvnitř výřezu 360 × 340
	const rad = (uhel * Math.PI) / 180;
	const naObr = ([x, y]) => [160 + x * Math.cos(rad) - y * Math.sin(rad), 190 + x * Math.sin(rad) + y * Math.cos(rad)];
	ok([...t, ...c, ...f].map(naObr).every(([x, y]) => x > 4 && x < 356 && y > 4 && y < 282), `${jm}: obě šipky jsou celé v obrázku a nad tabulkou s výsledkem`);

	// sníh
	for (const [id, x, w] of [['lav-stoji', -400, 270], ['lav-jede', -130, 700]]) {
		const r = [...s.prvek(id).innerHTML.matchAll(/<rect x="(-?\d+)" y="(-?\d+)" width="(\d+)" height="14.4" fill="(#\w+)" \/><path d="M(-?\d+) (-?\d+)h(\d+)"/g)];
		ok(r.length === n && r.every((q, i) => +q[1] === x && +q[2] === -34 - 14 * i && +q[3] === w && q[5] === q[1] && q[6] === q[2] && q[7] === q[3]) && new Set(r.map((q) => q[4])).size === n && (r[0][4] === '#a9cbe3') === (v === 2), `${jm}: ${id} má ${n} vrstev na sobě`);
	}
	ok(s.atr('lav-popis-tah', 'transform') === `translate(10 ${vrch - 10}) rotate(-${uhel})` && s.atr('lav-popis-drzi', 'transform') === `translate(-10 34) rotate(-${uhel})` && s.text('lav-popis-drzi') === 'drží nejvýš', `${jm}: popisky šipek jsou vodorovně u svých šipek`);
	ok(s.atr('lav-styk', 'fill') === ['#cfe1ee', '#ffd8a8', '#74c0fc'][v] && s.atr('lav-styk', 'stroke') === ['#8fb3cc', '#c77700', '#1864ab'][v], `${jm}: styk vrstev má svou barvu`);

	// texty
	const stav = s.text('lav-stav');
	if (cekam) {
		ok(s.atr('lav-tabule', 'fill') === '#c92a2a' && s.atr('lav-napis1', 'fill') === '#ffffff' && s.text('lav-napis2') === 'Tah dolů převážil.' && stav.includes(`Tah ${tah} je větší než největší držení ${drzi}`), `${jm}: stránka řekne, proč se sníh utrhl`);
		ok(s.atr('lav-trhlina', 'd') === `M-130 ${vrch} l5 ${7 * n} l-5 ${7 * n} H400` && s.atr('lav-svg', 'viewBox') === '0 0 360 590' && s.atr('lav-energie', 'display') === 'inline' && s.cislo('lav-e-polohova', 'height') === 80 && s.x('lav-jede') === 0, `${jm}: nejdřív je vidět trhlina až k místu styku`);
	} else {
		s.posun(3000); // starý snímek z předchozího nastavení nesmí nic rozjet
		ok(s.atr('lav-tabule', 'fill') === '#fff3bf' && s.atr('lav-napis2', 'fill') === '#2b2a26' && s.text('lav-napis1') === 'Zatím leží.' && s.text('lav-napis2') === 'To neznamená, že je tu bezpečno.', `${jm}: nápis „To neznamená, že je tu bezpečno.“`);
		ok(stav.includes('může utrhnout') && stav.includes(VETY[v]) && stav.includes('Ani mírný svah není jistota') === (k === 0) && (tah === drzi ? stav.startsWith(`Tah ${tah} je stejný jako největší držení ${drzi}`) : stav.startsWith(`Tah ${tah} je zatím menší než největší držení ${drzi}`)), `${jm}: text porovná síly a řekne, že se sníh utrhnout může`);
		ok(s.ceka() === 0 && s.x('lav-jede') === 0 && s.atr('lav-trhlina', 'display') === 'none' && s.atr('lav-energie', 'display') === 'none' && s.atr('lav-obrys', 'display') === 'none' && s.atr('lav-svg', 'viewBox') === '0 0 360 440', `${jm}: nic neujíždí a energie sjezdu se neukazuje`);
	}
	ok(!/[✓✔✅]|v pořádku|je bezpečný|je bezpečné/.test(textyVse(s)) && textyVse(s).replace('To neznamená, že je tu bezpečno.', '').search(/bezpeč/) === -1, `${jm}: nikde nestojí, že je svah bezpečný`);
}

console.log('\n— soulad s výkladem a panelem ——');
ok([0, 1, 2].every((k) => [2, 3, 4].every((n) => tahy[`${k}${n}`] > tahy[`${k}${n - 1}`] && treni[`${k}${n}`] > treni[`${k}${n - 1}`] && tahy[`${k}${n}`] - tahy[`${k}${n - 1}`] > treni[`${k}${n}`] - treni[`${k}${n - 1}`])), 's novým sněhem roste tah i tření, tření pomaleji');
ok([1, 2, 3, 4].every((n) => [1, 2].every((k) => tahy[`${k}${n}`] > tahy[`${k - 1}${n}`] && treni[`${k}${n}`] < treni[`${k - 1}${n}`])), 'na strmějším svahu je tah větší a tření menší');
ok(soudr[0] > soudr[1] && soudr[1] > soudr[2] && soudr[2] > 0, 'soudržnost je největší u pevného spojení a nejmenší u mokrého');
{
	const s = spust();
	const uhly = [0, 1, 2].map((k) => { s.nastav(k, 1, 0); return uhelZ(s); });
	ok(uhly.every((u, k) => blizko(15 * Math.sin((u * Math.PI) / 180), tahy[`${k}1`], 0.01)), `nakreslený sklon (${uhly.join('°, ')}°) odpovídá tahu při stejné tíze`);
	ok(uhly[0] < 30 && uhly[1] >= 30 && uhly[2] > uhly[1] && uhly[2] < 50, 'mírný svah je pod 30°, střední a strmý nad 30°');
	ok(!/#(2b8a3e|237a35|37b24d|40c057|2f9e44)|green/.test(zdroj), 'v simulaci není zelená');
}

ok(/drží nejvýš: <tspan[^>]*>soudržnost<\/tspan> \+ <tspan[^>]*>největší tření<\/tspan>/.test(zdroj), 'legenda mluví o největším tření stejně jako obrázek výkladu');

console.log('\n— lupa ——');
{
	const s = spust();
	const zrna = [0, 1, 2].map((v) => {
		s.nastav(1, 1, v);
		const h = s.prvek('lav-zrnka').innerHTML;
		const z = [...h.matchAll(/points="([^"]+)"/g)].map((m) => m[1].split(' ').map((b) => b.split(',').map(Number)));
		const stred = z.map((b) => [(b[0][0] + b[3][0]) / 2, (b[0][1] + b[3][1]) / 2]);
		return { z, stred, voda: h.includes('<rect'), cara: h.split('stroke-width="1.5"').length - 1, r: (z[0][0][0] - z[0][3][0]) / 2, krok: stred[1][0] - stred[0][0] };
	});
	ok(zrna[1].r > zrna[0].r * 1.5 && zrna[1].krok > 2 * zrna[1].r && zrna[0].krok < 2 * zrna[0].r, 'slabá vrstva má větší zrnka s mezerami, pevné spojení drobná těsně u sebe');
	ok(zrna[2].voda && !zrna[0].voda && !zrna[1].voda && zrna[2].r === zrna[0].r && zrna[2].krok > 2 * zrna[2].r, 'mokrý sníh má mezi zrnky vodu');
	ok([0, 1, 2].every((v) => zrna[v].cara === zrna[v].z.length && zrna[v].z.every((b) => b.length === 6 && b.every((p, i) => blizko(Math.hypot(p[0] - zrna[v].stred[0][0] - (b[0][0] - zrna[v].z[0][0][0]), p[1] - b[0][1]), zrna[v].r, 0.1) && (i !== 1 || p[1] > b[0][1])))), 'zrnka jsou pravidelné šestiúhelníky');
	// v žádném místě pod sklem nezůstane velká díra a řady jsou posunuté o půl zrnka
	ok([0, 1, 2].every((v) => {
		const { stred, krok } = zrna[v];
		const rady = [...new Set(stred.map((q) => Math.round(q[1] * 10) / 10))];
		const prvni = rady.map((y) => Math.min(...stred.filter((q) => blizko(q[1], y, 0.1)).map((q) => q[0])));
		const posledni = rady.map((y) => Math.max(...stred.filter((q) => blizko(q[1], y, 0.1)).map((q) => q[0])));
		return rady[0] === 8 && rady.every((y, i) => !i || blizko(y - rady[i - 1], krok, 0.2)) && rady.at(-1) + krok >= 112 && rady.at(-1) < 112
			&& prvni.every((x, i) => blizko(x, 256 + (i % 2) * krok / 2, 0.1)) && posledni.every((x) => x > 340 && x < 376 + krok / 2);
	}), 'zrnka vyplňují celou lupu, řady jsou prostřídané');
}

console.log('\n— utržení a sjezd ——');
const casy = [];
for (let k = 0; k < 3; k++) {
	const s = spust();
	s.nastav(k, 4, 1);
	const podil = treni[`${k}4`] / tahy[`${k}4`];
	const energie = () => ['polohova', 'pohybova', 'vnitrni'].map((e) => { const h = s.cislo('lav-e-' + e, 'height'); if (!blizko(s.cislo('lav-e-' + e, 'y') + h, 558)) chyb++; return h; });
	s.posun(880);
	ok(s.x('lav-jede') === 0 && s.atr('lav-trhlina', 'display') === 'inline', `${SKLONY[k]}: 880 ms po změně je vidět jen trhlina`);
	s.posun(20);
	ok(s.atr('lav-trhlina', 'display') === 'none' && s.atr('lav-energie', 'display') === 'inline' && s.atr('lav-jede', 'display') === 'inline' && s.atr('lav-obrys', 'display') === 'none' && s.body('lav-soudrznost').length === 0 && s.text('lav-popis-drzi') === '' && blizko(Math.min(...osaX(s.body('lav-treni'))), -4 * treni[`${k}4`]) && Math.max(...osaX(s.body('lav-treni'))) === 0, `${SKLONY[k]}: při sjezdu už drží jen tření`);
	ok(s.text('lav-stav').includes('Sleduj'), `${SKLONY[k]}: text pošle žáka sledovat energii`);
	let t = 0, posledni = 0, plynule = true, energieSedi = true, sily = true;
	const draha = [];
	while (s.atr('lav-jede', 'display') === 'inline' && t < 6000) {
		const x = s.x('lav-jede');
		draha.push([t, x]);
		if (x < posledni) plynule = false;
		posledni = x;
		const [p, e, u] = energie();
		if (!blizko(p, 80 * (1 - x / 520), 0.05) || !blizko(u, 80 * (x / 520) * podil, 0.05) || !blizko(p + e + u, 80, 0.05)) energieSedi = false;
		if (s.x('lav-sily') !== x) sily = false;
		s.posun(20);
		t += 20;
	}
	casy.push(t);
	const [tp, xp] = draha[Math.floor(draha.length / 2)];
	ok(plynule && draha.every(([c, x]) => blizko(x, xp * (c / tp) ** 2, 0.5)), `${SKLONY[k]}: sníh jede dolů a rovnoměrně zrychluje`);
	ok(energieSedi, `${SKLONY[k]}: polohová klesá, část jde třením do vnitřní, součet je stále stejný`);
	ok(sily, `${SKLONY[k]}: šipky jedou se sněhem`);
	const [p, e, u] = energie();
	ok(p === 0 && blizko(u, 80 * podil, 0.05) && blizko(e, 80 * (1 - podil), 0.05) && e > 0, `${SKLONY[k]}: na konci je polohová energie nulová`);
	ok(s.atr('lav-obrys', 'display') === 'inline' && s.cislo('lav-obrys', 'y') === -76 && s.cislo('lav-obrys', 'height') === 56 && s.atr('lav-sily', 'display') === 'none', `${SKLONY[k]}: po sjezdu zbude obrys chybějícího sněhu a žádné šipky`);
	ok(s.text('lav-stav').includes('až na rovinu') && s.text('lav-stav').includes(VETY[1]) && s.ceka() === 0, `${SKLONY[k]}: závěrečný text a konec animace`);
}
ok(casy[2] === 1600 && blizko(casy[1] / casy[2], Math.sqrt(9 / 6), 0.02) && blizko(casy[0] / casy[2], Math.sqrt(9 / 3), 0.02), `čím strmější svah, tím rychlejší sjezd (${casy.join(', ')} ms)`);

console.log('\n— přerušení, návrat a omezený pohyb ——');
{
	const s = spust();
	s.nastav(2, 4, 2);
	s.posun(1500);
	ok(s.x('lav-jede') > 0, 'uprostřed sjezdu je sníh v pohybu');
	s.nastav(0, 1, 0);
	s.posun(3000);
	ok(s.x('lav-jede') === 0 && s.text('lav-napis1') === 'Zatím leží.' && s.atr('lav-jede', 'display') === 'inline' && s.ceka() === 0, 'změna během sjezdu vrátí sníh a stará animace skončí');
	s.nastav(2, 4, 2);
	s.posun(4000);
	s.klik('lav-znovu');
	ok(stisknute(s, 'sklon', 0, 2) === '1' && stisknute(s, 'snih', 1, 4) === '1' && stisknute(s, 'spoj', 0, 2) === '1' && s.text('lav-napis1') === 'Zatím leží.' && s.atr('lav-jede', 'display') === 'inline', '„Začni znovu“ vrátí výchozí stav se sněhem');
	const r = spust(true);
	r.nastav(2, 3, 0);
	ok(r.ceka() === 0 && r.atr('lav-obrys', 'display') === 'inline' && r.cislo('lav-e-polohova', 'height') === 0 && r.text('lav-stav').includes('až na rovinu'), 'omezený pohyb: rovnou výsledek bez animace');
	ok(r.text('lav-stav').includes('Nepomohlo ani to, že krystalky byly pevně přimrzlé.') && !r.text('lav-stav').includes('Krystalky jsou'), 'pevné spojení po utržení: stránka přizná, že ani to nepomohlo');
}

console.log('\n— sloupce energie v okně ——');
for (const klid of [false, true]) {
	const jm = klid ? 'omezený pohyb' : 'běžný pohyb';
	const s = spust(klid, 668);
	ok(s.posuny.length === 0, `${jm}: při načtení stránka neodskočí`);
	let sedi = true;
	for (let k = 0; k < 3; k++) for (let n = 1; n <= 4; n++) for (let v = 0; v < 3; v++) {
		s.nastav(k, n, v);
		s.posuny.length = 0;
		s.klik('lav-spoj-' + v);
		const p = s.posuny;
		if ((k + 1) * n > DRZENI_NAVRH[v] ? !(p.length === 1 && p[0].id === 'lav-svg' && p[0].block === 'end' && p[0].behavior === (klid ? 'auto' : 'smooth') && p[0].faze === (klid ? 'dole' : 'praska')) : p.length) sedi = false;
	}
	ok(sedi, `${jm}: jen po utržení se obrázek posune spodkem do okna, hned na začátku`);
	s.posuny.length = 0;
	s.klik('lav-znovu');
	ok(s.posuny.length === 0, `${jm}: „Začni znovu“ stránkou nehýbe`);
	const v = spust(klid, 667);
	v.nastav(2, 4, 2);
	ok(v.posuny.length === 0, `${jm}: jsou-li sloupce vidět celé, stránka se neposouvá`);
}

console.log(chyb ? `\n❌ ${chyb} kontrol selhalo.` : '\n✅ Všechny kontroly prošly.');
process.exit(chyb ? 1 : 0);
