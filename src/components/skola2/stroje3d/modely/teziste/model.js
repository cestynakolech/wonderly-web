// Těžiště v prostoru: stavba 3D dílů a kreslení. Těžiště, náklony i všechny pohyby počítá fyzika.js.
import { Mesh, Group, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, LatheGeometry, MeshBasicMaterial, MeshStandardMaterial, Vector2, Vector3, DoubleSide } from 'three';
import * as F from './fyzika.js';
import { popis } from './popis.js';

const TAU = Math.PI * 2, OSA = new Vector3(0, 1, 0), CERVENA = '#e03131', CARY = ['teznice', 'svislice', 'podstava', 'teziste']; // čáry a těžiště se při výběru zvětší, barvu nemění
let P = F.pokus(), varianta = 'zaves', krokTed = -1, ovl = null;
const deje = { get pokus() { return P; } }; // pro zkoušky

function postav(n) {
	const materialy = [], mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; }, barva = (id) => popis.dily.find((d) => d.id === id).barva;
	const skupiny = { zaves: [], naklon: [], rovnovaha: [] }, k = (v, o) => { skupiny[v].push(o); return o; }, efekt = (v, o) => k(v, n.efekt(o)), sk = (v, id, vr) => k(v, n.skupina(id, vr && { v: vr }));
	// ── sklo: průhledné; to, co je uvnitř (těžiště, čáry), jde vybrat i skrz ně ──
	const skla = [], sklo = (id, b, sila) => { const m = mat(id, b, { kov: 0, drsnost: 0.35, oboustranny: true }); skla.push([id, m, sila]); return m; };
	const vepredu = (m, oc = 50) => { m.raycast = function (r, vysl) { const od = vysl.length; Mesh.prototype.raycast.call(this, r, vysl); for (let i = od; i < vysl.length; i++) vysl[i].distance -= oc; vysl.sort((a, b) => a.distance - b.distance); }; return m; };
	const valec = (r, h, d = 24) => new CylinderGeometry(r, r, h, d), poloz = (o, { q, p }) => { o.quaternion.set(...q); o.position.set(...p); };
	const A = new Vector3(), B = new Vector3();
	/** Čára mezi dvěma body jako válec; sila = násobek tloušťky. */
	const cara = (o, a, b, sila = 1) => { A.set(...a); B.set(...b).sub(A); const l = Math.max(1e-4, B.length()); o.position.copy(A); o.quaternion.setFromUnitVectors(OSA, B.normalize()); o.scale.set(sila, l, sila); };
	const tyc = (r) => valec(r, 1, 14).translate(0, 0.5, 0);
	const drevo = new MeshStandardMaterial({ color: '#9c7347', roughness: 0.9 }), seda = new MeshStandardMaterial({ color: '#868e96', metalness: 0.4, roughness: 0.5 });
	const stul = (v, w, h, x = 0, z = 0) => { const m = new Mesh(new BoxGeometry(w, 0.14, h), drevo); m.position.set(x, -0.07, z); m.name = 'stul'; efekt(v, m); };

	// ── 1. hrneček, stojan, body závěsu, těžnice ──
	stul('zaves', 4.6, 3.4, -0.1, -0.3);
	{ const s = efekt('zaves', new Group()), c = (a, b, r) => { const m = new Mesh(tyc(r), seda); cara(m, a, b); s.add(m); }, H = F.HAK[1]; c([-1.9, 0, -1.7], [-1.9, H + 0.5, -1.7], 0.07); c([-1.9, H + 0.5, -1.7], [0, H + 0.5, 0], 0.06); const kl = new Mesh(new SphereGeometry(0.08, 16, 12), seda); kl.position.set(-1.9, H + 0.5, -1.7); s.add(kl); }
	const { R, r, H, dno, ucho } = F.HRN, hrn = sk('zaves', 'hrnecek'), mSklo = sklo('hrnecek', '#74c0fc', 0.2), mHrana = mat('hrnecek', '#1c7ed6', { kov: 0, drsnost: 0.4 });
	n.pridej('hrnecek', new LatheGeometry([[0, 0], [R, 0], [R, H], [r, H], [r, dno], [0, dno]].flatMap((b, i, p) => { const c = p[i + 1]; return c ? [new Vector2(...b), new Vector2(...c)] : []; }), 64), mSklo, { v: hrn });
	n.pridej('hrnecek', new TorusGeometry(ucho.rho, ucho.t, 18, 40, Math.PI).rotateZ(-TAU / 4).translate(ucho.x, ucho.y, 0), mSklo, { v: hrn });
	for (const [q, y] of [[(R + r) / 2, H], [R, 0.02], [r, dno]]) n.pridej('hrnecek', new TorusGeometry(q, 0.018, 8, 72).rotateX(TAU / 4).translate(0, y, 0), mHrana, { v: hrn });
	const mBod = mat('bod', '#495057', { kov: 0.4, drsnost: 0.4 }); for (const { p } of F.BODY) vepredu(n.pridej('bod', new SphereGeometry(0.085, 20, 14).translate(...p), mBod, { v: hrnKruh() }), 60);
	function hrnKruh() { return (hrnKruh.g ??= sk('zaves', 'bod')); }
	const hacek = sk('zaves', 'bod'); n.pridej('bod', tyc(0.035).scale(1, 0.5, 1).translate(F.HAK[0], F.HAK[1], F.HAK[2]), mBod, { v: hacek }); n.tukaci('bod', new SphereGeometry(0.26, 12, 10).translate(...F.HAK), { v: hacek });
	const mTez = mat('teznice', CERVENA, { kov: 0, drsnost: 0.6 }), gTez = sk('zaves', 'teznice'), teznice = F.BODY.map(({ p }) => { const m = vepredu(n.pridej('teznice', tyc(0.028), mTez, { v: gTez })), u = F.plus(F.T_HRN, p, -1); m.userData.ab = [p, F.plus(p, u, (F.delka(u) + 1.45) / F.delka(u))]; cara(m, ...m.userData.ab); return m; });

	// ── 2. podložka na kloubu, kvádr, podstava, svislice ──
	stul('naklon', 4.2, 3.6);
	{ const s = new Mesh(tyc(0.16), seda); cara(s, [0, 0, 0], [0, F.DESKA.kloub - 0.3, 0]); efekt('naklon', s); const kl = new Mesh(new SphereGeometry(0.2, 24, 16), seda); kl.position.y = F.DESKA.kloub - 0.33; efekt('naklon', kl); }
	const deska = sk('naklon', 'podlozka'), mDeska = mat('podlozka', barva('podlozka'), { kov: 0.1, drsnost: 0.8 }), mOkraj = mat('podlozka', '#495057', { kov: 0.2, drsnost: 0.6 });
	n.pridej('podlozka', valec(F.DESKA.r, F.DESKA.tl, 72).translate(0, -F.DESKA.tl / 2, 0), mDeska, { v: deska }); n.pridej('podlozka', new TorusGeometry(F.DESKA.r, 0.045, 10, 96).rotateX(TAU / 4), mOkraj, { v: deska });
	for (const q of [1, 1.8]) n.pridej('podlozka', new TorusGeometry(q, 0.012, 6, 72).rotateX(TAU / 4), mOkraj, { v: deska });
	const kv = sk('naklon', 'kvadr'), { a, h } = F.KV, mKv = sklo('kvadr', '#ffa94d', 0.28), mHr = mat('kvadr', '#a55000', { kov: 0, drsnost: 0.6 }); n.pridej('kvadr', new BoxGeometry(a, h, a), mKv, { v: kv });
	for (const s of [-1, 1]) for (const t of [-1, 1]) for (const [g, d, x, y, z] of [[a, 'x', 0, (s * h) / 2, (t * a) / 2], [h, 'y', (s * a) / 2, 0, (t * a) / 2], [a, 'z', (s * a) / 2, (t * h) / 2, 0]]) { const q = valec(0.022, g + 0.044, 10); if (d === 'x') q.rotateZ(TAU / 4); if (d === 'z') q.rotateX(TAU / 4); n.pridej('kvadr', q.translate(x, y, z), mHr, { v: kv }); }
	const gPod = sk('naklon', 'podstava'), mPod = mat('podstava', barva('podstava'), { kov: 0, drsnost: 0.8 }), plocha = vepredu(n.pridej('podstava', new BoxGeometry(1, 0.012, 1), mPod, { v: gPod }));
	const ramy = [0, 1, 2, 3].map(() => vepredu(n.pridej('podstava', new BoxGeometry(1, 0.05, 1), mPod, { v: gPod })));
	const gSv = sk('naklon', 'svislice'), mSv = mat('svislice', barva('svislice'), { kov: 0, drsnost: 0.6 }), svislice = vepredu(n.pridej('svislice', tyc(0.035), mSv, { v: gSv })), pata = vepredu(n.pridej('svislice', valec(0.1, 0.05), mSv, { v: gSv }));

	// ── 3. miska s kuličkou, koule na podlaze, tužka na špičce ──
	stul('rovnovaha', 9.4, 4.4, 0.05, 0);
	const pruhovana = (id) => { const v = sk('rovnovaha', id), q = F.KULICKA, m = mat(id, barva(id), { kov: 0, drsnost: 0.45 }), t = mat(id, '#ffffff', { kov: 0, drsnost: 0.5 }); n.pridej(id, new SphereGeometry(q, 40, 28), m, { v }); for (const o of [0, TAU / 4]) n.pridej(id, new TorusGeometry(q, 0.018, 8, 60).rotateY(o), t, { v }); return v; };
	const M = F.MISKA, kulicka = pruhovana('miska'), koule = pruhovana('koule'), stred = M.spodek + M.R, oblouk = [];
	for (let i = 0; i <= 24; i++) { const u = (i / 24) * M.okraj * F.RAD; oblouk.push(new Vector2(M.R * Math.sin(u), -M.R * Math.cos(u))); } for (let i = 24; i >= 0; i--) { const u = (i / 24) * M.okraj * F.RAD; oblouk.push(new Vector2((M.R + M.tl) * Math.sin(u), -(M.R + M.tl) * Math.cos(u))); }
	const miska = sk('rovnovaha', 'miska'); miska.position.set(M.x, 0, 0); n.pridej('miska', new LatheGeometry(oblouk, 64).translate(0, stred, 0), sklo('miska', '#74c0fc', 0.22), { v: miska });
	const mMiska = mat('miska', '#1c7ed6', { kov: 0, drsnost: 0.4 }), ro = (M.R + M.tl / 2) * Math.sin(M.okraj * F.RAD); n.pridej('miska', new TorusGeometry(ro, 0.035, 10, 72).rotateX(TAU / 4).translate(0, stred - (M.R + M.tl / 2) * Math.cos(M.okraj * F.RAD), 0), mMiska, { v: miska }); n.pridej('miska', new CylinderGeometry(0.4, 0.5, M.spodek - 0.05, 40).translate(0, (M.spodek - 0.05) / 2, 0), mMiska, { v: miska });
	const Z = F.TUZKA, tuzka = sk('rovnovaha', 'tuzka'), mT = (b) => mat('tuzka', b, { kov: 0, drsnost: 0.55 }), spic = 0.1;
	n.pridej('tuzka', new CylinderGeometry(Z.r, Z.r, Z.L - Z.hrot - 0.16, 32).translate(0, (Z.L - 0.16 + Z.hrot) / 2, 0), mT('#fcc419'), { v: tuzka }); n.pridej('tuzka', valec(Z.r, 0.16, 32).translate(0, Z.L - 0.08, 0), mT('#e64980'), { v: tuzka });
	n.pridej('tuzka', new CylinderGeometry(Z.r, (Z.r * spic) / Z.hrot, Z.hrot - spic, 32).translate(0, (Z.hrot + spic) / 2, 0), mT('#f1d3a8'), { v: tuzka }); n.pridej('tuzka', new CylinderGeometry((Z.r * spic) / Z.hrot, 0.004, spic, 24).translate(0, spic / 2, 0), mT('#343a40'), { v: tuzka }); n.tukaci('tuzka', valec(0.24, Z.L, 12).translate(0, Z.L / 2, 0), { v: tuzka });
	const krouzek = (x, y, q) => { const m = new Mesh(new TorusGeometry(q, 0.02, 8, 48).rotateX(TAU / 4), new MeshBasicMaterial({ color: '#c2255c' })); m.position.set(x, y, 0); return efekt('rovnovaha', m); }; // výška těžiště před vychýlením
	const puvodni = [[M.x, M.spodek + F.KULICKA], [F.KOULE.x, F.KOULE.r], [Z.x, F.T_TUZKA]].map(([x, y]) => krouzek(x, y, 0.42));

	// ── těžiště: jedna tečka pro hrneček i kvádr, tři pro rovnovážné polohy; ve sklu i v neprůhledných tělesech musí být vidět ──
	const mTe = mat('teziste', '#212529', { kov: 0, drsnost: 0.6 }), tecka = (v) => { const g = sk(v, 'teziste'), m = vepredu(n.pridej('teziste', new SphereGeometry(0.085, 24, 18), mTe, { v: g })); m.renderOrder = 9; const p = vepredu(n.pridej('teziste', new SphereGeometry(0.17, 12, 10), n.neviditelny ??= new MeshStandardMaterial(), { v: g })); p.visible = false; p.userData.neviditelny = true; return g; };
	const mNavrch = new MeshBasicMaterial({ color: '#212529', depthTest: false, transparent: true }), T = { zaves: tecka('zaves'), naklon: tecka('naklon'), miska: tecka('rovnovaha'), koule: tecka('rovnovaha'), tuzka: tecka('rovnovaha') };
	for (const g of Object.values(T)) g.children[0].material = mNavrch; // kreslí se i přes sklo, kouli a tužku

	// ── popisky ──
	const sleduj = (t, kde, b, v, kdy) => n.popisek(t, [0, 0, 0], b, function (s) { if (s.varianta !== v || (kdy && !kdy(s))) return false; const [m, x] = kde(s); this.misto.set(...m); if (x != null && this.el.textContent !== x) this.el.textContent = x; return true; });
	const vedle = (g, dx, dy) => [[g.position.x + dx, g.position.y + dy, g.position.z]];
	sleduj('T', () => vedle(T.zaves, 0.3, 0.06), '#212529', 'zaves', () => T.zaves.visible); sleduj('T', () => vedle(T.naklon, 0.3, 0.1), '#212529', 'naklon');
	const JEN = { 5: 'miska', 6: 'koule', 7: 'tuzka' }, tady = (id) => (s) => !JEN[s.krok] || JEN[s.krok] === id; // u kroku jen popisky přiblíženého tělesa
	for (const id of ['miska', 'koule', 'tuzka']) sleduj('T', () => vedle(T[id], id === 'tuzka' ? 0.34 : 0.52, 0.08), '#212529', 'rovnovaha', tady(id));
	sleduj('náklon', () => [[-1.9, 0.3, 1.7], `náklon ${Math.round(P.naklon.u)}°`], '#212529', 'naklon');
	for (const [x, t, b, id] of [[M.x, 'stálá', '#1864ab', 'miska'], [F.KOULE.x, 'volná', '#2b8a3e', 'koule'], [Z.x, 'vratká', '#a55000', 'tuzka']]) sleduj(t, () => [[x, 0, 1.35]], b, 'rovnovaha', tady(id));

	const panel = n.platno.closest('[data-m3]'), $ = (v) => panel.querySelector(v), rady = [...panel.querySelectorAll('[data-tz]')], posuvy = ['u', 'f'].map((x) => [x, $(`[data-tz-posuv=${x}]`), $(`[data-tz-cislo=${x}]`)]), body = [...panel.querySelectorAll('[data-tz-bod]')];
	const HNED = 9; let cekani = HNED; // pauza na prohlédnutí je jen mezi pohyby, první po Spustit začne hned
	const nastav = (el, co, v) => { if (el[co] !== v) el[co] = v; };

	return function obnov(s) {
		varianta = s.varianta; krokTed = s.krok; const V = (id) => s.vybrane.includes(id), z = P.zaves, nk = P.naklon;
		// ── chod: převěšuje, otáčí směr náklonu, nebo znovu vychyluje ──
		if (!s.bezi) cekani = HNED;
		if (s.bezi && s.dt) {
			if (varianta === 'zaves' && P.visiKlidne() && (cekani += s.dt) > 1.2) { cekani = 0; const dalsi = (z.bod + 1) % 3; P.zaves_(dalsi, z.cary.length === 3 ? [] : undefined); }
			if (varianta === 'naklon') { if (nk.cilU < 1) P.naklon_(20); P.naklon_(nk.cilU, (nk.cilF + 40 * s.dt * s.vykon) % 360); }
			if (varianta === 'rovnovaha' && P.vKlidu() && (cekani += s.dt) > 0.8) { cekani = 0; P.vychyl(); }
		}
		let zije = false;
		if (s.dt) { if (s.omezeny && !s.bezi) { for (let i = 0; i < 900 && P.dal(1 / 60, varianta); i++); } else zije = P.dal(s.dt, varianta); }

		for (const [v, o] of Object.entries(skupiny)) for (const g of o) g.visible = v === varianta;
		// ── vzhled: sklo je pořád průhledné; čáry, podstava a těžiště nezešednou, když je vybraný jiný díl ──
		for (const [id, m, sila] of skla) { if (!m.transparent || m.depthWrite) { m.transparent = true; m.depthWrite = false; m.needsUpdate = true; } m.opacity = sila + (V(id) ? 0.12 : 0); }
		for (const [id, m] of materialy) { if (V(id)) m.emissiveIntensity = CARY.includes(id) || skla.some((x) => x[1] === m) ? 0 : 0.45; else if (s.vybrane.length && ['teziste', 'teznice', 'svislice', 'podstava', 'miska', 'koule', 'tuzka', 'hrnecek', 'kvadr'].includes(id)) m.color.copy(m.userData.barva); }
		mTe.color.set(V('teziste') ? '#ff7a00' : '#212529'); mNavrch.color.copy(mTe.color); for (const g of Object.values(T)) g.scale.setScalar(V('teziste') ? 1.5 : 1);

		if (varianta === 'zaves') {
			const pol = { q: z.q, p: z.p }; for (const g of [hrn, hrnKruh.g, gTez]) poloz(g, pol);
			teznice.forEach((m, i) => { m.visible = z.cary.includes(i); cara(m, ...m.userData.ab, V('teznice') ? 1.8 : 1); });
			T.zaves.position.set(...F.plus(z.p, F.otoc(z.q, F.T_HRN))); T.zaves.visible = z.cary.length > 1 || V('teziste'); // těžiště se ukáže, až když se těžnice protnou
		}
		if (varianta === 'naklon') {
			const d = F.smerem(nk.f), q = F.osa(F.osaNaklonu(d), nk.u * F.RAD), K = [0, F.DESKA.kloub, 0], svet = (b) => F.plus(K, F.otoc(q, b)), kp = F.kvadr(F.HRANY[nk.hrana ?? 0], nk.al), t = kp.p, pt = F.pata(t, nk.u, nk.f), pada = nk.al > 0 && !nk.lezi, ps = F.podstava(nk.lezi ? nk.hrana : null), ok = !pada && F.uvnitr(pt, ps);
			for (const g of [deska, gPod]) poloz(g, { q, p: K });
			poloz(kv, { q: F.slozit(q, kp.q), p: svet(t) }); T.naklon.position.set(...svet(t));
			plocha.visible = !pada; plocha.position.set(ps[0][0], 0.008, ps[0][2]); plocha.scale.set(2 * ps[1][0], 1, 2 * ps[1][1]);
			const w = V('podstava') ? 0.11 : 0.05; // při pádu se kvádr dotýká podložky jen hranou
			ramy.forEach((m, i) => { const e = F.HRANY[i], [cx, , cz] = ps[0], [x, y] = ps[1]; m.visible = !pada || i === nk.hrana; m.position.set(cx + e[0] * x, 0.02, cz + e[2] * y); m.scale.set(e[0] ? w : 2 * x + w, 1, e[2] ? w : 2 * y + w); });
			mSv.color.set(ok ? '#1971c2' : CERVENA); cara(svislice, svet(t), svet(pt), V('svislice') ? 1.8 : 1); poloz(pata, { q, p: svet([pt[0], 0.04, pt[2]]) }); pata.scale.setScalar(V('svislice') ? 1.5 : 1);
		}
		if (varianta === 'rovnovaha') {
			const { miska: m, tuzka: tu } = P.rovnovaha, c = F.vMisce(m.d, m.u), o = F.osaNaklonu(m.d); poloz(kulicka, { q: F.osa(o, (m.u * (M.R - F.KULICKA)) / F.KULICKA), p: c }); T.miska.position.set(...c);
			poloz(koule, { q: P.natoceniKoule(), p: P.koule() }); T.koule.position.copy(koule.position);
			const dt = P.smerTuzky(), tp = F.tuzka(dt, tu.b); poloz(tuzka, { q: F.osa(F.osaNaklonu(dt), tu.b), p: tp.spicka }); T.tuzka.position.set(...F.teziTuzky(dt, tu.b));
		}
		// ── ovládání pod obrazem ──
		for (const x of rady) nastav(x, 'hidden', x.dataset.tz !== varianta);
		body.forEach((b, i) => { const v = String(i === z.bod); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); });
		for (const [x, el, vyp] of posuvy) { const v = Math.round(x === 'u' ? nk.cilU : nk.cilF); if (!el.dataset.drzi && Number(el.value) !== v) el.value = v; nastav(vyp, 'textContent', v + '°'); if (el.getAttribute('aria-valuetext') !== v + ' stupňů') el.setAttribute('aria-valuetext', v + ' stupňů'); }
		return zije;
	};
}

/** Co se stane při kroku: každý začne ze stejného stavu, ať se spustí kdykoli. */
const KROKY = [
	() => P.zaves_(0, []), () => P.zaves_(1, [0]), () => P.zaves_(2, [0, 1]),
	() => { P.postav(); P.naklon.f = P.naklon.cilF = 0; P.naklon.u = 0; P.naklon_(20, 0); }, () => { P.postav(); P.naklon.f = P.naklon.cilF = 0; P.naklon.u = Math.min(20, P.naklon.u); P.naklon_(Math.floor(F.mez(0)) + 1, 0); },
	() => P.vychyl('miska', true, 0), () => P.vychyl('koule', true, 0), () => P.vychyl('tuzka', true, 0),
];

function pripoj({ koren, scena, karta }) {
	ovl = scena.ovl; const s = scena.stav, puvodni = scena.krok; scena.krok = (i) => { puvodni(i); KROKY[i](); };
	koren.addEventListener('click', (e) => { if (e.target.closest('[data-varianta]')) scena.vychozi(); }); // každý pokus je jinak velký, pohled se nastaví znovu i po ručním otočení
	const sam = () => { if (s.krok >= 0) scena.vyber(null); }; // ruční zásah ukončí krok
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('[data-tz-bod], [data-tz-akce]'); if (!b) return; sam();
		if (b.dataset.tzBod) P.zaves_(Number(b.dataset.tzBod)); else if (b.dataset.tzAkce === 'smaz') P.smaz(); else if (b.dataset.tzAkce === 'postav') { const n = P.naklon; if (n.cilU > F.mez(n.cilF)) { scena.chod(false); P.naklon_(0); } P.postav(); n.u = Math.min(n.u, n.cilU); n.f = n.cilF; } else P.vychyl();
		karta(); scena.budik();
	});
	for (const x of ['u', 'f']) {
		const el = koren.querySelector(`[data-tz-posuv=${x}]`);
		el.addEventListener('input', () => { sam(); scena.chod(false); P.naklon_(x === 'u' ? Number(el.value) : P.naklon.cilU, x === 'f' ? Number(el.value) : P.naklon.cilF); karta(); scena.budik(); });
		el.addEventListener('pointerdown', () => { el.dataset.drzi = 'ano'; }); for (const t of ['pointerup', 'pointercancel', 'blur']) el.addEventListener(t, () => { delete el.dataset.drzi; });
	}
}

// záběr podle pokusu; u kroků s rovnovážnou polohou se přiblíží jedno těleso
const ZABER = { zaves: [[-2.1, -0.1, -1.9], [2.2, 4.1, 1.4]], naklon: [[-2.65, 0, -2.3], [2.65, 4.2, 2.3]], rovnovaha: [[-4.3, -1.2, -1.9], [4.7, 2, 2.1]], 5: [[-4.1, 0, -1.3], [-1.3, 1.9, 2.1]], 6: [[-1.4, 0, -1.3], [1.4, 1.9, 2.1]], 7: [[1, 0, -1.7], [4.2, 2, 2.1]] };
/** Když se podložka naklání od diváka, pohled se zvedne (po 4°), aby bylo na kvádr vidět shora. */
function zdvih() {
	if (varianta !== 'naklon') return 0;
	const { cilU, cilF } = P.naklon, n = F.plus(F.krat(F.smerem(cilF), Math.sin(cilU * F.RAD)), [0, 1, 0], Math.cos(cilU * F.RAD));
	for (let z = 0; z < 48; z += 4) { const v = (16 + z) * F.RAD, k = [Math.sin(25 * F.RAD) * Math.cos(v), Math.sin(v), Math.cos(25 * F.RAD) * Math.cos(v)]; if (F.skalar(n, k) > 0.27) return z; }
	return 48;
}
function zaber() {
	const [a, b] = (varianta === 'rovnovaha' && ZABER[krokTed]) || ZABER[varianta]; // jádro drží střed pohledu v kouli kolem ovl.cursor; bez posunu by na misku stranou nedosáhl a kreslil by pořád dokola
	ovl?.cursor.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
	return [[a[0], a[1] - zdvih() * 1e-4, a[2]], b]; // nepatrná změna záběru řekne jádru, že se změnil i pohled
}
export const model = { ...popis, pohled: { get slozeny() { return [25, 16 + zdvih()]; }, rozlozeny: popis.pohled.rozlozeny }, postav, pripoj, deje, rychlost: 0, uklid: () => { P = F.pokus(); ovl = null; varianta = 'zaves'; krokTed = -1; }, zaber };
