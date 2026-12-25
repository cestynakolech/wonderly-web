// Nastavení „indukce“: magnet, cívka a voltmetr. Ručička = Faradayův zákon ze skutečného pohybu v každém snímku.
import { MAGNET, CIVKA, VYCHOZI, POMALU, RYCHLE, CESTY, napeti } from './fyzika.js';
import { Box3, Vector3 } from 'three';
import * as K from './stavebnice.js';

const TAU = Math.PI * 2, ROZSAH = 10, UHEL = 52 * Math.PI / 180, VEN = 2.1; // plná výchylka 10 dílků; VEN = magnet je mimo cívku a jde otočit
const RAM = [[-3.75, -1.6, -0.8], [3.75, 3.15, 0.8]], DOMA = new Box3(new Vector3(VYCHOZI - MAGNET.pul, -0.35, -0.35), new Vector3(VYCHOZI + MAGNET.pul, 0.35, 0.35)); // záběr s celou dráhou; magnet v klidu
const V = { x: 0, y: 2.25, z: -0.75 }; // voltmetr
const mez = (x, a, b) => Math.min(b, Math.max(a, x));
const dilky = (n) => `${n} ${n === 1 ? 'dílek' : n > 1 && n < 5 ? 'dílky' : 'dílků'}`;

export function indukce(model) {
	const st = { rychlost: 'pomalu', zavity: 6, otoceny: false }; // volby v panelu
	const p = { m: VYCHOZI, c: 0, uhel: 0, cesta: 'dovnitr', ruka: null, posun: null, zmena: false, priprava: false, U: 0, nej: 0, ctx: null };
	let magnet, civka, rucka, draty, cary, vin = {}, vystup = {}, srovnej = () => {};

	let barvy;
	function postav(n) {
		const puvMat = n.material; barvy = K.staleBarvy(puvMat); n = { ...n, material: (id, ...a) => (id === 'magnet' || id === 'voltmetr' ? barvy.m(id, ...a) : puvMat(id, ...a)) };
		magnet = n.skupina('magnet'); K.tycovyMagnet(n, 'magnet', magnet);
		civka = n.skupina('civka'); const med = n.material('civka', K.BARVY.med, { kov: 0.45, drsnost: 0.38 });
		// levotočivé vinutí: při zasouvání pólu N zleva je na pravém konci cívky plus (viz testy/fyzika.mjs)
		for (const N of [6, 12]) { const t = K.vinuti(N, -1, 0, 0.055); vin[N] = [n.pridej('civka', t.zadni, med, { v: civka }), n.pridej('civka', t.predni, med, { v: civka, predni: true })]; }
		const valec = n.skupina('valec'); civka.userData.valec = valec;
		n.rotacni('valec', K.profilValce, n.material('valec', K.BARVY.plast, { kov: 0, drsnost: 0.6 }), { v: valec, rez: true });

		// voltmetr s nulou uprostřed
		const vm = n.skupina('voltmetr'); vm.position.set(V.x, V.y, V.z);
		const skrin = n.material('voltmetr', '#495057', { kov: 0.2, drsnost: 0.5 }), bila = n.material('voltmetr', '#ffffff', { kov: 0, drsnost: 0.8 }), tmava = n.material('voltmetr', '#2b2a26', { kov: 0, drsnost: 0.7 }), cervena = n.material('voltmetr', '#e8590c', { kov: 0, drsnost: 0.5 }), kov = n.material('voltmetr', '#ced4da', { kov: 0.8, drsnost: 0.3 });
		n.pridej('voltmetr', K.kvadr(2.5, 1.7, 0.4), skrin, { v: vm }); n.pridej('voltmetr', K.kvadr(2.3, 1.5, 0.02, { p: [0, 0, 0.205] }), bila, { v: vm });
		const znacky = [];
		for (let i = -ROZSAH; i <= ROZSAH; i++) { const u = (i / ROZSAH) * UHEL, r = i % 5 ? 0.98 : 0.95; znacky.push(K.kvadr(i % 5 ? 0.022 : 0.04, i % 5 ? 0.09 : 0.15, 0.01, { p: [r * Math.sin(u), -0.5 + r * Math.cos(u), 0.222], r: [0, 0, -u] })); }
		const z = (c, h, x, y) => K.posad(K.pismeno(c, h), { p: [x, y, 0.224] });
		n.pridej('voltmetr', K.slouc([...znacky, z('0', 0.17, 0, 0.62), z('-', 0.24, -0.95, -0.1), z('+', 0.24, 0.95, -0.1), z('V', 0.26, 0.62, -0.5)]), tmava, { v: vm });
		n.pridej('voltmetr', K.slouc([-0.7, 0.7].map((x) => K.valec(0.08, 0.08, 0.16, { p: [x, -0.92, 0] }))), kov, { v: vm });
		rucka = n.skupina('voltmetr', { v: vm }); rucka.position.set(0, -0.5, 0.25);
		n.pridej('voltmetr', K.slouc([K.kvadr(0.045, 0.92, 0.015, { p: [0, 0.46, 0] }), K.valec(0.07, 0.07, 0.03, { r: [Math.PI / 2, 0, 0] })]), cervena, { v: rucka });

		draty = K.dratEfekt(n);
		const L = MAGNET.pul - 0.02;
		cary = K.polozkaCar(n, K.plochaCar(K.carySamotnehoMagnetu([0.7, 1.05, 1.5]), { rovin: 6, sila: 0.014, uvnitr: ([x, r]) => Math.abs(x) < L && r < 0.45 }));
		return obnov;
	}

	let dratyC = null;
	function kresli(s) {
		barvy.obnov();
		magnet.position.x = p.m; magnet.rotation.y = p.uhel; civka.position.x = civka.userData.valec.position.x = p.c;
		for (const N of [6, 12]) for (const m of vin[N]) K.ukaz(m, N === st.zavity);
		rucka.rotation.z = -mez(p.U / ROZSAH, -1.06, 1.06) * UHEL;
		cary.position.x = p.m; cary.rotation.y = p.uhel; cary.visible = s.proud && s.rozlozeni < 0.02;
		draty.visible = s.rozlozeni < 0.02;
		if (dratyC !== p.c) { dratyC = p.c; draty.userData.nastav([-1, 1].map((k) => K.zaobli([[p.c + k * CIVKA.pul, CIVKA.polomer, 0], [p.c + k * CIVKA.pul, 1.02, -0.02], [k * 0.7, 1.08, V.z], [k * 0.7, V.y - 0.98, V.z]], 0.1))); }
		const n = Math.round(p.U), t = `Voltmetr: ${n ? (n > 0 ? '+' : '−') : ''}${dilky(Math.abs(n))}`, q = Math.round(p.nej) ? `Největší výchylka: ${dilky(Math.round(p.nej))}` : '';
		if (vystup.ted && vystup.ted.textContent !== t) vystup.ted.textContent = t;
		if (vystup.nej && vystup.nej.textContent !== q) vystup.nej.textContent = q;
	}

	function obnov(s) {
		if (!p.ctx) { p.m = VYCHOZI + ((s.faze * 8) / 7) * -2 * VYCHOZI; kresli(s); p.m = VYCHOZI; return false; } // měření rozměrů: celá dráha magnetu
		const k = model.kroky[s.krok], dt = s.dt ?? 0, cilUhlu = st.otoceny ? Math.PI : 0;
		if (s.omezeny && !p.ruka && !s.bezi) { // omezený pohyb: jeden okamžik děje, napětí spočtené pro tu chvíli
			p.uhel = cilUhlu; p.posun = null; p.zmena = false; p.priprava = false;
			const f = k ? k.klid : s.faze, r = k ? (k.faze[1] - k.faze[0]) / k.trvani : 0, e = 0.001, a = CESTY[p.cesta](f - e), b = CESTY[p.cesta](f + e), c = Math.cos(p.uhel);
			[p.m, p.c] = CESTY[p.cesta](s.rozlozeniCil ? 0 : f); p.U = r ? napeti({ zavity: st.zavity, x0: a[0] - a[1], x1: b[0] - b[1], c0: c, c1: c, dt: (2 * e) / r }) : 0; p.nej = Math.abs(p.U);
			kresli(s); return false;
		}
		const x0 = p.m - p.c, c0 = Math.cos(p.uhel);
		const otacime = Math.abs(p.uhel - cilUhlu) > 1e-6;
		// otočit magnet jde jen venku z cívky
		if (otacime && p.ruka && Math.abs(p.ruka.m - p.c) < VEN + 0.05) { const k = p.m >= p.c ? 1 : -1, d = VEN + 0.1; p.ruka.m = p.c + (Math.abs(p.c + k * d) > 0.4 - VYCHOZI ? -k : k) * d; } // na bližší stranu, kde je místo
		// děj čeká na svém začátku; přetočení se započítá do plynulého přejezdu, aby magnet neskočil
		const zacatek = s.rozlozeniCil > 0 || (otacime && !p.ruka) ? 0 : p.priprava ? (s.bezi ? 0 : k?.faze[0] ?? 0) : null;
		if (zacatek !== null) { if (s.cykly !== zacatek) p.zmena = true; s.cykly = zacatek; }
		const f = ((s.cykly % 1) + 1) % 1;
		if (p.ruka) { // ruka: magnet jde za prstem, u prudkého trhnutí s omezenou rychlostí
			const jdi = (a, b) => { const d = (b - a) * (1 - Math.exp(-dt / 0.05)); return Math.abs(b - a) < 0.002 ? b : a + mez(d, -nejvic * dt, nejvic * dt); }, nejvic = otacime ? 3.2 : 9;
			p.m = jdi(p.m, p.ruka.m); p.c = jdi(p.c, p.ruka.c);
		} else if (otacime && Math.abs(x0) >= VEN) p.zmena = true; // venku magnet stojí, dokud se neotočí
		else {
			const [m, c] = CESTY[p.cesta](f);
			if (p.zmena) { p.posun = [p.m - m, p.c - c]; p.zmena = false; }
			if (p.posun) { p.posun = p.posun.map((o) => { const d = Math.min(Math.abs(o) / 0.12, 3.2) * dt; return Math.abs(o) < 0.004 ? 0 : o - Math.sign(o) * Math.min(d, Math.abs(o)); }); }
			p.m = m + (p.posun?.[0] ?? 0); p.c = c + (p.posun?.[1] ?? 0);
			if (p.posun && !p.posun[0] && !p.posun[1]) p.posun = null;
		}
		if (otacime && Math.abs(p.m - p.c) >= VEN) { const d = cilUhlu - p.uhel, o = (dt * Math.PI) / 0.6; p.uhel = Math.abs(d) <= o ? cilUhlu : p.uhel + Math.sign(d) * o; }
		p.U = napeti({ zavity: st.zavity, x0, x1: p.m - p.c, c0, c1: Math.cos(p.uhel), dt });
		if (Math.abs(p.U) < 1e-9) p.U = 0;
		if (p.priprava && !p.posun && !otacime) { p.priprava = false; p.nej = 0; } else p.nej = Math.max(p.nej, Math.abs(p.U));
		kresli(s);
		return p.U !== 0 || !!p.posun || p.priprava || Math.abs(p.uhel - cilUhlu) > 1e-6 || (!!p.ruka && (p.m !== p.ruka.m || p.c !== p.ruka.c));
	}

	function zmenVolbu(co, h) { if (co === 'otoceny' && h !== st.otoceny) p.priprava = true; st[co] = h; if (co === 'rychlost') model.rychlost = h === 'rychle' ? RYCHLE : POMALU; p.nej = 0; p.ctx?.scena.budik(); }
	function pripoj(ctx) {
		const { koren, scena } = ctx, s = scena.stav; p.ctx = ctx;
		vystup = { ted: koren.querySelector('[data-cteni=ted]'), nej: koren.querySelector('[data-cteni=nej]') };
		srovnej = pripojeniVoleb(koren); K.ramec(scena, RAM);
		const puv = { krok: scena.krok, chod: scena.chod, rozloz: scena.rozloz };
		scena.krok = (i) => { const k = model.kroky[i]; for (const [a, b] of Object.entries(k.nastav ?? {})) zmenVolbu(a, b); srovnej(); K.ramec(scena, RAM); p.ruka = null; p.cesta = k.cesta; p.zmena = p.priprava = true; s.cykly = k.faze[0]; puv.krok(i); };
		scena.chod = (b) => { if (b) { if (s.krok < 0) p.cesta = 'dovnitr'; p.priprava = false; p.ruka = null; p.zmena = true; p.nej = 0; if (s.krok >= 0) s.cykly = 0; } puv.chod(b); };
		scena.rozloz = (t) => { if (t > 0) { puv.chod(false); s.vykon = 0; p.ruka = null; p.cesta = 'dovnitr'; p.zmena = true; p.priprava = false; s.cykly = 0; } K.ramec(scena, t > 0 ? { magnet: DOMA } : RAM); puv.rozloz(t); };
		const tah = (co, a, b) => { let od = 0; return {
			zacni: (q) => { puv.chod(false); s.vykon = 0; if (s.krok >= 0) scena.vyber(null); p.posun = null; p.priprava = false; p.nej = 0; p.ruka = { m: p.m, c: p.c }; od = p[co] - q.x; ctx.karta(); },
			tahni: (q) => { p.ruka[co] = mez(q.x + od, a, b); },
		}; };
		const magnetTah = tah('m', -3, 3), civkaTah = tah('c', -2.2, 1.6);
		return { magnet: magnetTah, civka: civkaTah, valec: civkaTah };
	}
	let pripojeniVoleb = () => () => {};
	model.rychlost = POMALU;
	return { postav, pripoj, st, p, voleb: (f) => { pripojeniVoleb = (koren) => f(koren, st, zmenVolbu); } };
}
