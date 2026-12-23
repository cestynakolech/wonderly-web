/**
 * Fyzikální tichá pošta (worker.js, třída PostaMistnost + src/data/ticha-posta.ts).
 *
 * Hlídá: celý průběh se 3 a 30 hráči, že nikdo nedostane stejný řetěz dvakrát,
 * že tabule nevidí nic od dětí před kliknutím učitele, cizí role, velikost a tempo
 * zpráv, odpojení a návrat, uspání objektu, prázdné odevzdání a smazání dat.
 *
 * Spuštění: node testy/ticha-posta.mjs [cesta k jinému worker.js]
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { nactiData } from './data.mjs';

const koren = join(dirname(fileURLToPath(import.meta.url)), '..');
let kontrol = 0;
let chyby = 0;
const ok = (podminka, popis) => {
	kontrol++;
	if (!podminka) chyby++;
	console.log(`${podminka ? '✅' : '❌'} ${popis}`);
};

// --- náhrada prostředí Cloudflare ---
let cas = 1_800_000_000_000;
Date.now = () => cas;

class FalesnyWS {
	constructor() { this.poslano = []; this.readyState = 1; this.zavreno = null; this.priloha = null; }
	send(d) { if (this.readyState !== 1) throw new Error('zavřeno'); this.poslano.push(JSON.parse(d)); }
	close(kod) { if (this.readyState === 1) { this.readyState = 3; this.zavreno = kod ?? 1005; } }
	serializeAttachment(p) { this.priloha = structuredClone(p); }
	deserializeAttachment() { return structuredClone(this.priloha); }
	posledni(typ) { return this.poslano.filter((z) => z.typ === typ).at(-1); }
}
let par = null;
globalThis.WebSocketPair = function () { par = { 0: new FalesnyWS(), 1: new FalesnyWS() }; return par; };
globalThis.Response = class {
	constructor(telo, init = {}) { this.telo = telo; this.status = init.status ?? 200; }
	get ok() { return this.status >= 200 && this.status < 300; }
	async json() { return JSON.parse(this.telo); }
};

let nejvetsiHodnota = 0;
class FalesnyState {
	constructor() {
		this.sockety = [];
		this.data = new Map();
		this.budik = null;
		const { data } = this;
		const stav = this;
		this.storage = {
			// kopie dovnitř i ven: co se neuloží, po probuzení nebude
			async get(k) { return structuredClone(data.get(k)); },
			async put(k, v) { nejvetsiHodnota = Math.max(nejvetsiHodnota, JSON.stringify(v).length); data.set(k, structuredClone(v)); },
			async deleteAll() { data.clear(); },
			async setAlarm(t) { stav.budik = t; },
			async deleteAlarm() { stav.budik = null; },
		};
	}
	acceptWebSocket(ws) { this.sockety.push(ws); }
	getWebSockets() { return this.sockety.filter((s) => s.readyState === 1); }
	blockConcurrencyWhile(fn) { this.pripraveno = fn(); }
}

const { PostaMistnost, default: worker } = await import(pathToFileURL(process.argv[2] ?? join(koren, 'worker.js')).href);
const KLIC = 'k'.repeat(36);
// sady čte test vlastní cestou (esbuild), nezávisle na importu ve worker.js
const { transformSync } = await import('esbuild');
const js = transformSync(readFileSync(join(koren, 'src/data/ticha-posta.ts'), 'utf8'), { loader: 'ts', format: 'esm' }).code;
const { SADY } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
const STROJE = 'fyzika/7-rocnik/jednoduche-stroje';
const pojmyCelku = (...celky) => SADY.filter((s) => celky.includes(s.celek)).flatMap((s) => s.pojmy);

class Mistnost {
	static async nova() {
		const m = new Mistnost();
		m.state = new FalesnyState();
		await m.probud();
		m.zalozeni = await m.o.fetch(new Request(`https://posta/zaloz?klic=${KLIC}`));
		return m;
	}
	/** nový objekt nad týmž úložištěm a spojeními = uspání a probuzení */
	async probud() { this.o = new PostaMistnost(this.state); await this.state.pripraveno; }
	async spoj(role) {
		await this.o.fetch(new Request(`https://posta/api/posta/ws?mistnost=ABCD&role=${role}`, { headers: { Upgrade: 'websocket' } }));
		return par[1];
	}
	posli(ws, z) { return this.o.webSocketMessage(ws, typeof z === 'string' ? z : JSON.stringify(z)); }
	async odpoj(ws) { ws.close(1006); await this.o.webSocketClose(ws); }
	async tabule() { const t = await this.spoj('tabule'); await this.posli(t, { typ: 'autorizace', klic: KLIC }); return t; }
	async hrac(prezdivka) { const h = await this.spoj('hrac'); await this.posli(h, { typ: 'prihlas', prezdivka }); return h; }
	async budik() { cas = Math.max(cas, this.state.budik); await this.o.alarm(); }
}
const start = (kol, celky = [STROJE]) => ({ typ: 'start', kol, casKresleni: 60, casPsani: 30, celky });
const cara = (n) => [{ b: 1, t: 0, body: [n, n, n + 1, n + 1] }];
const prace = (stav, i) => ({ typ: 'odevzdej', kolo: stav.kolo, ...(stav.druh === 'kresba' ? { tahy: cara(i) } : { text: `tajny-text-${i}` }) });
const pripravena = async (n) => {
	const m = await Mistnost.nova();
	const t = await m.tabule();
	const h = [];
	for (let i = 0; i < n; i++) h.push(await m.hrac(`prezdivka${i}`));
	return { m, t, h };
};

for (const [n, kol] of [[3, 3], [30, 10]]) {
	console.log(`\n— celý průběh: ${n} hráčů, ${kol} kol —`);
	const { m, t, h } = await pripravena(n);
	ok(t.posledni('stav').hraci.length === n, 'tabule vidí všechny hráče');
	await m.posli(t, start(kol));
	const zadani = h.map((x) => x.posledni('stav').ukol.text);
	ok(new Set(zadani).size === n, 'v prvním kole má každý jiný pojem');
	const retezy = h.map(() => []);
	let navazuje = true;
	const posledniObsah = new Map();
	for (let k = 0; k < kol; k++) {
		const stavy = h.map((x) => x.posledni('stav'));
		navazuje &&= stavy.every((s) => s.kolo === k && s.druh === (k % 2 ? 'text' : 'kresba'));
		stavy.forEach((s, i) => {
			const r = m.o.retezHrace(m.o.hra.hraci[i].id, k);
			retezy[i].push(r);
			if (k) navazuje &&= JSON.stringify(s.ukol.tahy ?? s.ukol.text) === posledniObsah.get(r);
		});
		for (let i = 0; i < n; i++) {
			const z = prace(stavy[i], i);
			posledniObsah.set(retezy[i][k], JSON.stringify(z.tahy ?? z.text));
			await m.posli(h[i], z);
		}
	}
	ok(navazuje, 'kresba a text se střídají a každý dostane práci předchozího z téhož řetězu');
	ok(retezy.every((r) => new Set(r).size === kol), 'nikdo nedostal stejný řetěz dvakrát');
	ok(m.o.hra.faze === 'odhalovani' && h.every((x) => x.posledni('stav').faze === 'odhalovani'), 'po posledním kole začne odhalování');
	const videno = () => JSON.stringify(t.poslano);
	ok(!/tajny-text|"tahy"|prezdivka\d/.test(videno()), 'před kliknutím učitele tabule nedostala žádnou kresbu, text ani přezdívku');
	ok(!m.o.hra.pojmy.some((p) => videno().includes(p.pojem) || videno().includes(p.vysvetleni)), 'ani původní pojem');

	let kroku = 0;
	for (let c = 0; c < n; c++) {
		for (let k = 0; k < kol; k++) { cas += 1000; await m.posli(t, { typ: 'ukaz', retez: c, krok: k }); kroku++; }
		await m.posli(t, { typ: 'pojem', retez: c });
		const p = t.posledni('stav').odhal.pojem;
		if (p.pojem !== m.o.hra.pojmy[c].pojem || !p.vysvetleni) kroku = -1;
		await m.posli(t, { typ: 'dalsi', retez: c });
	}
	ok(kroku === n * kol && t.poslano.filter((z) => z.typ === 'krok').length === n * kol, 'učitel prošel všechny řetězy, na konci každého je správný pojem');
	ok(t.posledni('stav').odhal.hotovo, 'po posledním řetězu je hra hotová');
	await m.posli(t, { typ: 'ukonci' });
	ok(m.state.data.size === 0 && m.state.budik === null, 'ukončení smaže celé úložiště i budík');
	ok([t, ...h].every((x) => x.posledni('konec') && x.zavreno), 'všichni se o konci dozvědí a spojení se zavřou');
}

console.log('\n— odhalování: skrytí a pořadí —');
{
	const { m, t, h } = await pripravena(3);
	await m.posli(t, start(3));
	for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) await m.posli(h[i], prace(h[i].posledni('stav'), i));
	const kroky = () => t.poslano.filter((z) => z.typ === 'krok').length;
	await m.posli(t, { typ: 'ukaz', retez: 0, krok: 1 });
	await m.posli(t, { typ: 'ukaz', retez: 1, krok: 0 });
	await m.posli(t, { typ: 'pojem', retez: 0 });
	ok(kroky() === 0 && !t.posledni('stav').odhal.pojem, 'krok, řetěz ani pojem nejde ukázat na přeskáčku');
	await m.posli(t, { typ: 'preskoc', retez: 0, krok: 0 });
	ok(kroky() === 0 && t.posledni('stav').odhal.krok === 1, 'přeskočený krok se na tabuli vůbec nepošle');
	await m.posli(t, { typ: 'preskoc', retez: 0, krok: 0 });
	ok(t.posledni('stav').odhal.krok === 1, 'dvojklik nepřeskočí další krok');
	await m.posli(t, { typ: 'ukaz', retez: 0, krok: 1 });
	ok(kroky() === 1, 'ukázaný krok se pošle');
	await m.posli(t, { typ: 'skryj', retez: 0, krok: 1 });
	const t2 = await m.tabule();
	ok(t2.posledni('stav').odhal.krok === 2 && !t2.posledni('krok'), 'obnovená tabule je na stejném místě a skryté se jí nevrátí');
	await m.posli(t2, { typ: 'ukaz', retez: 0, krok: 1 });
	const t3 = await m.tabule();
	ok(t3.poslano.filter((z) => z.typ === 'krok').length === 1, 'znovu ukázaný krok obnovená tabule dostane');
	await m.posli(t, { typ: 'prezdivky', videt: true });
	ok(/prezdivka\d/.test(JSON.stringify(t.posledni('stav'))), 'přezdívky se ukážou až na pokyn učitele');
}

console.log('\n— cizí role —');
{
	const { m, t, h } = await pripravena(3);
	const utocnik = await m.spoj('tabule');
	const predtim = JSON.stringify(m.o.hra);
	await m.posli(utocnik, { typ: 'ukonci' });
	ok(utocnik.zavreno === 4003 && JSON.stringify(m.o.hra) === predtim, 'bez klíče nejde hru ukončit');
	const hadac = await m.spoj('tabule');
	await m.posli(hadac, { typ: 'autorizace', klic: 'spatny' });
	ok(hadac.zavreno === 4003 && !hadac.posledni('autorizovano') && !hadac.posledni('stav'), 'se špatným klíčem se nikdo tabulí nestane');
	for (let i = 0; i < 8; i++) await m.posli(await m.spoj('tabule'), { typ: 'autorizace', klic: 'spatny' });
	ok((await m.tabule()).posledni('autorizovano'), 'hádání klíče nezamkne učitele');
	for (const z of [start(3), { typ: 'odeber', id: 2 }, { typ: 'ukonci' }, { typ: 'autorizace', klic: KLIC }, { typ: 'prezdivky', videt: true }]) await m.posli(h[0], z);
	ok(m.o.hra?.faze === 'cekarna' && m.o.hra.hraci.length === 3 && !m.o.hra.hraci[1].videt, 'hráč nemůže spustit, ukončit ani odebírat');
	ok(![...h, utocnik].some((x) => JSON.stringify(x.poslano).includes(KLIC)), 'klíč tabule se nikomu neposílá');
	const cizi = await m.spoj('hrac');
	await m.posli(cizi, { typ: 'odevzdej', kolo: 0, tahy: [] });
	await m.posli(cizi, { typ: 'vrat', klic: 'x'.repeat(36) });
	ok(cizi.poslano.length === 1 && cizi.posledni('neznamy'), 'cizí klíč hráče neprojde');
	const cizi2 = await m.o.fetch(new Request(`https://posta/zaloz?klic=${'z'.repeat(36)}`));
	ok(cizi2.status === 409, 'běžící místnost nejde založit znovu');

	await m.posli(t, start(3));
	const s = h[0].posledni('stav');
	await m.posli(h[0], { ...prace(s, 0), kolo: 1 });
	ok(m.o.hra.hraci[0].odevzdal === -1, 'odevzdání do jiného kola se nepřijme');
	await m.posli(h[0], prace(s, 0));
	const ulozeno = JSON.stringify([...m.state.data].filter(([k]) => k.startsWith('krok')));
	await m.posli(h[0], prace(s, 77));
	ok(JSON.stringify([...m.state.data].filter(([k]) => k.startsWith('krok'))) === ulozeno, 'podruhé v jednom kole odevzdat nejde');
	const pozde = await m.hrac('pozdě');
	ok(pozde.posledni('chyba') && m.o.hra.hraci.length === 3, 'do běžící hry se nový hráč nepřipojí');
	await m.posli(t, { typ: 'odeber', id: m.o.hra.hraci[1].id });
	ok(h[1].zavreno === 4003, 'učitel může hráče odebrat i během hry');
	await m.posli(h[2], prace(h[2].posledni('stav'), 2));
	ok(m.o.hra.kolo === 1, 'a na odebraného se nečeká');
}

console.log('\n— meze vstupů —');
{
	const { m, t, h } = await pripravena(3);
	await m.posli(t, start(4));
	ok(t.posledni('chyba') && m.o.hra.faze === 'cekarna', 'víc kol než hráčů neprojde');
	await m.posli(t, start(3));
	const spatne = [
		'text', [{ b: 9, t: 0, body: [1, 1] }], [{ b: 0, t: 5, body: [1, 1] }], [{ b: 0, t: 0, body: [1, 2, 3] }],
		[{ b: 0, t: 0, body: [1001, 5] }], [{ b: 0, t: 0, body: [1.5, 5] }], [{ b: 0, t: 0, body: ['<b>', 5] }], [null],
		Array(401).fill({ b: 0, t: 0, body: [1, 1] }), [{ b: 0, t: 0, body: Array(10002).fill(1) }],
	];
	for (const tahy of spatne) await m.posli(h[0], { typ: 'odevzdej', kolo: 0, tahy });
	ok(m.o.hra.hraci[0].odevzdal === -1 && h[0].zavreno === null, `${spatne.length} vadných kreseb se odmítne`);
	await m.posli(h[0], { typ: 'odevzdej', kolo: 0, tahy: [{ b: 0, t: 0, body: [1, 1], navic: '<script>' }] });
	ok(!JSON.stringify([...m.state.data]).includes('<script>'), 'neznámá pole kresby se neuloží');
	const nejvetsi = Array.from({ length: 400 }, () => ({ b: 0, t: 0, body: Array.from({ length: 24 }, (_, i) => 700 + i) }));
	await m.posli(h[1], { typ: 'odevzdej', kolo: 0, tahy: nejvetsi });
	ok(m.o.hra.hraci[1].odevzdal === 0, 'kresba těsně pod mezí projde');
	await m.posli(h[2], 'x'.repeat(64001));
	ok(h[2].zavreno === 1009, 'příliš velká zpráva zavře spojení');
	for (let i = 0; i < 31; i++) await m.posli(h[1], { typ: 'nic' });
	ok(h[1].zavreno === 1008, 'příliš rychlé posílání zavře spojení');

	const b = await Mistnost.nova();
	const dlouhy = await b.hrac('A'.repeat(200));
	ok(dlouhy.posledni('prijat').prezdivka.length === 16, 'dlouhá přezdívka se zkrátí');
	ok((await b.hrac(' \n\u200b ')).posledni('chyba'), 'prázdná přezdívka neprojde');
	await b.hrac('Blesk');
	ok((await b.hrac('blesk')).posledni('prijat').prezdivka === 'blesk 2', 'stejná přezdívka dostane číslo');
	for (let i = 0; i < 40; i++) await b.hrac(`h${i}`);
	ok(b.o.hra.hraci.length === 30, 'víc než 30 hráčů se nevejde');
	for (let i = 0; i < 200; i++) await b.spoj('hrac');
	ok(b.state.getWebSockets().length <= 72 && dlouhy.zavreno === null, 'zaplavení spojeními nevyhodí hráče');
}

console.log('\n— odpojení, návrat, uspání, prázdné odevzdání —');
{
	const { m, t, h } = await pripravena(3);
	await m.posli(t, start(3));
	const klic = h[0].posledni('prijat').klic;
	const pojem = h[0].posledni('stav').ukol.text;
	await m.odpoj(h[0]);
	ok(t.posledni('stav').hraci.filter((x) => !x.pripojen).length === 1, 'tabule vidí, že je hráč odpojený');
	await m.probud();
	ok(m.o.hra.faze === 'kolo', 'po uspání objektu hra pokračuje');
	cas += 10_000;
	const zpet = await m.spoj('hrac');
	await m.posli(zpet, { typ: 'vrat', klic });
	ok(zpet.posledni('stav').ukol.text === pojem && zpet.posledni('stav').zbyvaMs === 50_000, 'hráč se vrátí ke svému pojmu i zbývajícímu času');
	const dvojnik = await m.spoj('hrac');
	await m.posli(dvojnik, { typ: 'vrat', klic });
	ok(zpet.zavreno === 4001 && dvojnik.zavreno === null, 'druhé okno téhož hráče nahradí první');

	await m.odpoj(dvojnik);
	await m.posli(h[1], prace(h[1].posledni('stav'), 1));
	await m.posli(h[2], prace(h[2].posledni('stav'), 2));
	ok(m.o.hra.kolo === 0, 'na čerstvě odpojeného se chvíli čeká');
	cas = m.state.budik + 1;
	await m.posli(t, { typ: 'prezdivky', videt: false });
	ok(m.state.budik <= cas, 'jiná zpráva v okamžiku vypršení lhůtu odpojeného nezahodí');
	await m.budik();
	ok(m.o.hra.kolo === 1 && cas <= m.o.hra.konecKola - 30_000, 'pak hra pokračuje bez něj, dřív než vyprší čas');
	const bezKresby = [h[1], h[2]].filter((x) => x.posledni('stav').ukol.tahy === null);
	ok(bezKresby.length === 1, 'kdo má navázat na prázdnou kresbu, dostane úkol bez předlohy');

	for (const x of [h[1], h[2]]) await m.posli(x, { typ: 'odevzdej', kolo: 1, text: '   ' });
	ok(m.o.hra.kolo === 2, 'prázdné odevzdání hru nezastaví');
	ok([h[1], h[2]].every((x) => m.o.hra.pojmy.some((p) => p.pojem === x.posledni('stav').ukol.text)), 'po prázdném nápisu se kreslí poslední známé zadání');

	await m.posli(t, { typ: 'konecKola', kolo: 2 });
	ok(h[1].posledni('stav').zbyvaMs === 0 && m.o.hra.kolo === 2 && m.o.hra.faze === 'kolo', 'ukončení kola učitelem vyzve hráče k odeslání');
	await m.posli(h[1], { typ: 'odevzdej', kolo: 2, tahy: [{ b: 6, t: 0, body: [1, 1] }] });
	await m.budik();
	ok(m.o.hra.faze === 'odhalovani', 'kolo se zavře i bez zbylých odevzdání');
	ok(m.o.hra.kroky.every((r) => r.length === 3 && r[2].prazdne), 'samotná guma se počítá jako prázdná kresba');
}
{
	const { m, t, h } = await pripravena(3);
	await m.posli(t, start(3));
	for (const x of h) await m.odpoj(x);
	while (m.state.budik < m.o.hra.konci) await m.budik();
	ok(m.o.hra.kolo === 0 && m.o.hra.faze === 'kolo', 'výpadek celé třídy hru neprotočí naprázdno');
	cas += 60_000;
	const zpet = await m.spoj('hrac');
	await m.posli(zpet, { typ: 'vrat', klic: h[0].posledni('prijat').klic });
	ok(zpet.posledni('stav').zbyvaMs === 60_000, 'po návratu běží kolo znovu od začátku');
}

console.log('\n— samočinné smazání a cesty workeru —');
{
	const { m, t, h } = await pripravena(3);
	await m.posli(t, start(3));
	await m.posli(h[0], prace(h[0].posledni('stav'), 0));
	const zalozeno = m.o.hra.konci - 2 * 60 * 60 * 1000;
	for (const x of h) await m.odpoj(x);
	for (let i = 0; i < 20 && m.state.budik; i++) await m.budik();
	ok(m.state.data.size === 0 && cas - zalozeno <= 2 * 60 * 60 * 1000, 'nejpozději za 2 hodiny se vše smaže samo');
	const po = await m.spoj('hrac');
	ok(po.zavreno === 4004 && m.state.data.size === 0, 'do zaniklé místnosti se nikdo nepřipojí a nic se nezaloží');

	const volani = [];
	const env = {
		POSTA: { idFromName: (k) => k, get: (kod) => ({ fetch: async (u) => { volani.push([kod, String(u.url ?? u)]); return new Response('ok'); } }) },
		ASSETS: { fetch: async () => new Response('', { status: 404 }) },
	};
	const nova = await worker.fetch(new Request('https://lab/api/posta/nova', { method: 'POST' }), env);
	const { mistnost, klic } = await nova.json();
	ok(/^[A-Z]{4}$/.test(mistnost) && /^[0-9a-f]{36}$/.test(klic), 'založení vrátí čtyři písmena a náhodný klíč');
	ok((await worker.fetch(new Request('https://lab/api/posta/nova'), env)).status === 405, 'místnost nejde založit pouhým otevřením adresy');
	ok((await worker.fetch(new Request('https://lab/api/posta/ws?mistnost=../x'), env)).status === 400, 'neplatný kód se odmítne');
	volani.length = 0;
	await worker.fetch(new Request(`https://lab/api/posta/zaloz?klic=${KLIC}`), env);
	ok(volani.length === 0, 'vnitřní založení není zvenku dostupné');
}

console.log('\n— výběr témat: rozhoduje server —');
{
	const { m, t } = await pripravena(3);
	const spatne = [
		undefined, [], 'fyzika/7-rocnik/sily-kolem-nas', ['fyzika/7-rocnik/neni'], [STROJE, 'fyzika/7-rocnik/neni'], [null], [{}],
		['__proto__'], ['fyzika/7-rocnik/shrnuti'], [STROJE, 'fyzika/8-rocnik/zvuk'], Array(500).fill(STROJE),
	];
	for (const celky of spatne) await m.posli(t, { ...start(3), celky });
	ok(m.o.hra.faze === 'cekarna' && t.poslano.filter((z) => z.typ === 'chyba').length === spatne.length, `${spatne.length} neplatných výběrů se odmítne`);
	const celky = [STROJE, 'fyzika/7-rocnik/zrcadla-a-cocky', STROJE];
	await m.posli(t, { ...start(3, celky), pojmy: [1, 2, 3].map((i) => ({ pojem: `podvrh${i}`, vysvetleni: 'x' })) });
	const seznam = pojmyCelku(...celky);
	ok(m.o.hra.faze === 'kolo' && m.o.hra.pojmy.every((p) => seznam.some((x) => x.pojem === p.pojem && x.vysvetleni === p.vysvetleni)), 'pojmy jsou ze seznamu serveru, podstrčené od klienta se nečtou');
}
{
	// nejmenší celek a o jednoho hráče víc, než kolik má pojmů
	const maly = SADY.reduce((a, b) => (a.pojmy.length <= b.pojmy.length ? a : b));
	const n = maly.pojmy.length + 1;
	if (n <= 30) {
		const { m, t, h } = await pripravena(n);
		await m.posli(t, start(3, [maly.celek]));
		ok(m.o.hra.faze === 'cekarna' && t.posledni('chyba').text.includes(`${n}`) && t.posledni('chyba').text.includes(`${n - 1}`), `${n} hráčů a ${n - 1} pojmů: hra nespadne, řekne obě čísla a zůstane v čekárně`);
		await m.posli(t, start(3, [maly.celek, maly.celek]));
		ok(m.o.hra.faze === 'cekarna', 'stejný celek poslaný dvakrát pojmy nepřidá');
		const dalsi = SADY.find((s) => s !== maly && s.celek.split('/')[1] === maly.celek.split('/')[1]);
		await m.posli(t, start(3, [maly.celek, dalsi.celek]));
		ok(new Set(h.map((x) => x.posledni('stav').ukol?.text)).size === n, 'po přidání dalšího tématu má každý jiný pojem');
	}
}
for (const rocnik of ['6', '7', '8', '9']) {
	const { m, t, h } = await pripravena(30);
	await m.posli(t, start(3, SADY.filter((s) => s.celek.startsWith(`fyzika/${rocnik}-`)).map((s) => s.celek)));
	const zadani = h.map((x) => x.posledni('stav').ukol?.text.toLocaleLowerCase('cs'));
	ok(m.o.hra.faze === 'kolo' && new Set(zadani).size === 30, `celý ${rocnik}. ročník: 30 hráčů, 30 různých pojmů`);
}
{
	// Místnost založená před rozšířením: uložený stav i zpráva „start“ staré tabule.
	const m = new Mistnost();
	m.state = new FalesnyState();
	const hrac = (id) => ({ id, klic: `hrac-${id}`.padEnd(36, 'x'), prezdivka: `h${id}`, videt: false, odebran: false, odevzdal: -1, odpojenV: null });
	await m.state.storage.put('hra', { klic: KLIC, konci: cas + 3_600_000, faze: 'cekarna', hraci: [1, 2, 3].map(hrac), dalsiId: 4 });
	await m.probud();
	const t = await m.tabule();
	const h = [];
	for (const i of [1, 2, 3]) { const x = await m.spoj('hrac'); await m.posli(x, { typ: 'vrat', klic: hrac(i).klic }); h.push(x); }
	await m.posli(t, { typ: 'start', kol: 3, casKresleni: 60, casPsani: 30, pojmy: pojmyCelku(STROJE).map(({ pojem, vysvetleni }) => ({ pojem, vysvetleni })) });
	for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) await m.posli(h[i], prace(h[i].posledni('stav'), i));
	ok(m.o.hra.faze === 'odhalovani' && m.o.hra.pojmy.every((p) => pojmyCelku(STROJE).some((x) => x.pojem === p.pojem)), 'místnost a tabule otevřené před rozšířením doběhnou s původním celkem');
}

console.log('\n— pojmy —');
{
	const { temata } = await nactiData();
	// Schváleno učitelem před zavedením meze 4 slov; zůstává beze změny.
	const DELSI = new Set(['auto po nárazu do zdi']);
	// Jediná stránka záměrně bez pojmu: nejde rozumně nakreslit (rozhodnuto 23. 12. 2026).
	const BEZ_POJMU = new Set(['fyzika/9-rocnik/jaderna-fyzika/kvarky']);
	const slov = (t) => t.trim().split(/\s+/).length;
	/** vady v sadách; prázdné pole = v pořádku */
	const vadyDat = (sady) => {
		const vady = [];
		const videno = new Map();
		for (const { celek, pojmy } of sady) {
			const [predmet, rocnik, slug] = celek.split('/');
			const tema = temata[`${predmet}/${rocnik}`]?.find((t) => t.slug === slug);
			if (!tema || slug === 'shrnuti') vady.push(`${celek}: takový celek učiva není`);
			if (videno.has(celek)) vady.push(`${celek}: celek dvakrát`);
			videno.set(celek, celek);
			if (!pojmy.length) vady.push(`${celek}: žádný pojem`);
			for (const x of tema?.podtemata ?? []) {
				const klic = `${celek}/${x.slug}`;
				if (pojmy.some((p) => p.stranka === klic) === BEZ_POJMU.has(klic)) vady.push(`${klic}: ${BEZ_POJMU.has(klic) ? 'výjimka „bez pojmu“ už neplatí' : 'stránka nemá žádný pojem'}`);
			}
			for (const p of pojmy) {
				const kde = `${celek} „${p.pojem}“`;
				if (!tema?.podtemata.some((x) => p.stranka === `${celek}/${x.slug}`)) vady.push(`${kde}: neexistující stránka ${p.stranka}`);
				if (!p.pojem?.trim() || (slov(p.pojem) > 4 && !DELSI.has(p.pojem)) || p.pojem.length > 60) vady.push(`${kde}: pojem má mít 1 až 4 slova`);
				if (!p.vysvetleni?.trim() || slov(p.vysvetleni) > 20 || p.vysvetleni.length > 300) vady.push(`${kde}: vysvětlení má mít nejvýš 20 slov`);
				if (!/^[^.!?]+[.]$/.test(p.vysvetleni.replace(/(\d)[.](?=\s?\d)/g, '$1'))) vady.push(`${kde}: vysvětlení není jedna věta`);
				const klic = `${rocnik} ${p.pojem.trim().toLocaleLowerCase('cs')}`;
				if (videno.has(klic)) vady.push(`${kde}: v ročníku už je (${videno.get(klic)})`);
				videno.set(klic, celek);
			}
		}
		return vady;
	};
	const vady = vadyDat(SADY);
	for (const v of vady) console.log(`   ${v}`);
	ok(vady.length === 0, `${SADY.length} celků, ${SADY.flatMap((s) => s.pojmy).length} pojmů: klíče, délky, jedna věta, bez opakování v ročníku`);
	const otisk = createHash('sha256').update(JSON.stringify(pojmyCelku(STROJE).map(({ pojem, vysvetleni, stranka }) => ({ pojem, vysvetleni, stranka })))).digest('hex');
	ok(otisk === '10eed0851f3dd00ca623f6cd8423d9ea5fb6d87df7acea438c196380d7f03af7', 'původních 33 pojmů jednoduchých strojů je beze změny');
	const celky = ['6', '7', '8', '9'].flatMap((r) => temata[`fyzika/${r}-rocnik`].filter((t) => t.slug !== 'shrnuti').map((t) => `fyzika/${r}-rocnik/${t.slug}`));
	ok(celky.every((c) => SADY.some((s) => s.celek === c)), `pokryté jsou všechny celky učiva fyziky (${celky.length})`);

	// Měřidlo samo: každá podstrčená chyba se musí najít, jinak je „0 vad“ bezcenné.
	const podvrh = (uprav) => { const s = structuredClone(SADY); uprav(s); return vadyDat(s).length; };
	const v7 = SADY.map((s, i) => [s, i]).filter(([s]) => s.celek.startsWith('fyzika/7-')).map(([, i]) => i);
	const podvrhy = {
		'neexistující stránka': (s) => { s[0].pojmy[0].stranka += '-x'; },
		'stránka jiného celku': (s) => { s[0].pojmy[0].stranka = s[1].pojmy[0].stranka; },
		'neexistující celek': (s) => { s[0].celek += '-x'; },
		'pět slov v pojmu': (s) => { s[0].pojmy[0].pojem = 'jedna dvě tři čtyři pět'; },
		'21 slov ve vysvětlení': (s) => { s[0].pojmy[0].vysvetleni = `${'slovo '.repeat(20)}slovo.`; },
		'dvě věty': (s) => { s[0].pojmy[0].vysvetleni = 'První věta. Druhá věta.'; },
		'stejný pojem ve dvou celcích ročníku, jen velkým písmenem': (s) => { s[v7[0]].pojmy[0].pojem = s[v7[1]].pojmy[0].pojem.toUpperCase(); },
		'stránka bez pojmu': (s) => { const x = s[0].pojmy[0].stranka; s[0].pojmy = s[0].pojmy.filter((p) => p.stranka !== x); },
		'prázdný celek': (s) => { s[0].pojmy = []; },
	};
	const nechycene = Object.entries(podvrhy).filter(([, u]) => podvrh(u) === 0).map(([n]) => n);
	ok(nechycene.length === 0, `kontrola dat najde všech ${Object.keys(podvrhy).length} podstrčených chyb${nechycene.length ? `; NENAŠLA: ${nechycene.join(', ')}` : ''}`);

	const stranka = readFileSync(join(koren, 'src/pages/hry/ticha-posta.astro'), 'utf8');
	ok(!/data-[a-z]+=\{JSON\.stringify\(SADY/.test(stranka), 'pojmy se nevkládají do stránky tabule');
}

ok(nejvetsiHodnota < 128 * 1024, `největší uložená hodnota má ${Math.round(nejvetsiHodnota / 1024)} kB (mez 128 kB)`);
console.log(`\n${chyby === 0 ? '✅' : '❌'} Tichá pošta: ${chyby === 0 ? 'vše sedí' : `${chyby} chyb`}. (${kontrol} kontrol)`);
process.exit(chyby === 0 ? 0 : 1);
