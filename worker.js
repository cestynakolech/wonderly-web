import { SADY as POSTA_SADY } from './src/data/ticha-posta.ts';

/**
 * Herní místnost Fyzikální ligy (Durable Object).
 * Tabule (interaktivka) řídí hru, tablety týmů posílají odpovědi.
 * DO jen bezpečně přeposílá zprávy a pamatuje si poslední stav pro připojení
 * opozdilců — pravidla a body počítá stránka tabule.
 */
export class LigaMistnost {
	constructor(state) {
		this.state = state;
		this.spojeni = new Map(); // WebSocket -> { role: 'tabule'|'ceka'|'tym', id, jmeno }
		this.posledniFaze = null; // poslední zpráva tabule (pro nově připojené)
		this.dalsiId = 1;
		// Tajný klíč tabule. Vzniká při zakládání místnosti a NIKDY se neposílá týmům.
		// Bez něj se role tabule nedá získat — čtyřpísmenný kód místnosti zná celá
		// třída, takže sám o sobě nesmí stačit k řízení hry.
		this.klic = null;
		this.spatnePokusy = 0;
		this.blokovanoDo = 0;
		state.blockConcurrencyWhile?.(async () => {
			const ulozeny = await state.storage?.get('klic');
			// pozor na pořadí: klíč zapsaný mezitím zakládáním místnosti se
			// NESMÍ přepsat zpět na null, jinak by šlo místnost založit dvakrát
			if (ulozeny && !this.klic) this.klic = ulozeny;
		});
	}

	async fetch(request) {
		const url = new URL(request.url);

		// interní: založení místnosti (volá jen samotný worker, ne prohlížeč)
		if (url.pathname.endsWith('/zaloz')) {
			const novy = url.searchParams.get('klic') ?? '';
			if (this.klic) return new Response('obsazeno', { status: 409 });
			if (novy.length < 20) return new Response('slabý klíč', { status: 400 });
			this.klic = novy;
			await this.state.storage?.put('klic', novy);
			return new Response('ok');
		}

		if (request.headers.get('Upgrade') !== 'websocket') {
			return new Response('Očekáván WebSocket', { status: 426 });
		}
		// Role tabule se NEDÁVÁ podle URL — kdo o ni žádá, musí ji nejdřív doložit
		// klíčem v první zprávě. Do té doby nemá žádná práva (role 'ceka').
		const chceTabuli = url.searchParams.get('role') === 'tabule';
		const par = new WebSocketPair();
		const [klient, server] = Object.values(par);
		server.accept();
		const meta = { role: chceTabuli ? 'ceka' : 'tym', id: chceTabuli ? 0 : this.dalsiId++, jmeno: '' };
		this.spojeni.set(server, meta);

		server.addEventListener('message', (udalost) => {
			let zprava;
			try {
				zprava = JSON.parse(udalost.data);
			} catch {
				return;
			}

			// čekatel na roli tabule: přijímá se JEN autorizace, nic jiného nerozesílá
			if (meta.role === 'ceka') {
				if (zprava.typ !== 'autorizace') return;
				if (Date.now() < this.blokovanoDo) {
					this.posli(server, { typ: 'zamitnuto', duvod: 'Příliš mnoho pokusů, zkus to za chvíli.' });
					try { server.close(1008, 'blokováno'); } catch {}
					return;
				}
				if (!this.klic || String(zprava.klic ?? '') !== this.klic) {
					this.spatnePokusy++;
					if (this.spatnePokusy >= 5) this.blokovanoDo = Date.now() + 10 * 60 * 1000;
					this.posli(server, { typ: 'zamitnuto', duvod: 'Neplatný klíč tabule.' });
					try { server.close(1008, 'neplatný klíč'); } catch {}
					this.spojeni.delete(server);
					return;
				}
				this.spatnePokusy = 0;
				meta.role = 'tabule';
				this.posli(server, { typ: 'autorizovano' });
				return;
			}

			if (meta.role === 'tabule') {
				// tabule vysílá stav hry všem týmům
				if (zprava.typ === 'faze') this.posledniFaze = zprava;
				this.rozesli('tym', zprava);
			} else {
				// tým se hlásí nebo odpovídá — jde to jen tabuli
				if (zprava.typ === 'prihlaseni') {
					meta.jmeno = String(zprava.jmeno ?? '').slice(0, 24) || `Tým ${meta.id}`;
					this.posli(server, { typ: 'prijat', id: meta.id, jmeno: meta.jmeno });
					if (this.posledniFaze) this.posli(server, this.posledniFaze);
				}
				this.rozesli('tabule', { ...zprava, id: meta.id, jmeno: meta.jmeno, cas: Date.now() });
			}
		});

		const uklid = () => {
			this.spojeni.delete(server);
			if (meta.role === 'tym' && meta.jmeno) {
				this.rozesli('tabule', { typ: 'odpojeni', id: meta.id, jmeno: meta.jmeno });
			}
		};
		server.addEventListener('close', uklid);
		server.addEventListener('error', uklid);

		return new Response(null, { status: 101, webSocket: klient });
	}

	posli(ws, zprava) {
		try {
			ws.send(JSON.stringify(zprava));
		} catch {}
	}

	rozesli(komu, zprava) {
		for (const [ws, meta] of this.spojeni) {
			if (meta.role === komu) this.posli(ws, zprava);
		}
	}
}

/**
 * Odemčení zamčené stránky na tabuli z telefonu, bez psaní hesla na tabuli
 * (viz OdemceniTelefonem.astro + /odemknout/). Tabule založí jednorázový
 * kód, telefon ho naskenuje jako QR a potvrdí učitelským heslem — worker
 * heslo ověří (OTISK_TABULE níž) a DO jen pamatuje stav a počet pokusů.
 * Heslo samo se sem NIKDY neposílá ani neukládá, jen výsledek porovnání.
 *
 * Táž třída se používá i jako úložiště „zapamatovaných" telefonů — worker si
 * pro to vyžádá SAMOSTATNOU instanci přes idFromName('zapamatovane-telefony')
 * (žádná nová třída, žádná migrace). Ta instance nikdy nedostane /zaloz ani
 * alarm, jen /telefon-pridej a /telefon-over, a ukládá otisky pod JINÝM
 * klíčem úložiště ('telefony', ne 'data'), aby si obě role vzájemně nepřepsaly
 * data, kdyby náhodou sdílely storage.
 */
export class TabuleOdemceni {
	constructor(state) {
		this.state = state;
		this.tajne = null;
		this.odemceno = false;
		this.pokusy = 0;
		state.blockConcurrencyWhile?.(async () => {
			const ulozene = await state.storage?.get('data');
			if (ulozene) {
				this.tajne = ulozene.tajne;
				this.odemceno = ulozene.odemceno;
				this.pokusy = ulozene.pokusy;
			}
		});
	}

	async ulozit() {
		await this.state.storage?.put('data', { tajne: this.tajne, odemceno: this.odemceno, pokusy: this.pokusy });
	}

	async fetch(request) {
		const url = new URL(request.url);
		const hlavicky = { 'content-type': 'application/json', 'cache-control': 'no-store' };

		// interní: založení kódu (volá jen samotný worker)
		if (url.pathname.endsWith('/zaloz')) {
			this.tajne = url.searchParams.get('tajne') ?? '';
			this.odemceno = false;
			this.pokusy = 0;
			await this.ulozit();
			// po 10 minutách kód sám zanikne, i kdyby ho nikdo nepoužil
			await this.state.storage?.setAlarm(Date.now() + 10 * 60 * 1000);
			return new Response('ok');
		}

		if (url.pathname.endsWith('/stav')) {
			const t = url.searchParams.get('tajne') ?? '';
			if (!this.tajne || t !== this.tajne) {
				return new Response(JSON.stringify({ stav: 'neplatne' }), { headers: hlavicky });
			}
			return new Response(JSON.stringify({ stav: this.odemceno ? 'odemceno' : 'ceka' }), { headers: hlavicky });
		}

		// zrušení z telefonu (tlačítko „Zrušit") nebo z tabule po vypršení —
		// odpověď je vždy stejná, ať tajné sedělo nebo ne, ať to nepomáhá hádání
		if (url.pathname.endsWith('/zrus')) {
			const t = url.searchParams.get('tajne') ?? '';
			if (this.tajne && t === this.tajne) {
				await this.state.storage?.deleteAll();
				await this.state.storage?.deleteAlarm();
				this.tajne = null;
				this.odemceno = false;
				this.pokusy = 0;
			}
			return new Response(JSON.stringify({ ok: true }), { headers: hlavicky });
		}

		// interní: přidání otisku zapamatovaného telefonu (volá jen worker, jen na
		// instanci 'zapamatovane-telefony') — max 10 telefonů, nejstarší vypadne.
		// Ukládá se i otisk HESLA, se kterým klíč vznikl (heslo_otisk = aktuální
		// OTISK_TABULE) — klíč tak platí jen dokud platí totéž heslo. Ztracený
		// telefon: změňte heslo (OTISK_TABULE) — všechny zapamatované telefony
		// tím přestanou platit.
		if (url.pathname.endsWith('/telefon-pridej')) {
			const otisk = url.searchParams.get('otisk') ?? '';
			const heslo = url.searchParams.get('heslo_otisk') ?? '';
			if (!/^[0-9a-f]{64}$/.test(otisk) || !/^[0-9a-f]{64}$/.test(heslo)) {
				return new Response('Neplatný otisk', { status: 400 });
			}
			const seznam = (await this.state.storage?.get('telefony')) ?? [];
			seznam.push({ klic: otisk, heslo });
			while (seznam.length > 10) seznam.shift();
			await this.state.storage?.put('telefony', seznam);
			return new Response('ok');
		}

		// interní: je tenhle otisk mezi zapamatovanými telefony A vznikl s aktuálně
		// platným heslem? Starý formát položky (holý řetězec, bez uloženého hesla)
		// bereme jako neplatný — nemáme se s čím porovnat.
		if (url.pathname.endsWith('/telefon-over')) {
			const otisk = url.searchParams.get('otisk') ?? '';
			const heslo = url.searchParams.get('heslo_otisk') ?? '';
			const seznam = (await this.state.storage?.get('telefony')) ?? [];
			const znamy = seznam.some((p) => typeof p === 'object' && p !== null && p.klic === otisk && p.heslo === heslo);
			return new Response(JSON.stringify({ znamy }), { headers: hlavicky });
		}

		// interní: worker už heslo ověřil (SHA-256 proti OTISK_TABULE), sem posílá
		// jen výsledek porovnání — DO samo heslo nikdy nevidí
		if (url.pathname.endsWith('/over')) {
			if (!this.tajne) {
				return new Response(JSON.stringify({ chyba: 'Kód vypršel, na tabuli klikněte znovu.' }), { status: 410, headers: hlavicky });
			}
			if (this.pokusy >= 5) {
				return new Response(JSON.stringify({ chyba: 'Příliš mnoho pokusů.' }), { status: 429, headers: hlavicky });
			}
			const spravne = url.searchParams.get('spravne') === 'true';
			if (!spravne) {
				this.pokusy++;
				await this.ulozit();
				return new Response(
					JSON.stringify({ chyba: 'Špatné heslo.', zbyva: Math.max(0, 5 - this.pokusy) }),
					{ status: 401, headers: hlavicky },
				);
			}
			this.odemceno = true;
			await this.ulozit();
			return new Response(JSON.stringify({ ok: true }), { headers: hlavicky });
		}

		return new Response('Neznámá cesta', { status: 404 });
	}

	// po 10 minutách kód smažeme, aby QR na tabuli přestalo platit
	async alarm() {
		await this.state.storage?.deleteAll();
		this.tajne = null;
		this.odemceno = false;
		this.pokusy = 0;
	}
}

/**
 * Místnost Fyzikální tiché pošty (Durable Object).
 * Na rozdíl od ligy řídí hru SERVER: hlídá role, pořadí kol, čas i velikost zpráv.
 *
 * Soukromí: kresby a texty žijí jen v úložišti místnosti. Smažou se při ukončení
 * hry učitelem, nejpozději 2 hodiny po založení (alarm). Tabule dostane kresbu,
 * text i přezdívku teprve ve chvíli, kdy učitel klikne na „Ukázat" — do té doby
 * v prohlížeči tabule vůbec nejsou.
 *
 * Uspání: spojení se přijímají přes acceptWebSocket (role je v příloze spojení)
 * a stav hry je v úložišti, takže uspaný objekt po probuzení pokračuje. Každý krok
 * řetězu má vlastní klíč „krok:<řetěz>:<kolo>", aby žádná hodnota nepřerostla.
 */
const POSTA = {
	ZIVOTNOST: 2 * 60 * 60 * 1000,
	MIN_HRACU: 3,
	MAX_HRACU: 30,
	MIN_KOL: 2,
	MAX_KOL: 10,
	REZERVA: 5000, // po vypršení času čekáme, než dorazí rozdělaná práce
	ODPOJENI: 20000, // tak dlouho čekáme na odpojeného, když ostatní už mají hotovo
	MAX_ZPRAVA: 64000, // znaků v jedné zprávě
	MAX_TAHU: 400,
	MAX_BODU: 5000, // bodů v celé kresbě
	SIRKA: 1000,
	VYSKA: 750,
	GUMA: 6, // barvy 0–5, 6 = guma
	MAX_TEXT: 80,
	MAX_PREZDIVKA: 16,
	MAX_NEPRIHLASENYCH: 40,
	TEMPO_OKNO: 10000,
	TEMPO_ZPRAV: 30,
};

const postaNahodne = (bajtu) => {
	const pole = new Uint8Array(bajtu);
	crypto.getRandomValues(pole);
	return [...pole].map((b) => b.toString(16).padStart(2, '0')).join('');
};
const postaCele = (n, od, po) => Number.isInteger(n) && n >= od && n <= po;
/** jeden řádek čistého textu: bez řídicích a neviditelných znaků, zkrácený */
const postaText = (t, max) =>
	typeof t === 'string'
		? [...t.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim()
		: '';
const postaZamichej = (pole) => {
	const p = [...pole];
	for (let i = p.length - 1; i > 0; i--) {
		const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
		[p[i], p[j]] = [p[j], p[i]];
	}
	return p;
};
/**
 * Různé pojmy vybraných celků podle VLASTNÍHO seznamu serveru; null = neplatný výběr
 * (neznámý celek nebo celky z víc ročníků).
 */
function postaPojmy(celky) {
	if (!Array.isArray(celky) || !celky.length || celky.length > POSTA_SADY.length) return null;
	const sady = [...new Set(celky)].map((c) => POSTA_SADY.find((s) => s.celek === c));
	if (sady.includes(undefined)) return null;
	const rocnik = (s) => s.celek.split('/').slice(0, 2).join('/');
	if (sady.some((s) => rocnik(s) !== rocnik(sady[0]))) return null;
	const ruzne = new Map();
	for (const { pojem, vysvetleni } of sady.flatMap((s) => s.pojmy)) {
		const klic = pojem.trim().toLocaleLowerCase('cs');
		if (!ruzne.has(klic)) ruzne.set(klic, { pojem, vysvetleni });
	}
	return [...ruzne.values()];
}
/** kresba = seznam tahů s omezenými celými čísly; cokoli jiného je null */
function postaKresba(tahy) {
	if (!Array.isArray(tahy) || tahy.length > POSTA.MAX_TAHU) return null;
	let bodu = 0;
	const ciste = [];
	for (const tah of tahy) {
		if (!tah || !postaCele(tah.b, 0, POSTA.GUMA) || !postaCele(tah.t, 0, 1)) return null;
		const body = tah.body;
		if (!Array.isArray(body) || body.length < 2 || body.length % 2) return null;
		bodu += body.length / 2;
		if (bodu > POSTA.MAX_BODU) return null;
		for (let i = 0; i < body.length; i += 2) {
			if (!postaCele(body[i], 0, POSTA.SIRKA) || !postaCele(body[i + 1], 0, POSTA.VYSKA)) return null;
		}
		ciste.push({ b: tah.b, t: tah.t, body: [...body] });
	}
	return ciste;
}

export class PostaMistnost {
	constructor(state) {
		this.state = state;
		this.hra = null;
		this.tempo = new WeakMap();
		// „ping" → „pong" vyřídí Cloudflare sám, objekt se kvůli tomu nebudí
		if (typeof WebSocketRequestResponsePair !== 'undefined') {
			state.setWebSocketAutoResponse?.(new WebSocketRequestResponsePair('ping', 'pong'));
		}
		state.blockConcurrencyWhile(async () => {
			this.hra = (await state.storage.get('hra')) ?? null;
		});
	}

	async fetch(request) {
		const url = new URL(request.url);

		// interní: založení místnosti (volá jen worker; zvenku vede jen /api/posta/ws)
		if (url.pathname === '/zaloz') {
			const klic = url.searchParams.get('klic') ?? '';
			if (klic.length < 20) return new Response('slabý klíč', { status: 400 });
			if (this.hra && Date.now() < this.hra.konci) return new Response('obsazeno', { status: 409 });
			if (this.hra) await this.smaz('Místnost vypršela.');
			this.hra = { klic, konci: Date.now() + POSTA.ZIVOTNOST, faze: 'cekarna', hraci: [], dalsiId: 1 };
			await this.uloz();
			return new Response('ok');
		}

		if (request.headers.get('Upgrade') !== 'websocket') {
			return new Response('Očekáván WebSocket', { status: 426 });
		}
		const [klient, server] = Object.values(new WebSocketPair());
		this.state.acceptWebSocket(server);
		if (!this.hra) {
			this.odmitni(server, 'Místnost s tímhle kódem není otevřená.', 4004);
			return new Response(null, { status: 101, webSocket: klient });
		}
		// Role tabule se podle adresy NEDÁVÁ, jen se o ni žádá; doloží ji až klíč.
		const role = url.searchParams.get('role') === 'tabule' ? 'ceka' : 'host';
		server.serializeAttachment({ role, od: Date.now() });
		// zaplavení nepřihlášenými spojeními: nejstarší z nich uvolní místo
		const nepr = this.spojeni(role);
		if (nepr.length > POSTA.MAX_NEPRIHLASENYCH) {
			nepr.sort((a, b) => a.deserializeAttachment().od - b.deserializeAttachment().od);
			this.odmitni(nepr[0], 'Příliš mnoho spojení, zkus to znovu.', 1013);
		}
		return new Response(null, { status: 101, webSocket: klient });
	}

	async webSocketMessage(ws, data) {
		if (typeof data !== 'string' || data.length > POSTA.MAX_ZPRAVA) {
			return this.odmitni(ws, 'Zpráva je příliš velká.', 1009);
		}
		const ted = Date.now();
		let t = this.tempo.get(ws);
		if (!t || ted - t.od > POSTA.TEMPO_OKNO) this.tempo.set(ws, (t = { od: ted, pocet: 0 }));
		if (++t.pocet > POSTA.TEMPO_ZPRAV) return this.odmitni(ws, 'Příliš mnoho zpráv najednou.', 1008);

		let z;
		try {
			z = JSON.parse(data);
		} catch {
			return;
		}
		if (!z || typeof z !== 'object') return;
		if (!this.hra) return this.odmitni(ws, 'Hra skončila.', 4004);
		if (ted >= this.hra.konci) return this.smaz('Místnost vypršela.');

		const meta = ws.deserializeAttachment() ?? {};
		if (meta.role === 'ceka') {
			// Klíč má 144 náhodných bitů, uhodnout nejde. Žádné zamykání po pár
			// pokusech: žák by tím mohl učiteli zabránit v návratu do hry.
			if (z.typ !== 'autorizace' || z.klic !== this.hra.klic) return this.odmitni(ws, 'Neplatný klíč tabule.', 4003);
			ws.serializeAttachment({ role: 'tabule' });
			this.posli(ws, { typ: 'autorizovano' });
			this.posli(ws, this.pohledTabule());
			return this.posliOdkryte(ws);
		}
		if (meta.role === 'tabule') return this.prikazTabule(ws, z);
		if (meta.role === 'host') return this.prihlaseni(ws, z);
		if (meta.role === 'hrac' && z.typ === 'odevzdej') return this.odevzdani(ws, meta.id, z);
	}

	async webSocketClose(ws) {
		try { ws.close(); } catch {}
		const meta = ws.deserializeAttachment();
		if (!this.hra || meta?.role !== 'hrac' || this.jePripojen(meta.id, ws)) return;
		const hrac = this.hra.hraci.find((h) => h.id === meta.id);
		if (!hrac) return;
		hrac.odpojenV = Date.now();
		await this.uloz();
		this.stavTabuli(ws);
		if (this.hra?.faze === 'kolo') await this.overKolo(ws);
	}

	async webSocketError(ws) {
		await this.webSocketClose(ws);
	}

	async alarm() {
		if (!this.hra || Date.now() >= this.hra.konci) return this.smaz('Místnost vypršela.');
		if (this.hra.faze === 'kolo') await this.overKolo();
		else await this.uloz();
	}

	// ---- hráči ----

	async prihlaseni(ws, z) {
		const hra = this.hra;
		let hrac;
		if (z.typ === 'vrat') {
			hrac = typeof z.klic === 'string' && hra.hraci.find((h) => !h.odebran && h.klic === z.klic);
			if (!hrac) return this.posli(ws, { typ: 'neznamy' });
			for (const stare of this.spojeni('hrac', hrac.id)) {
				try { stare.close(4001, 'otevřeno jinde'); } catch {}
			}
		} else if (z.typ === 'prihlas') {
			const zaklad = postaText(z.prezdivka, POSTA.MAX_PREZDIVKA);
			if (!zaklad) return this.posli(ws, { typ: 'chyba', text: 'Napiš přezdívku.' });
			if (hra.faze !== 'cekarna') return this.posli(ws, { typ: 'chyba', text: 'Hra už běží. Počkej na další.' });
			if (hra.hraci.length >= POSTA.MAX_HRACU) return this.posli(ws, { typ: 'chyba', text: 'Místnost je plná.' });
			const obsazene = new Set(hra.hraci.map((h) => h.prezdivka.toLocaleLowerCase('cs')));
			let prezdivka = zaklad;
			for (let i = 2; obsazene.has(prezdivka.toLocaleLowerCase('cs')); i++) prezdivka = `${zaklad} ${i}`;
			hrac = { id: hra.dalsiId++, klic: postaNahodne(18), prezdivka, videt: false, odebran: false, odevzdal: -1 };
			hra.hraci.push(hrac);
		} else return;

		hrac.odpojenV = null;
		ws.serializeAttachment({ role: 'hrac', id: hrac.id });
		// všichni byli pryč a čas mezitím vypršel: kolo se pustí celé znovu
		if (hra.faze === 'kolo' && hra.ceka) {
			hra.ceka = false;
			hra.konecKola = Date.now() + this.casKola() * 1000;
		}
		await this.uloz();
		this.posli(ws, { typ: 'prijat', klic: hrac.klic, prezdivka: hrac.prezdivka });
		this.posli(ws, await this.pohledHrace(hrac));
		this.stavTabuli();
	}

	async odevzdani(ws, id, z) {
		const hra = this.hra;
		const hrac = hra.hraci.find((h) => h.id === id && !h.odebran);
		if (!hrac || hra.faze !== 'kolo' || z.kolo !== hra.kolo || hrac.odevzdal >= hra.kolo) {
			if (hrac) this.posli(ws, await this.pohledHrace(hrac));
			return;
		}
		let obsah;
		if (this.druh(hra.kolo) === 'kresba') {
			const tahy = postaKresba(z.tahy);
			if (!tahy) return this.posli(ws, { typ: 'chyba', text: 'Kresbu se nepodařilo přijmout.' });
			obsah = { tahy, prazdne: !tahy.some((t) => t.b !== POSTA.GUMA) };
		} else {
			if (typeof z.text !== 'string') return this.posli(ws, { typ: 'chyba', text: 'Nápis se nepodařilo přijmout.' });
			const text = postaText(z.text, POSTA.MAX_TEXT);
			obsah = { text, prazdne: !text };
		}
		const retez = this.retezHrace(id, hra.kolo);
		hrac.odevzdal = hra.kolo;
		hra.kroky[retez][hra.kolo] = { id, prazdne: obsah.prazdne, stav: 'ceka' };
		if (!obsah.prazdne) await this.state.storage.put(`krok:${retez}:${hra.kolo}`, obsah);
		await this.uloz();
		this.posli(ws, await this.pohledHrace(hrac));
		this.stavTabuli();
		await this.overKolo();
	}

	// ---- tabule ----

	async prikazTabule(ws, z) {
		const hra = this.hra;
		const o = hra.odhal;
		const naRade = hra.faze === 'odhalovani' && z.retez === o.retez && !o.hotovo;
		switch (z.typ) {
			case 'ukonci':
				return this.smaz('Učitel hru ukončil.');
			case 'odeber': {
				const hrac = hra.hraci.find((h) => h.id === z.id);
				if (!hrac) return;
				if (hra.faze === 'cekarna') hra.hraci = hra.hraci.filter((h) => h !== hrac);
				else hrac.odebran = true;
				await this.uloz();
				for (const s of this.spojeni('hrac', hrac.id)) this.odmitni(s, 'Učitel tě z hry odebral.', 4003);
				this.stavTabuli();
				if (hra.faze === 'kolo') await this.overKolo();
				return;
			}
			case 'prezdivky': // bez id všechny právě připojené, s id jen jedna
				for (const h of hra.hraci) if (z.id === undefined || h.id === z.id) h.videt = z.videt === true;
				break;
			case 'start': {
				const chyba = await this.start(z);
				if (chyba) this.posli(ws, { typ: 'chyba', text: chyba });
				return;
			}
			case 'konecKola': // hráči pošlou, co mají, kolo se zavře po krátké rezervě
				if (hra.faze !== 'kolo' || z.kolo !== hra.kolo || Date.now() >= hra.konecKola) return;
				hra.konecKola = Date.now();
				hra.ceka = false;
				await this.uloz();
				await this.stavHracum();
				break;
			case 'ukaz': {
				if (!naRade || !postaCele(z.krok, 0, Math.min(o.krok, hra.kol - 1))) return;
				hra.kroky[o.retez][z.krok].stav = 'ukazan';
				if (z.krok === o.krok) o.krok++;
				await this.uloz();
				this.stavTabuli();
				return this.posliKrok(this.spojeni('tabule'), o.retez, z.krok);
			}
			case 'preskoc':
				if (!naRade || z.krok !== o.krok || o.krok >= hra.kol) return;
				hra.kroky[o.retez][o.krok++].stav = 'skryty';
				break;
			case 'skryj':
				if (!naRade || !postaCele(z.krok, 0, o.krok - 1)) return;
				hra.kroky[o.retez][z.krok].stav = 'skryty';
				break;
			case 'pojem':
				if (!naRade || o.krok < hra.kol) return;
				o.pojem = true;
				break;
			case 'dalsi': // i uprostřed řetězu — učitel ho smí celý přeskočit
				if (!naRade) return;
				if (o.retez + 1 < hra.poradi.length) hra.odhal = { retez: o.retez + 1, krok: 0, pojem: false, hotovo: false };
				else o.hotovo = true;
				break;
			default:
				return;
		}
		await this.uloz();
		this.stavTabuli();
	}

	/** spustí hru; vrací text chyby, nebo null */
	async start(z) {
		const hra = this.hra;
		if (hra.faze !== 'cekarna') return 'Hra už běží.';
		const n = hra.hraci.length;
		if (n < POSTA.MIN_HRACU) return `Hra potřebuje aspoň ${POSTA.MIN_HRACU} hráče.`;
		if (!postaCele(z.kol, POSTA.MIN_KOL, Math.min(n, POSTA.MAX_KOL))) return 'Kol smí být nejvýš tolik, kolik je hráčů.';
		if (!postaCele(z.casKresleni, 20, 300) || !postaCele(z.casPsani, 10, 180)) return 'Neplatný čas na kolo.';
		// Tabule otevřená před rozšířením posílala místo celků rovnou pojmy a uměla
		// jediný celek. Její pojmy se nečtou, hraje se tentýž celek ze seznamu serveru.
		const celky = z.celky === undefined && z.pojmy ? ['fyzika/7-rocnik/jednoduche-stroje'] : z.celky;
		const pojmy = postaPojmy(celky);
		if (!pojmy) return 'Vyberte aspoň jedno téma z jednoho ročníku.';
		if (pojmy.length < n) return `Hráčů je ${n}, ale různých pojmů jen ${pojmy.length}. Přidejte další téma.`;

		hra.pojmy = postaZamichej(pojmy).slice(0, n);
		hra.kol = z.kol;
		hra.casKresleni = z.casKresleni;
		hra.casPsani = z.casPsani;
		// náhodné pořadí hráčů v kruhu; řetěz č. c má v kole r hráč poradi[c + r],
		// takže při kol ≤ hráčů nikdo nepotká stejný řetěz dvakrát
		hra.poradi = postaZamichej(hra.hraci.map((h) => h.id));
		hra.kroky = hra.poradi.map(() => []);
		await this.zacniKolo(0);
		return null;
	}

	// ---- průběh kol ----

	druh(kolo) {
		return kolo % 2 === 0 ? 'kresba' : 'text';
	}

	casKola() {
		return this.druh(this.hra.kolo) === 'kresba' ? this.hra.casKresleni : this.hra.casPsani;
	}

	retezHrace(id, kolo) {
		const n = this.hra.poradi.length;
		return (((this.hra.poradi.indexOf(id) - kolo) % n) + n) % n;
	}

	async zacniKolo(kolo) {
		const hra = this.hra;
		hra.faze = 'kolo';
		hra.kolo = kolo;
		hra.ceka = false;
		hra.konecKola = Date.now() + this.casKola() * 1000;
		await this.uloz();
		await this.stavHracum();
		this.stavTabuli();
	}

	/** uzavře kolo, když už není na koho čekat; jinak jen přeplánuje budík */
	async overKolo(krome) {
		const hra = this.hra;
		const ted = Date.now();
		hra.overeno = ted;
		const aktivni = hra.hraci.filter((h) => !h.odebran);
		const nehotovi = aktivni.filter((h) => h.odevzdal < hra.kolo);
		const nekdoJe = aktivni.some((h) => this.jePripojen(h.id, krome));
		let hotovo = nehotovi.length === 0;
		if (!hotovo && ted >= hra.konecKola + POSTA.REZERVA) {
			// výpadek wifi celé třídy: hra počká, místo aby proběhla naprázdno
			if (nekdoJe) hotovo = true;
			else hra.ceka = true;
		} else if (!hotovo && nekdoJe) {
			hotovo = nehotovi.every((h) => {
				if (this.jePripojen(h.id, krome)) return false;
				h.odpojenV ??= ted; // po restartu objektu zpráva o odpojení nepřijde
				return ted - h.odpojenV >= POSTA.ODPOJENI;
			});
		}
		if (!hotovo) return this.uloz();

		hra.kroky.forEach((kroky, retez) => {
			const id = hra.poradi[(retez + hra.kolo) % hra.poradi.length];
			kroky[hra.kolo] ??= { id, prazdne: true, stav: 'ceka' };
		});
		if (hra.kolo + 1 < hra.kol) return this.zacniKolo(hra.kolo + 1);
		hra.faze = 'odhalovani';
		hra.odhal = { retez: 0, krok: 0, pojem: false, hotovo: false };
		await this.uloz();
		await this.stavHracum();
		this.stavTabuli();
	}

	/** co má hráč kreslit nebo popsat; prázdné kroky se přeskočí na poslední vyplněný */
	async ukol(id) {
		const hra = this.hra;
		const retez = this.retezHrace(id, hra.kolo);
		for (let k = hra.kolo - 1; k >= 0; k -= 2) {
			if (hra.kroky[retez][k]?.prazdne) continue;
			const krok = await this.state.storage.get(`krok:${retez}:${k}`);
			if (krok) return krok.tahy ? { tahy: krok.tahy } : { text: krok.text };
		}
		return this.druh(hra.kolo) === 'kresba' ? { text: hra.pojmy[retez].pojem } : { tahy: null };
	}

	// ---- pohledy: kdo co smí vidět ----

	async pohledHrace(hrac) {
		const hra = this.hra;
		const z = { typ: 'stav', faze: hra.faze };
		if (hra.faze !== 'kolo') return z;
		Object.assign(z, { kolo: hra.kolo, kol: hra.kol, druh: this.druh(hra.kolo), odevzdano: hrac.odevzdal >= hra.kolo });
		if (!z.odevzdano) {
			z.zbyvaMs = Math.max(0, hra.konecKola - Date.now());
			z.ukol = await this.ukol(hrac.id);
		}
		return z;
	}

	pohledTabule(krome) {
		const hra = this.hra;
		const z = {
			typ: 'stav',
			faze: hra.faze,
			hraci: hra.hraci
				.filter((h) => !h.odebran)
				.map((h) => ({
					id: h.id,
					jmeno: h.videt ? h.prezdivka : null,
					pripojen: this.jePripojen(h.id, krome),
					hotovo: hra.faze === 'kolo' && h.odevzdal >= hra.kolo,
				})),
		};
		if (hra.faze === 'kolo') {
			Object.assign(z, {
				kolo: hra.kolo,
				kol: hra.kol,
				druh: this.druh(hra.kolo),
				cas: this.casKola(),
				zbyvaMs: Math.max(0, hra.konecKola - Date.now()),
			});
		}
		if (hra.faze === 'odhalovani') {
			const o = hra.odhal;
			const jmeno = (id) => {
				const h = hra.hraci.find((x) => x.id === id);
				return h?.videt ? h.prezdivka : null;
			};
			z.kol = hra.kol;
			z.odhal = {
				retez: o.retez,
				retezu: hra.poradi.length,
				krok: o.krok,
				hotovo: o.hotovo,
				kroky: hra.kroky[o.retez].slice(0, o.krok + 1).map((k, i) => ({
					druh: this.druh(i),
					id: k.id,
					jmeno: jmeno(k.id),
					stav: k.stav,
					prazdne: k.prazdne,
				})),
				pojem: o.pojem ? hra.pojmy[o.retez] : null,
			};
		}
		return z;
	}

	stavTabuli(krome) {
		if (!this.hra) return;
		for (const ws of this.spojeni('tabule')) this.posli(ws, this.pohledTabule(krome));
	}

	async stavHracum() {
		for (const h of this.hra.hraci) {
			const cile = h.odebran ? [] : this.spojeni('hrac', h.id);
			if (!cile.length) continue;
			const pohled = await this.pohledHrace(h);
			for (const ws of cile) this.posli(ws, pohled);
		}
	}

	async posliKrok(cile, retez, krok) {
		if (this.hra.kroky[retez][krok].prazdne) return;
		const obsah = await this.state.storage.get(`krok:${retez}:${krok}`);
		for (const ws of cile) this.posli(ws, { typ: 'krok', retez, krok, tahy: obsah?.tahy, text: obsah?.text });
	}

	/** obnovená tabule dostane zpět jen to, co už učitel ukázal a neskryl */
	async posliOdkryte(ws) {
		if (this.hra.faze !== 'odhalovani') return;
		const { retez, krok } = this.hra.odhal;
		for (let k = 0; k < krok; k++) {
			if (this.hra.kroky[retez][k].stav === 'ukazan') await this.posliKrok([ws], retez, k);
		}
	}

	// ---- spojení a úložiště ----

	spojeni(role, id) {
		return this.state.getWebSockets().filter((ws) => {
			const m = ws.deserializeAttachment();
			return ws.readyState === 1 && m?.role === role && (id === undefined || m.id === id);
		});
	}

	jePripojen(id, krome) {
		return this.spojeni('hrac', id).some((ws) => ws !== krome);
	}

	posli(ws, zprava) {
		try { ws.send(JSON.stringify(zprava)); } catch {}
	}

	odmitni(ws, duvod, kod) {
		this.posli(ws, { typ: 'zamitnuto', duvod, kod });
		try { ws.close(kod, duvod); } catch {}
	}

	/**
	 * Uloží stav a nastaví jediný budík na nejbližší událost. Lhůta odpojeného hráče se
	 * vynechá až poté, co ji overKolo opravdu posoudilo — jiná zpráva ji nesmí zahodit.
	 */
	async uloz() {
		const hra = this.hra;
		await this.state.storage.put('hra', hra);
		let budik = hra.konci;
		if (hra.faze === 'kolo' && !hra.ceka) {
			budik = Math.min(budik, hra.konecKola + POSTA.REZERVA);
			for (const h of hra.hraci) {
				const kdy = (h.odpojenV ?? 0) + POSTA.ODPOJENI;
				if (!h.odebran && h.odevzdal < hra.kolo && h.odpojenV && kdy > (hra.overeno ?? 0)) budik = Math.min(budik, kdy);
			}
		}
		await this.state.storage.setAlarm(budik);
	}

	async smaz(duvod) {
		this.hra = null;
		await this.state.storage.deleteAlarm();
		await this.state.storage.deleteAll();
		for (const ws of this.state.getWebSockets()) {
			this.posli(ws, { typ: 'konec', duvod });
			try { ws.close(4000, 'konec hry'); } catch {}
		}
	}
}

export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		const host = request.headers.get('host') ?? '';

		// Odemčení tabule z telefonu. OTISK_TABULE MUSÍ sedět s hodnotou OTISK
		// v klientských zámcích (Zamek.astro, [podtema]/test/index.astro) — jinak
		// by šlo tabuli odemknout jiným heslem, než jaké zná učitel.
		const OTISK_TABULE = '8c0a8e314ec61cb5d61faea8ffa0dbded53adc2aa21f138cfcf90979f40a81fb';
		const jsonNoStore = (data, init = {}) =>
			new Response(JSON.stringify(data), {
				...init,
				headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...(init.headers ?? {}) },
			});

		if (url.pathname === '/api/tabule/nova') {
			if (request.method !== 'POST') return new Response('Metoda není povolena', { status: 405 });
			const bajtyId = new Uint8Array(16);
			crypto.getRandomValues(bajtyId);
			const id = [...bajtyId].map((b) => b.toString(16).padStart(2, '0')).join('');
			const bajtyTajne = new Uint8Array(18);
			crypto.getRandomValues(bajtyTajne);
			const tajne = [...bajtyTajne].map((b) => b.toString(16).padStart(2, '0')).join('');
			await env.TABULE.get(env.TABULE.idFromName(id)).fetch(`https://tabule/zaloz?tajne=${tajne}`);
			return jsonNoStore({ id, tajne });
		}
		if (url.pathname === '/api/tabule/stav') {
			const p = url.searchParams.get('p') ?? '';
			const t = url.searchParams.get('t') ?? '';
			if (!/^[0-9a-f]{32}$/.test(p)) return jsonNoStore({ stav: 'neplatne' });
			const odpoved = await env.TABULE.get(env.TABULE.idFromName(p)).fetch(`https://tabule/stav?tajne=${encodeURIComponent(t)}`);
			let vysledek = { stav: 'neplatne' };
			try {
				vysledek = await odpoved.json();
			} catch {}
			return jsonNoStore(vysledek);
		}
		if (url.pathname === '/api/tabule/zrus') {
			if (request.method !== 'POST') return new Response('Metoda není povolena', { status: 405 });
			const telo = await request.text();
			if (telo.length > 1024) return jsonNoStore({ ok: true });
			let data;
			try {
				data = JSON.parse(telo);
			} catch {
				return jsonNoStore({ ok: true });
			}
			const p = String(data?.p ?? '');
			const t = String(data?.t ?? '');
			// stejná odpověď pro platné i neplatné p — ať to nepomáhá hádání
			if (/^[0-9a-f]{32}$/.test(p)) {
				try {
					await env.TABULE.get(env.TABULE.idFromName(p)).fetch(`https://tabule/zrus?tajne=${encodeURIComponent(t)}`);
				} catch {}
			}
			return jsonNoStore({ ok: true });
		}
		if (url.pathname === '/api/tabule/potvrd') {
			if (request.method !== 'POST') return new Response('Metoda není povolena', { status: 405 });
			const telo = await request.text();
			if (telo.length > 1024) return new Response('Tělo je příliš velké', { status: 400 });
			let data;
			try {
				data = JSON.parse(telo);
			} catch {
				return new Response('Neplatný JSON', { status: 400 });
			}
			const p = String(data?.p ?? '');
			if (!/^[0-9a-f]{32}$/.test(p)) return new Response('Neplatné p', { status: 400 });

			// zapamatovaný telefon posílá svůj klíč místo hesla — ověří se proti
			// otiskům v samostatné instanci TabuleOdemceni, ne proti OTISK_TABULE.
			// Klíč platí jen s heslem, se kterým vznikl — ztracený telefon: změňte
			// heslo (OTISK_TABULE) a všechny zapamatované telefony tím přestanou platit.
			const klic = data?.klic != null ? String(data.klic) : null;
			let spravne;
			if (klic !== null) {
				if (!/^[0-9a-f]{64}$/.test(klic)) {
					spravne = false;
				} else {
					const otiskKliceBajty = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(klic));
					const otiskKlice = [...new Uint8Array(otiskKliceBajty)].map((b) => b.toString(16).padStart(2, '0')).join('');
					const telefony = env.TABULE.get(env.TABULE.idFromName('zapamatovane-telefony'));
					const overeni = await telefony.fetch(`https://tabule/telefon-over?otisk=${otiskKlice}&heslo_otisk=${OTISK_TABULE}`);
					let vysledekOvereni = { znamy: false };
					try {
						vysledekOvereni = await overeni.json();
					} catch {}
					spravne = vysledekOvereni.znamy === true;
				}
			} else {
				const heslo = String(data?.heslo ?? '');
				const otiskBajty = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(heslo));
				const otisk = [...new Uint8Array(otiskBajty)].map((b) => b.toString(16).padStart(2, '0')).join('');
				spravne = otisk === OTISK_TABULE;
			}

			// pořád jde přes DO /over — ať platí i pro klíče limit 5 pokusů
			const odpoved = await env.TABULE.get(env.TABULE.idFromName(p)).fetch(`https://tabule/over?spravne=${spravne}`);
			let vysledek = {};
			try {
				vysledek = await odpoved.json();
			} catch {}

			// zapamatování jde jen z ověření HESLEM (ne klíčem — jinak by šel klíč
			// donekonečna prodlužovat sám sebou) a jen při skutečném úspěchu
			if (klic === null && spravne && odpoved.status === 200 && data?.zapamatovat === true) {
				const noveBajty = new Uint8Array(32);
				crypto.getRandomValues(noveBajty);
				const novyKlic = [...noveBajty].map((b) => b.toString(16).padStart(2, '0')).join('');
				const otiskNovehoBajty = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(novyKlic));
				const otiskNoveho = [...new Uint8Array(otiskNovehoBajty)].map((b) => b.toString(16).padStart(2, '0')).join('');
				await env.TABULE.get(env.TABULE.idFromName('zapamatovane-telefony')).fetch(`https://tabule/telefon-pridej?otisk=${otiskNoveho}&heslo_otisk=${OTISK_TABULE}`);
				vysledek = { ...vysledek, klic: novyKlic };
			}

			return jsonNoStore(vysledek, { status: odpoved.status });
		}

		// herní místnosti Fyzikální ligy
		if (url.pathname === '/api/liga/nova') {
			const abeceda = 'ABCDEFHJKMNPRSTUVXYZ';
			// Kód místnosti zná celá třída (píše se na tabuli), klíč zná jen učitel.
			// Klíč se losuje kryptograficky, ne přes Math.random.
			const bajty = new Uint8Array(18);
			crypto.getRandomValues(bajty);
			const klic = [...bajty].map((b) => b.toString(16).padStart(2, '0')).join('');

			// Kód se losuje tak dlouho, dokud nepadne na volnou místnost — do obsazené
			// (běžící hry) se klíč nikdy nepřepíše, jinak by šlo cizí hru převzít.
			for (let pokus = 0; pokus < 6; pokus++) {
				let kod = '';
				for (let i = 0; i < 4; i++) kod += abeceda[Math.floor(Math.random() * abeceda.length)];
				const id = env.LIGA.idFromName(kod);
				const zalozeni = await env.LIGA.get(id).fetch(
					`https://liga/zaloz?klic=${klic}`,
				);
				if (zalozeni.ok) {
					return new Response(JSON.stringify({ mistnost: kod, klic }), {
						headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
					});
				}
			}
			return new Response(JSON.stringify({ chyba: 'Nepodařilo se založit místnost, zkus to znovu.' }), {
				status: 503,
				headers: { 'content-type': 'application/json' },
			});
		}
		if (url.pathname === '/api/liga/ws') {
			const kod = (url.searchParams.get('mistnost') ?? '').toUpperCase();
			if (!/^[A-Z]{4}$/.test(kod)) return new Response('Neplatný kód místnosti', { status: 400 });
			const id = env.LIGA.idFromName(kod);
			return env.LIGA.get(id).fetch(request);
		}

		// místnosti Fyzikální tiché pošty
		if (url.pathname === '/api/posta/nova') {
			if (request.method !== 'POST') return new Response('Metoda není povolena', { status: 405 });
			const abeceda = 'ABCDEFHJKMNPRSTUVXYZ';
			const klic = postaNahodne(18); // zná ho jen tabule, kód zná celá třída
			for (let pokus = 0; pokus < 6; pokus++) {
				const kod = [...crypto.getRandomValues(new Uint32Array(4))].map((n) => abeceda[n % abeceda.length]).join('');
				const zalozeni = await env.POSTA.get(env.POSTA.idFromName(kod)).fetch(`https://posta/zaloz?klic=${klic}`);
				if (zalozeni.ok) return jsonNoStore({ mistnost: kod, klic });
			}
			return jsonNoStore({ chyba: 'Nepodařilo se založit místnost, zkus to znovu.' }, { status: 503 });
		}
		if (url.pathname === '/api/posta/ws') {
			const kod = (url.searchParams.get('mistnost') ?? '').toUpperCase();
			if (!/^[A-Z]{4}$/.test(kod)) return new Response('Neplatný kód místnosti', { status: 400 });
			return env.POSTA.get(env.POSTA.idFromName(kod)).fetch(request);
		}

		// živé pořadí českých jezdkyň na Tour de France Femmes (čte veřejné tabulky letourfemmes.fr, mezipaměť 60 s)
		if (url.pathname === '/api/tour') {
			const cache = caches.default;
			const klicCache = new Request('https://cache.wonderly.cz/api/tour-femmes');
			const ulozene = await cache.match(klicCache);
			if (ulozene) return ulozene;

			// hledá se bez koncové diakritiky — v tabulkách stojí „N. NOSKOVÁ"
			const JEZDCI = ['NOSKOV'];
			const UA = { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' };
			const odpoved = { jezdci: {}, etapa: null, zive: null, aktualizovano: new Date().toISOString() };

			const vyparsuj = (html, prijmeni) => {
				const poz = html.toUpperCase().indexOf(prijmeni);
				if (poz < 0) return null;
				const radek = html.slice(html.lastIndexOf('<tr', poz), html.indexOf('</tr>', poz));
				const bunky = [...radek.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) =>
					m[1].replace(/<[^>]+>/g, ' ').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
				);
				// pořadí sloupců se mezi závody liší → čas najdeme podle tvaru (00h 00' 00''),
				// tým stojí těsně před ním a ztráta hned za ním
				const iCas = bunky.findIndex((b) => /\d+\s*h\s*\d+\s*'/.test(b));
				if (iCas < 1) return { pozice: bunky[0], tym: null, cas: null, ztrata: null };
				const gap = bunky[iCas + 1];
				return {
					pozice: bunky[0],
					tym: bunky[iCas - 1],
					cas: bunky[iCas],
					// pomlčka ve sloupci Gap = dojela v čase vítězky (hromadný dojezd), ne že vede
					ztrata: gap === '-' || gap === '' ? (bunky[0] === '1' ? 'vede' : 'čas vítězky') : gap,
				};
			};

			try {
				const stranka = (await (await fetch('https://www.letourfemmes.fr/en/rankings', { headers: UA })).text())
					.replace(/\\\//g, '/').replace(/&quot;/g, '"');
				// posbírat ajax adresy tabulek (ite = etapa, itg = celkově)
				const adresy = {};
				for (const m of stranka.matchAll(/\/en\/ajax\/ranking\/(\d+)\/(i[a-z]g|i[a-z]e)\/[a-f0-9]+\/(?:subtab|none|tab)/g)) {
					adresy[m[2]] ??= m[0];
					odpoved.etapa = +m[1];
				}
				if (url.searchParams.has('debug')) {
					return new Response(JSON.stringify({ adresy, etapa: odpoved.etapa, delka: stranka.length }), {
						headers: { 'content-type': 'application/json' } });
				}
				// během jedoucí etapy jsou tabulky aktuální etapy prázdné —
				// pak sáhneme po poslední funkční adrese (pamatujeme si ji v cache)
				const ZALOZNI = {
					itg: '/en/ajax/ranking/2/itg/fca07fb6b35baa3d6dfe2d4500ea91ed/none',
					ite: '/en/ajax/ranking/2/ite/6f21d73eddddbb74e35c0113a43935ca/none',
				};
				const nactiTabulku = async (typ) => {
					const kandidati = [adresy[typ]];
					const ulozenaUrl = await cache.match(new Request('https://cache.wonderly.cz/tour-url-' + typ));
					if (ulozenaUrl) kandidati.push(await ulozenaUrl.text());
					kandidati.push(ZALOZNI[typ]);
					for (const cesta of kandidati) {
						if (!cesta) continue;
						try {
							const htmlTab = await (await fetch('https://www.letourfemmes.fr' + cesta, { headers: UA })).text();
							if (JEZDCI.some((j) => htmlTab.toUpperCase().includes(j))) {
								await cache.put(new Request('https://cache.wonderly.cz/tour-url-' + typ),
									new Response(cesta, { headers: { 'cache-control': 'public, max-age=604800' } }));
								const m = cesta.match(/\/ranking\/(\d+)\//);
								return { html: htmlTab, poEtape: m ? +m[1] : null };
							}
						} catch {}
					}
					return null;
				};
				const etapaTab = await nactiTabulku('ite');
				if (etapaTab) {
					odpoved.vysledkyPoEtape = etapaTab.poEtape;
					for (const j of JEZDCI) odpoved.jezdci[j] = { etapa: vyparsuj(etapaTab.html, j) };
				}
				const gcTab = await nactiTabulku('itg');
				if (gcTab) {
					for (const j of JEZDCI) (odpoved.jezdci[j] ??= {}).celkove = vyparsuj(gcTab.html, j);
					const m = gcTab.html.match(/profile--name[^>]*>[\s\S]{0,200}?([A-ZÀ-Ž]\.\s*[A-ZÀ-Ž][^<\n]{1,30})/);
					odpoved.lidr = m ? m[1].trim() : null;
				}
			} catch (e) {
				odpoved.chyba = 'letourfemmes.fr nedostupný: ' + e.message;
			}
			// ŽIVÁ TELEMETRIE během jedoucí etapy (racecenter.letourfemmes.fr, veřejné API bez tokenu)
			const BIBY = { 147: 'NOSKOV' };
			try {
				const rc = 'https://racecenter.letourfemmes.fr/api';
				const etapaCislo = odpoved.etapa ?? 1;
				// mimo etapu vracejí endpointy prázdné tělo (HTTP 204) → .json() by spadl
				const nactiJson = async (adresa) => {
					const t = (await (await fetch(adresa, { headers: UA })).text()).trim();
					try { return t ? JSON.parse(t) : null; } catch { return null; }
				};
				const tel = await nactiJson(`${rc}/telemetryCompetitor-2026`);
				const riders = tel?.[0]?.Riders ?? [];
				let kdokoliZive = false;
				for (const r of riders) {
					const jm = BIBY[r.Bib];
					if (!jm) continue;
					kdokoliZive = true;
					(odpoved.jezdci[jm] ??= {}).zive = {
						poziceNaTrati: r.Pos,
						odstupVterin: r.secToFirstRider,
						rychlost: r.kph != null ? Math.round(r.kph) : null,
						stav: r.Status,
					};
				}
				odpoved.zavodSeJede = kdokoliZive;
				// tabulky výsledků ukazují poslední DOKONČENOU etapu, živě se přitom jede ta další
				const etapyKZkouseni = [etapaCislo + 1, etapaCislo];
				// český komentář ženská Tour nemusí mít → zkusíme postupně cs, en, fr
				let zive = [];
				hledani: for (const cislo of etapyKZkouseni) {
					for (const jaz of ['cs', 'en', 'fr']) {
						const koment = await nactiJson(`${rc}/publication_${jaz}-2026-${cislo}`);
						// pozor: pole může přijít neprázdné, ale bez záznamů typu „liv" — hledáme dál
						zive = (Array.isArray(koment) ? koment : []).filter((k) => k.type === 'liv');
						if (zive.length) break hledani;
					}
				}
				odpoved.komentar = zive.slice(0, 3).map((k) => ({
					// komentář chodí jako HTML → na stránku patří čistý text
					text: (Array.isArray(k.text) ? k.text.join(' ') : k.text ?? '')
						.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
					cas: k.publicationAt || k.createdAt,
				}));
				let pack = null;
				for (const cislo of etapyKZkouseni) {
					pack = await nactiJson(`${rc}/pack-2026-${cislo}`);
					if (pack?.[0]?.groups?.length) break;
				}
				const skupiny = pack?.[0]?.groups ?? [];
				// ženský racecenter NEVYSÍLÁ telemetrii jednotlivých závodnic (pole je vždy prázdné),
				// posílá jen skupiny → že se jede, poznáme podle stáří posledního záznamu skupin
				const stariMin = pack?.[0]?.date ? (Date.now() - Date.parse(pack[0].date)) / 60000 : null;
				const packCerstvy = stariMin != null && stariMin >= 0 && stariMin < 15;
				odpoved.zavodSeJede = kdokoliZive || packCerstvy;
				odpoved.stariDatMin = stariMin != null ? Math.round(stariMin) : null;
				const c1 = skupiny[0];
				if (packCerstvy && c1?.computedRemainingDistance != null) odpoved.doCileKm = Math.round(c1.computedRemainingDistance / 1000);
				const cisloBibu = (b) => (typeof b === 'object' ? b.bib : b);
				// francouzské názvy skupin patří na český web česky
				const NAZVY = {
					'Tête de la course': 'Čelo závodu',
					Peloton: 'Peloton',
					'Gr. Maillot Jaune': 'Skupina žlutého dresu',
					'Gr. Maillot Vert': 'Skupina zeleného dresu',
					'Gr. Maillot Blanc': 'Skupina bílého dresu',
					'Gr. Maillot à Pois': 'Skupina puntíkatého dresu',
					Distancés: 'Vzadu za pelotonem',
					'Gruppetto': 'Gruppetto (poslední skupina)',
				};
				odpoved.skupiny = [...skupiny]
					.sort((a, b) => (a.computedRelative ?? 0) - (b.computedRelative ?? 0))
					.map((sk) => {
						const biby = (sk.bibs ?? []).map(cisloBibu);
						const nazev = (sk.name ?? '').trim();
						return {
							nazev: NAZVY[nazev] ?? (nazev || 'Skupina'),
							odstupVterin: sk.computedRelative ?? 0,
							pocet: sk.size >= 999 ? null : sk.size, // 999 = velké pole (peloton)
							rychlost: sk.computedSpeed ?? sk.speed ?? null,
							nasi: biby.filter((b) => BIBY[b]).map((b) => BIBY[b]),
						};
					});
				// ke každé jezdkyni doplnit, v jaké je skupině
				for (const sk of odpoved.skupiny) {
					for (const jm of sk.nasi) {
						const j = (odpoved.jezdci[jm] ??= {});
						j.skupina = { nazev: sk.nazev, odstupVterin: sk.odstupVterin };
						// bez telemetrie jednotlivců je skupina jediný zdroj živé pozice —
						// pozici na trati neznáme, odstup a rychlost bereme za celou skupinu
						if (packCerstvy && !j.zive) {
							j.zive = { poziceNaTrati: null, odstupVterin: sk.odstupVterin, rychlost: sk.rychlost, stav: 've skupině' };
						}
					}
				}
			} catch (e) {
				odpoved.zive = { chyba: e.message };
			}

			// při jedoucím závodu obnovovat rychleji (30 s), jinak 60 s
			const ttl = odpoved.zavodSeJede ? 30 : 60;
			const json = new Response(JSON.stringify(odpoved), {
				headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${ttl}` },
			});
			await cache.put(klicCache, json.clone());
			return json;
		}

		// /media/... = soubory z úložiště R2 (fotogalerie apod.)
		if (url.pathname.startsWith('/media/')) {
			// výpis souborů se zadanou předponou (pro galerie): /media/seznam?slozka=cesty/2026/landshut
			if (url.pathname === '/media/seznam') {
				const slozka = url.searchParams.get('slozka') ?? '';
				if (!slozka.startsWith('cesty/')) {
					return new Response('Neplatná složka', { status: 400 });
				}
				const vypis = await env.MEDIA.list({ prefix: slozka.replace(/\/?$/, '/'), limit: 500 });
				const soubory = vypis.objects.map((o) => o.key);
				return new Response(JSON.stringify(soubory), {
					headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=300' },
				});
			}
			const klic = decodeURIComponent(url.pathname.slice('/media/'.length));
			const jeHead = request.method === 'HEAD';
			const rangeHlavicka = request.headers.get('range');
			// Range (Safari/iOS bez něj mp4 nepřehraje): napřed zjistíme velikost.
			let rozsah = null;
			let objekt;
			if (rangeHlavicka) {
				const meta = await env.MEDIA.head(klic);
				if (!meta) {
					return new Response('Soubor nenalezen', { status: 404 });
				}
				const velikost = meta.size;
				const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHlavicka.trim());
				if (m && (m[1] !== '' || m[2] !== '')) {
					let zacatek;
					let konec;
					if (m[1] === '') {
						// bytes=-N = posledních N bajtů
						const n = parseInt(m[2], 10);
						zacatek = Math.max(0, velikost - n);
						konec = velikost - 1;
					} else {
						zacatek = parseInt(m[1], 10);
						konec = m[2] === '' ? velikost - 1 : Math.min(parseInt(m[2], 10), velikost - 1);
					}
					if (zacatek >= velikost || zacatek > konec) {
						return new Response(null, {
							status: 416,
							headers: { 'content-range': `bytes */${velikost}`, 'accept-ranges': 'bytes' },
						});
					}
					rozsah = { zacatek, konec, velikost };
				}
				// nečitelný Range se podle RFC ignoruje a vrací se celý soubor
				objekt = jeHead
					? meta
					: rozsah
						? await env.MEDIA.get(klic, { range: { offset: rozsah.zacatek, length: rozsah.konec - rozsah.zacatek + 1 } })
						: await env.MEDIA.get(klic);
			} else {
				objekt = jeHead ? await env.MEDIA.head(klic) : await env.MEDIA.get(klic);
			}
			if (!objekt) {
				return new Response('Soubor nenalezen', { status: 404 });
			}
			const hlavicky = new Headers();
			hlavicky.set('accept-ranges', 'bytes');
			objekt.writeHttpMetadata(hlavicky);
			hlavicky.set('etag', objekt.httpEtag);
			// Dřív tu byl rok s příznakem `immutable`, tedy slib „obsah se nikdy
			// nezmění". Jenže videa se opravují (7. 8. 2026 hned třikrát za den),
			// a kdo si stihl stáhnout starou verzi, měl by ji rok — bez šance to
			// poznat. Hodina stačí: v hodině si dítě video pustí znovu z mezipaměti
			// a oprava se rozejde do světa nejpozději za hodinu.
			hlavicky.set('cache-control', 'public, max-age=3600');
			// Po vypršení se prohlížeč zeptá s If-None-Match. Když se soubor
			// nezměnil, pošleme holé 304 a nestahuje se znovu ani bajt — proto
			// kratší doba nestojí skoro nic navíc.
			const zna = request.headers.get('if-none-match');
			if (zna && zna.replace(/^W\//, '') === objekt.httpEtag.replace(/^W\//, '')) {
				return new Response(null, { status: 304, headers: hlavicky });
			}
			if (rozsah) {
				hlavicky.set('content-range', `bytes ${rozsah.zacatek}-${rozsah.konec}/${rozsah.velikost}`);
				hlavicky.set('content-length', String(rozsah.konec - rozsah.zacatek + 1));
				return new Response(jeHead ? null : objekt.body, { status: 206, headers: hlavicky });
			}
			hlavicky.set('content-length', String(objekt.size));
			return new Response(jeHead ? null : objekt.body, { headers: hlavicky });
		}

		let prefix = null;
		if (host.startsWith('fox.')) {
			prefix = '/fox';
		} else if (host.startsWith('lab.')) {
			prefix = '/skola2';
		} else if (host.startsWith('cesty.')) {
			prefix = '/cesty';
		}

		if (prefix) {
			const prefixedUrl = new URL(url);
			prefixedUrl.pathname = prefix + url.pathname;
			const prefixedResponse = await env.ASSETS.fetch(new Request(prefixedUrl, request));
			if (prefixedResponse.status !== 404) {
				return prefixedResponse;
			}
		}

		return env.ASSETS.fetch(new Request(url, request));
	},
};
