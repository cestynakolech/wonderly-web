// Stavebnice obvodu: stavba 3D dílů a jejich děj. Proudy počítá fyzika.js, místa a cesty zapojeni.js.
import { InstancedMesh, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, TubeGeometry, PlaneGeometry, ExtrudeGeometry, Shape, CatmullRomCurve3, CanvasTexture, SRGBColorSpace, MeshBasicMaterial, MeshStandardMaterial, Matrix4, Vector3, Color, Sphere } from 'three';
import { TAU } from '../../jadro/tvary.js';
import { obvod } from './fyzika.js';
import * as Z from './zapojeni.js';
import * as R from './rozlozeni.js';
import { popis } from './popis.js';

const SEDA = new Color('#ccd2d8'), ZAR = new Color('#ff8a1f'), ROZTEC = 0.85, RYCHLOST = 0.85; // šipky: rozestup, posun za sekundu při 200 mA
const DOBA = { paka: 0.35, zavit: 1.2, taveni: 2.2 }, ZDVIH = 0.85;
let ted = null, platno = null, deje = { I: 0, I1: 0, I2: 0, U1: 0, U2: 0, zkrat: false }, ovladace = null, pamet = null, probuzeni = null; // pamet = žárovky a pojistka uspaného modelu, ostatní vrací karta

const DVE = (v) => v === 'zasebou' || v === 'vedle', JDE_VYSROUBOVAT = (v) => v === 'jedna' || DVE(v), slozeno = (s) => s.rozlozeni < R.SLOZENO;

function postav(n) {
	platno = n.platno;
	const materialy = [], mat = (id, b, o) => { const m = n.material(id, b, o); materialy.push([id, m]); return m; };
	const prid = (id, g, m, v, o) => n.pridej(id, g, m, { v, ...o }), box = (a, b, c, x = 0, y = 0, z = 0) => new BoxGeometry(a, b, c).translate(x, y, z);
	const valec = (r, h, x, y, z, osa = 'y', d = 28) => { const g = new CylinderGeometry(r, r, h, d); if (osa === 'x') g.rotateZ(TAU / 4); return g.translate(x, y, z); };
	const krivka = (b, r, d = 40) => new TubeGeometry(new CatmullRomCurve3(b.map((q) => new Vector3(q[0], q[1], q[2] ?? 0))), d, r, 10);
	const drat = (body, r) => { const b = Z.zaobli(body); return new TubeGeometry(new CatmullRomCurve3(b.map((q) => new Vector3(...q)), false, 'centripetal'), b.length * 5, r, 10); };
	const pruhledne = [], sklo = (id) => { const m = mat(id, '#dcecf5', { kov: 0, drsnost: 0.08, oboustranny: true }); pruhledne.push(m); return m; };
	const tmavy = { kov: 0.1, drsnost: 0.6 }, leskly = { kov: 0.85, drsnost: 0.3 };
	const jen = (skupiny, kdy) => { for (const [klic, g] of Object.entries(skupiny)) g.visible = klic === kdy; };

	// ── deska ──
	const deska = n.efekt(new Mesh(box(10.6, 0.2, 7.4, 0, -0.1, -0.35), new MeshStandardMaterial({ color: '#3f6b57', roughness: 0.85 }))); deska.name = 'deska';

	// ── vodiče: pro každé zapojení jedna sada ──
	const mDrat = mat('vodice', '#f08c4a', { kov: 0.2, drsnost: 0.45 }), mSvorka = mat('vodice', '#d9dee3', leskly), sady = {};
	for (const [v, { draty }] of Object.entries(Z.VARIANTY)) { const g = sady[v] = n.skupina('vodice'); for (const d of draty) { prid('vodice', drat(d, 0.06), mDrat, g); for (const p of [d[0], d[d.length - 1]]) prid('vodice', new SphereGeometry(0.1, 16, 12).translate(...p), mSvorka, g); } }

	// ── baterie: čtyři články za sebou v držáku, výčnělek vždy k rovné ploše dalšího ──
	const drzak = mat('baterie', '#2f3a4a', tmavy), cerna = mat('baterie', '#343a40', tmavy), zlata = mat('baterie', '#e0a63a', { kov: 0.35, drsnost: 0.4 }), kovB = mat('baterie', '#d9dee3', leskly), znak = mat('baterie', '#ffffff', { kov: 0, drsnost: 0.6 });
	prid('baterie', box(5.86, 0.12, 0.96, -1, 0.06, Z.ZB), drzak); for (const z of [-0.45, 0.45]) prid('baterie', box(5.86, 0.3, 0.06, -1, 0.21, Z.ZB + z), drzak); for (const x of [-3.9, 1.9]) prid('baterie', box(0.06, 0.6, 0.96, x, 0.36, Z.ZB), drzak);
	const clanky = n.skupina('baterie', { rozlozeni: R.CASTI.clanky });
	for (let i = 0; i < 4; i++) {
		const x = -3.8 + i * 1.4, y = 0.48;
		prid('baterie', valec(0.36, 0.82, x + 0.45, y, Z.ZB, 'x'), cerna, clanky); prid('baterie', valec(0.36, 0.42, x + 1.07, y, Z.ZB, 'x'), zlata, clanky); prid('baterie', valec(0.33, 0.04, x + 0.02, y, Z.ZB, 'x'), kovB, clanky); prid('baterie', valec(0.12, 0.12, x + 1.34, y, Z.ZB, 'x'), kovB, clanky);
		prid('baterie', box(0.24, 0.02, 0.06, x + 1.07, y + 0.36, Z.ZB), znak, clanky); prid('baterie', box(0.06, 0.02, 0.24, x + 1.07, y + 0.36, Z.ZB), znak, clanky); prid('baterie', box(0.06, 0.02, 0.24, x + 0.25, y + 0.36, Z.ZB), znak, clanky);
	}
	for (const x of [Z.PLUS[0] - 0.05, Z.MINUS[0] + 0.05]) prid('baterie', box(0.06, 0.5, 0.3, x, 0.28, Z.ZB), kovB);

	// ── spínač s pákou ──
	const zaklad = mat('spinac', '#4dabf7', tmavy), kovS = mat('spinac', '#d9dee3', leskly), drzadlo = mat('spinac', '#1c4f82', tmavy), S = Z.SPINAC;
	prid('spinac', box(1.5, 0.12, 0.75, S, 0.06, Z.ZB), zaklad); for (const x of [-0.65, 0.65]) prid('spinac', box(0.34, 0.06, 0.2, S + x, 0.15, Z.ZB), kovS);
	for (const z of [-0.09, 0.09]) for (const x of [-0.55, 0.55]) prid('spinac', box(0.12, 0.5, 0.05, S + x, 0.36, Z.ZB + z), kovS);
	const paka = n.skupina('spinac'); paka.name = 'paka'; paka.position.set(S - 0.55, 0.5, Z.ZB);
	prid('spinac', box(1.28, 0.1, 0.1, 0.62, 0, 0), kovS, paka); prid('spinac', valec(0.11, 0.42, 1.42, 0, 0, 'x'), drzadlo, paka); prid('spinac', valec(0.07, 0.3, 0, 0, 0).rotateX(TAU / 4), kovS, paka);

	// ── tavná pojistka ve skleněné trubičce ──
	const px = Z.POJISTKA, pz = Z.ZH, kovP = mat('pojistka', '#d9dee3', leskly), spodekP = mat('pojistka', '#5c677d', tmavy), dratek = mat('pojistka', '#6b4a2b', { kov: 0.5, drsnost: 0.4 });
	prid('pojistka', box(2, 0.1, 0.66, px, 0.05, pz), spodekP);
	const trubicka = n.skupina('pojistka', { rozlozeni: R.CASTI.trubicka });
	for (const s of [-1, 1]) { prid('pojistka', valec(0.28, 0.34, px + s * 0.6, 0.5, pz, 'x'), kovP, trubicka); prid('pojistka', box(0.26, 0.2, 0.3, px + s * 0.6, 0.18, pz), kovP); prid('pojistka', box(0.36, 0.06, 0.24, px + s * 0.8, 0.13, pz), kovP); }
	prid('pojistka', new CylinderGeometry(0.25, 0.25, 0.9, 32, 1, true).rotateZ(TAU / 4).translate(px, 0.5, pz), sklo('pojistka'), trubicka);
	const cely = n.skupina('pojistka', { v: trubicka }), pretaveny = n.skupina('pojistka', { v: trubicka }); cely.name = 'dratek-cely'; pretaveny.name = 'dratek-pretaveny';
	prid('pojistka', valec(0.035, 0.9, px, 0.5, pz, 'x', 12), dratek, cely);
	for (const s of [-1, 1]) { prid('pojistka', krivka([[px + s * 0.45, 0.5, pz], [px + s * 0.32, 0.5, pz], [px + s * 0.24, 0.46, pz]], 0.035, 12), dratek, pretaveny); prid('pojistka', new SphereGeometry(0.065, 14, 10).translate(px + s * 0.23, 0.45, pz), dratek, pretaveny); }

	// ── žárovka v objímce: přední půlka objímky a patice jde řezem odkrýt ──
	const zarovky = ['zarovka', 'zarovka2'].map((id, k) => {
		const cela = n.skupina(id), spodek = mat(id, '#8a6f55', { kov: 0, drsnost: 0.7 }), objimka = mat(id, '#f1ede4', { kov: 0, drsnost: 0.5 }), mosaz = mat(id, '#d8b24a', leskly), patice = mat(id, '#c5cbd1', leskly), izol = mat(id, '#2b2a26', tmavy), privod = mat(id, '#7c8791', { kov: 0.7, drsnost: 0.35 }), vlakno = mat(id, '#5a5f66', { kov: 0.4, drsnost: 0.5 });
		prid(id, box(1.6, 0.26, 1.15, 0, 0.13, 0), spodek, cela);
		// pásky od svorek: pravý k závitu objímky, levý pod kontakt na spodku
		for (const s of [-1, 1]) prid(id, box(0.14, 0.12, 0.2, s * 0.76, 0.26, 0), mosaz, cela);
		prid(id, box(0.4, 0.05, 0.2, 0.6, 0.3, 0), mosaz, cela); prid(id, box(0.86, 0.05, 0.2, -0.37, 0.3, 0), mosaz, cela);
		const osa = (v) => { const g = n.skupina(id, { v }); g.rotation.z = TAU / 4; return g; }, cast = (co, v) => n.skupina(id, { v, rozlozeni: R.CASTI[co] }), drzi = cast('objimka', cela), dole = osa(drzi), rez = { rez: true };
		n.rotacni(id, [[0.44, 0.52], [0.9, 0.52], [0.9, 0.62], [0.27, 0.68], [0.27, 0.52]], objimka, { v: dole, ...rez });
		const zavit = (r, h, od, vlnek, krok, t) => { const p = []; for (let i = 0; i <= vlnek * 6; i++) p.push([od + (i * krok) / 6, r + h * Math.cos((i / 6) * TAU)]); return [...p, ...p.map(([x, q]) => [x, q - t]).reverse()]; };
		n.rotacni(id, zavit(0.475, 0.02, 0.4, 3, 0.15, 0.045), mosaz, { v: dole, ...rez });
		prid(id, box(0.05, 0.14, 0.2, 0.45, 0.36, 0), mosaz, drzi);
		// samotná žárovka, dá se vyšroubovat
		const bank = n.skupina(id, { v: cela }), vPatici = cast('patice', bank), vDrzaku = cast('vlakno', bank), nahore = osa(vPatici); bank.name = 'banka-' + k;
		n.rotacni(id, zavit(0.41, 0.02, 0.5, 3, 0.15, 0.04), patice, { v: nahore, ...rez });
		n.rotacni(id, [[0.4, 0.1], [0.4, 0.16], [0.5, 0.38], [0.53, 0.38], [0.53, 0.1]], izol, { v: nahore, ...rez });
		prid(id, valec(0.12, 0.09, 0, 0.375, 0), patice, vPatici);
		const obrys = [[0.94, 0.385], [1.08, 0.4], [1.25, 0.5], [1.45, 0.62], [1.7, 0.69], [1.95, 0.66], [2.18, 0.52], [2.33, 0.3], [2.38, 0]];
		const hladky = new CatmullRomCurve3(obrys.map(([x, r]) => new Vector3(x, r, 0))).getPoints(36).map((q) => [q.x, Math.max(0, q.y)]);
		n.rotacni(id, [...hladky, ...hladky.map(([x, r]) => [x - (r < 0.02 ? 0.02 : 0), Math.max(0, r - 0.02)]).reverse()], sklo(id), { v: osa(cast('banka', bank)) });
		prid(id, krivka([...Z.PRIVOD_ZAVIT].reverse(), 0.022), privod, vDrzaku); prid(id, krivka(Z.PRIVOD_SPODEK, 0.022), privod, vDrzaku); prid(id, box(0.5, 0.05, 0.06, 0, 1.2, 0), izol, vDrzaku);
		const spirala = [], obl = new CatmullRomCurve3(Z.VLAKNO.map(([x, y]) => new Vector3(x, y, 0))); for (let i = 0; i <= 160; i++) { const t = i / 160, q = obl.getPoint(t), u = t * 11 * TAU, r = 0.045 * Math.min(1, t * 12, (1 - t) * 12); spirala.push([q.x, q.y + r * Math.cos(u), r * Math.sin(u)]); }
		prid(id, krivka(spirala, 0.016, 320), vlakno, vDrzaku);
		const zare = [[0.2, 0.85], [0.42, 0.35], [0.95, 0.16]].map(([r, sila]) => { const o = n.efekt(new Mesh(new SphereGeometry(r, 32, 20), new MeshBasicMaterial({ color: r < 0.3 ? '#fff3bf' : '#ffd43b', transparent: true, depthWrite: false }))); o.name = 'zare-' + k; return { o, sila }; });
		return { cela, bank, vlakno, zare, jas: 0, venku: 0, cil: 0, misto: [0, 0] };
	});

	// ── uzly a zkratový drát ──
	const mUzel = mat('uzly', '#b197fc', { kov: 0.1, drsnost: 0.4 }); for (const u of [Z.UZEL_P, Z.UZEL_L]) prid('uzly', new SphereGeometry(0.2, 24, 16).translate(...u), mUzel);
	const mZkrat = mat('zkrat', '#ff4d4d', { kov: 0.1, drsnost: 0.45 }); prid('zkrat', drat(Z.ZKRATEM, 0.1), mZkrat); for (const u of [Z.ZKR_P, Z.ZKR_L]) prid('zkrat', new SphereGeometry(0.17, 20, 14).translate(...u), mZkrat);

	// ── měřidla: šikmý ciferník nakreslený vlastním kódem ──
	const cifernik = (pismeno, jednotka, hodnoty) => {
		const c = document.createElement('canvas'); c.width = 384; c.height = 330; const k = c.getContext('2d'), [x, y, r] = [192, 262, 178];
		k.fillStyle = '#fff'; k.fillRect(0, 0, 384, 330); k.strokeStyle = k.fillStyle = '#2b2a26'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineWidth = 8; k.beginPath(); k.arc(x, y, r, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.9); k.stroke();
		const dilku = (hodnoty.length - 1) * 2;
		for (let i = 0; i <= dilku; i++) { const u = -0.9 + (1.8 * i) / dilku, [s, q] = [Math.sin(u), -Math.cos(u)], d = i % 2 ? 14 : 26; k.beginPath(); k.moveTo(x + s * r, y + q * r); k.lineTo(x + s * (r - d), y + q * (r - d)); k.stroke(); if (!(i % 2)) { k.font = 'bold 40px sans-serif'; k.fillText(hodnoty[i / 2], x + s * (r + 28), y + q * (r + 28)); } }
		k.font = 'bold 84px sans-serif'; k.fillText(pismeno, x, 186); k.font = 'bold 40px sans-serif'; k.fillText(jednotka, x + 104, 268);
		const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
	};
	const SKLON = Math.atan2(0.75, 1.1);
	const meridlo = (id, x, z, barva, textura, max) => {
		const g = n.skupina(id); g.position.set(x, 0, z);
		const t = new Shape(); [[-0.55, 0], [0.55, 0], [0.55, 0.25], [-0.55, 1]].forEach((b, i) => (i ? t.lineTo(...b) : t.moveTo(...b)));
		prid(id, new ExtrudeGeometry(t, { depth: 1.36, bevelEnabled: false }).rotateY(-TAU / 4).translate(0.68, 0, 0), mat(id, barva, tmavy), g);
		const ram = n.skupina(id, { v: g }); ram.position.set(0, 0.625, 0); ram.rotation.x = -(TAU / 4 - SKLON);
		const bily = mat(id, '#e3e6e8', { kov: 0, drsnost: 1 }); bily.map = textura; bily.envMapIntensity = 0.35; prid(id, new PlaneGeometry(1.24, 1.066).translate(0, 0.02, 0.012), bily, ram);
		const rucka = n.skupina(id, { v: ram }); rucka.name = 'rucka-' + id; rucka.position.set(0, -0.293, 0.03); const cerv = mat(id, '#c92a2a', tmavy); prid(id, box(0.028, 0.56, 0.01, 0, 0.28, 0), cerv, rucka); prid(id, new CylinderGeometry(0.06, 0.06, 0.03, 20).rotateX(TAU / 4), cerv, rucka);
		for (const s of [-1, 1]) prid(id, box(0.16, 0.12, 0.2, s * 0.72, 0.14, 0), mat(id, '#d9dee3', leskly), g);
		return { rucka, max, ukazuje: 0 };
	};
	const amper = meridlo('ampermetr', Z.AMPER, Z.ZH, '#37a35a', cifernik('A', 'mA', [0, 100, 200, 300]), 300), volt = meridlo('voltmetr', ...Z.VOLT, '#3b8fd0', cifernik('V', 'V', [0, 2, 4, 6, 8, 10]), 10);
	const mPrivod = mat('voltmetr', '#a5d8ff', { kov: 0.1, drsnost: 0.5 }); for (const v of Z.VOLTMETREM) prid('voltmetr', drat(v, 0.04), mPrivod);

	// ── šipky proudu ──
	const VSECH = 48, sipky = n.efekt(new InstancedMesh(new ConeGeometry(0.15, 0.4, 16), new MeshBasicMaterial({ color: '#ffe500' }), VSECH)); sipky.name = 'sipky'; sipky.frustumCulled = false; sipky.boundingSphere = new Sphere(new Vector3(), 50);
	const cesty = Object.fromEntries(Object.entries(Z.VARIANTY).map(([v, d]) => [v, d.cesty.map(({ vetev, body }) => { const c = Z.cesta(Z.zaobli(body, 0.12)); return { vetev, c, pocet: Math.max(2, Math.round(c.delka / ROZTEC)), posun: 0 }; })]));
	const m4 = new Matrix4(), smer = new Vector3(), bok = new Vector3(), ven = new Vector3();

	// ── popisky ──
	const popisek = (t, m, b, kdy) => n.popisek(t, m, b, (s) => slozeno(s) && kdy(s)); // děj popisuje jen složený obvod
	const vse = (...p) => (s) => p.every((f) => f(s)), v = (...x) => (s) => x.includes(s.varianta), tece = (co, kolik) => () => Math.round(deje[co]) === kolik, celek = (s) => s.krok !== 2;
	const PROUD = '#8a3b00', NAPETI = '#1864ab', POZOR = '#c92a2a', nadZ = (vv, i, y = 3.05) => { const [x, z] = Z.ZAROVKY[vv][i]; return [x, y, z]; };
	popisek('+', [2.0, 1.15, Z.ZB], POZOR, celek); popisek('−', [-4.0, 1.15, Z.ZB], NAPETI, celek); popisek('baterie 6 V', [-1, 0.1, 3.1], '#2b2a26', celek);
	popisek('proud 200 mA', [3.6, 0.2, -2.9], PROUD, vse(v('jedna'), celek, tece('I', 200))); popisek('6 V', nadZ('jedna', 0), NAPETI, vse(v('jedna'), celek, tece('U1', 6)));
	popisek('proud je všude 100 mA', [0, 0.2, 0.3], PROUD, vse(v('zasebou'), tece('I', 100))); for (const i of [0, 1]) popisek('3 V', nadZ('zasebou', i), NAPETI, vse(v('zasebou'), tece('U' + (i + 1), 3)));
	popisek('400 mA', [-3.6, 0.2, -0.2], PROUD, vse(v('vedle'), tece('I', 400))); popisek('200 mA', [-3.6, 0.2, -0.2], PROUD, vse(v('vedle'), tece('I', 200))); for (const i of [0, 1]) popisek('6 V, 200 mA', nadZ('vedle', i), PROUD, vse(v('vedle'), tece('I' + (i + 1), 200)));
	popisek('velmi velký proud', [0.4, 0.2, 0.5], POZOR, () => deje.zkrat); popisek('pojistka přerušila obvod', [Z.POJISTKA + 0.3, 1.7, Z.ZH], POZOR, vse(v('zkrat'), () => !stav.pojistka));
	const am = (t, f) => popisek(t, [Z.AMPER, 1.75, Z.ZH], PROUD, vse(v('meridla'), f)), vm = (t, f) => popisek(t, [Z.VOLT[0] - 1.6, 0.1, 0.9], NAPETI, vse(v('meridla'), f)); am('200 mA', tece('I', 200)); am('0 mA', tece('I', 0)); vm('6 V', tece('U1', 6)); vm('0 V', tece('U1', 0));
	popisek('otevřený spínač', [Z.SPINAC, 0.1, 3.1], '#2b2a26', (s) => celek(s) && stav.paka < 1);
	for (const [vv, i] of [['jedna', 0], ['zasebou', 0], ['zasebou', 1], ['vedle', 0], ['vedle', 1]]) popisek(vv === 'vedle' ? 'přerušená větev' : 'přerušená cesta', [Z.ZAROVKY[vv][i][0] - 1.35, 1.25, Z.ZAROVKY[vv][i][1]], '#2b2a26', vse(v(vv), celek, () => zarovky[i].venku > 0 && !(vv === 'zasebou' && i === 1 && zarovky[0].venku > 0)));

	const [zx, , zz0] = nadZ('jedna', 0), uvnitr = (t, m) => popisek(t, m, '#2b2a26', (s) => s.krok === 2);
	uvnitr('vlákno', [zx, 2.42, zz0]); uvnitr('závit patice', [zx + 1.25, 1.0, zz0]); uvnitr('kontakt na spodku', [zx - 1.35, 0.85, zz0]);
	// názvy částí v rozloženém stavu: vlevo vedle žárovky, u podložky přímo na ní
	const cast = (t, misto, kdy) => n.popisek(t, misto, '#2b2a26', (s) => s.rozlozeni > 0.96 && kdy(s));
	for (const [t, y] of R.POPISKY) for (const vv of ['jedna', 'vedle']) cast(t, [R.popiskyX(vv), y, Z.ZH], (s) => DVE(s.varianta) === DVE(vv));
	cast('podložka', [0, R.PODLOZKA, 0], () => true);

	// ── děj ──
	const dily = model.dily.map(({ id }) => [id, n.skupina(id).parent]); // skupiny jádra; rovnou dráhu dílu nahradí dráha bez srážek
	const stav = { paka: 0, pojistka: true, teplo: 0, cas: 0, plan: null, zapnuto: false };
	let varianta = null, volba = null, podpis = '';
	const uZacatku = () => { stav.pojistka = true; stav.teplo = 0; stav.plan = null; for (const z of zarovky) z.venku = z.cil = 0; };
	ovladace = {
		sroubuj(k) { zarovky[k].cil = zarovky[k].cil ? 0 : 1; stav.plan = null; if (ted.krok >= 0) n.zrusKrok(); n.zmena(); },
		/** Pojistka se mění jen v odpojeném obvodu, proto se spínač otevře. */
		novaPojistka() { stav.pojistka = true; stav.teplo = 0; stav.paka = 0; ted.bezi = stav.zapnuto = false; if (ted.krok >= 0) n.zrusKrok(); n.zmena(); },
		stav: () => ({ varianta: ted.varianta, venku: zarovky.map((z) => z.cil), pojistka: stav.pojistka, teplo: stav.teplo }),
	};
	const kresliSipky = (s) => {
		let i = 0; const nula = m4.clone().makeScale(0, 0, 0);
		for (const p of cesty[s.varianta]) {
			const I = deje[p.vetev]; if (!I) continue;
			if (!s.omezeny) p.posun = (p.posun + (I / 200) * RYCHLOST * s.dt) % p.c.delka;
			for (let j = 0; j < p.pocet; j++, i++) {
				const d = ((j + 0.5) * p.c.delka / p.pocet + p.posun) % p.c.delka, { misto, smer: t } = p.c.naMiste(d), r = Math.max(0.001, Math.min(1, d / 0.25, (p.c.delka - d) / 0.25)) * (misto[1] > 0.25 && Math.abs(misto[2] - Z.ZB) > 0.1 ? 0.62 : 1); // uvnitř žárovky a pojistky jsou menší
				smer.set(...t); bok.set(0, 1, 0); if (Math.abs(smer.y) > 0.9) bok.set(1, 0, 0); ven.crossVectors(bok, smer).normalize(); bok.crossVectors(smer, ven);
				sipky.setMatrixAt(i, new Matrix4().makeBasis(bok.multiplyScalar(r), smer.multiplyScalar(r), ven.multiplyScalar(r)).setPosition(...misto));
			}
		}
		sipky.visible = i > 0; for (let j = i; j < VSECH; j++) sipky.setMatrixAt(j, nula); sipky.instanceMatrix.needsUpdate = true;
	};
	const k = (hodnota, cil, krok) => (hodnota < cil ? Math.min(cil, hodnota + krok) : Math.max(cil, hodnota - krok));

	return function obnov(s) {
		ted = s; const dt = s.omezeny ? 1e3 : s.dt; let hybe = false;
		const novyKrok = s.krok >= 0 && s.vybrane !== volba; volba = s.vybrane;
		if (s.varianta !== varianta) { // jiné zapojení se sestavuje s otevřeným spínačem a novou pojistkou
			varianta = s.varianta; uZacatku(); stav.paka = 0; jen(sady, varianta); for (const p of Object.values(cesty).flat()) p.posun = 0;
			zarovky.forEach((z, i) => { z.misto = Z.ZAROVKY[varianta][i] ?? [0, 0]; z.jas = 0; }); model.dily.find((d) => d.id === 'zarovka').stitekPosun = R.jmenovkaZarovky(varianta); amper.ukazuje = volt.ukazuje = 0;
		}
		if (probuzeni) { // první snímek po návratu na stránku: obvod je takový, jaký ho žák nechal
			if (probuzeni.varianta === varianta) { stav.pojistka = probuzeni.pojistka; stav.teplo = probuzeni.teplo; stav.paka = s.bezi ? 1 : 0; zarovky.forEach((z, i) => { z.venku = z.cil = probuzeni.venku[i]; }); }
			probuzeni = null;
		}
		if (novyKrok) { const q = popis.kroky[s.krok].nastav; stav.pojistka = true; stav.teplo = 0; for (const z of zarovky) z.cil = 0; s.bezi = q.zapnuto; stav.cas = 0; stav.plan = q.potom ?? null; }
		else if (s.krok >= 0 && s.bezi !== stav.zapnuto) { n.zrusKrok(); n.zmena(); } // žák v kroku přepnul spínač: věta kroku už neplatí
		if (s.krok < 0) stav.plan = null;
		if (s.rozlozeniCil > 0 && s.bezi) { s.bezi = false; s.vykon = 0; } // rozložený obvod je rozpojený
		stav.zapnuto = s.bezi;
		for (const [id, g] of dily) g.position.set(...R.posun(id, varianta, s.rozlozeni));
		deska.position.y = R.PODLOZKA * s.rozlozeni;
		if (stav.plan !== null) { stav.cas += dt; hybe = true; if (stav.cas >= stav.plan) { stav.plan = null; zarovky[0].cil = 1; } }

		const sepnout = s.bezi && slozeno(s) ? 1 : 0; // páka dosedne, až je obvod zase celý
		stav.paka = k(stav.paka, sepnout, dt / DOBA.paka); for (const z of zarovky) { z.venku = k(z.venku, z.cil, dt / DOBA.zavit); if (z.venku !== z.cil) hybe = true; }
		if (stav.paka !== sepnout) hybe = true;
		// proud teče jen v uzavřené cestě a mění se v celé větvi naráz
		const spocti = () => obvod({ varianta, sepnuto: stav.paka === 1, pojistka: stav.pojistka, venku: zarovky.map((z) => z.venku > 0) });
		deje = spocti();
		if (deje.zkrat) { stav.teplo = Math.min(1, stav.teplo + dt / DOBA.taveni); if (stav.teplo === 1) { stav.pojistka = false; deje = spocti(); } }
		else if (stav.teplo > 0) stav.teplo = Math.max(0, stav.teplo - dt / 0.9);
		if (stav.teplo > 0 || deje.I > 0) hybe = hybe || !s.omezeny;

		paka.rotation.z = (1 - stav.paka) * 0.8; cely.visible = stav.pojistka; pretaveny.visible = !stav.pojistka;
		zarovky.forEach((z, i) => {
			const [x, zz] = z.misto, e = z.venku, I = deje['I' + (i + 1)], cil = (I / 200) ** 2, vidim = i === 0 || DVE(varianta); // jas podle výkonu
			z.jas += (cil - z.jas) * (1 - Math.exp(-dt / 0.1)); if (Math.abs(z.jas - cil) < 0.01 || !slozeno(s)) z.jas = cil; else hybe = true;
			z.cela.position.set(x, 0, zz); z.bank.position.y = (Math.min(1, e / 0.6) * 0.45 + Math.max(0, (e - 0.6) / 0.4) * (ZDVIH - 0.45)) * (1 - s.rozlozeni); z.bank.rotation.y = Math.min(1, e / 0.6) * 2 * TAU;
			for (const { o, sila } of z.zare) { o.visible = vidim && z.jas > 0.01; o.material.opacity = sila * Math.sqrt(z.jas) * (s.krok === 2 ? 0.3 : 1); // zblízka musí být vidět vlákno a šipky
				 o.position.set(x, 1.83 + z.bank.position.y, zz); }
			if (z.jas > 0.01) { z.vlakno.emissive.set('#ffd43b'); z.vlakno.emissiveIntensity = 0.4 + 1.6 * z.jas; } else { z.vlakno.emissive.set('#ff7a00'); z.vlakno.emissiveIntensity = s.vybrane.includes(i ? 'zarovka2' : 'zarovka') ? 0.2 : 0; }
		});
		for (const [p, hodnota] of [[amper, deje.I], [volt, deje.U1]]) { const cil = varianta === 'meridla' ? hodnota : 0; p.ukazuje += (cil - p.ukazuje) * (1 - Math.exp(-dt / 0.12)); if (Math.abs(p.ukazuje - cil) < p.max * 0.002) p.ukazuje = cil; else hybe = true; p.rucka.rotation.z = 0.9 - (1.8 * p.ukazuje) / p.max; }
		// zahřátí při zkratu
		for (const [m, sila, id] of [[mDrat, 0.55, 'vodice'], [mZkrat, 0.55, 'zkrat'], [dratek, 2.6, 'pojistka']]) { if (stav.teplo > 0) { m.emissive.copy(ZAR); m.emissiveIntensity = sila * stav.teplo; } else { m.emissive.set('#ff7a00'); m.emissiveIntensity = s.vybrane.includes(id) ? 0.2 : 0; } }
		for (const m of pruhledne) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.opacity = 0.26; m.depthWrite = false; }
		if (s.krok >= 0) for (const [id, m] of materialy) if (!s.vybrane.includes(id)) m.color.copy(m.userData.barva).lerp(SEDA, 0.22); // v krocích jen mírně zešednou
		kresliSipky(s);
		model.ted = { ...deje, ...stav, venku: zarovky.map((z) => z.venku), jas: zarovky.map((z) => z.jas), ukazuje: [amper.ukazuje, volt.ukazuje] }; // pro zkoušky
		const p = JSON.stringify({ ...ovladace.stav(), teplo: 0 }); if (p !== podpis) { podpis = p; ovladace.panel?.(); }
		return hybe;
	};
}

/** Tlačítka pod modelem: vyšroubovat žárovku, vyměnit přepálenou pojistku. */
function pripoj({ koren, scena, karta }) {
	probuzeni = pamet; pamet = null;
	const s = scena.stav, sloz = () => { if (s.rozlozeniCil > 0) scena.rozloz(0); }, zrus = () => { if (s.krok >= 0) scena.vyber(null); };
	koren.addEventListener('click', (e) => { // rozložený obvod se před zavřením spínače a šroubováním žárovky složí
		const b = e.target.closest('button'); if (!b) return;
		if (b.dataset.varianta && b.dataset.varianta !== s.varianta) { scena.vyber(null); scena.chod(false); } // jiné zapojení začíná s otevřeným spínačem
		if (['sloz', 'rozloz'].includes(b.dataset.akce)) zrus();
		if ((b.dataset.akce === 'chod' && !s.bezi) || ['0', '1'].includes(b.dataset.so)) sloz();
	}, true);
	koren.querySelector('.m3-posuv input').addEventListener('input', zrus, true);
	const tl = (x) => koren.querySelector(`[data-so="${x}"]`), pozor = koren.querySelector('.so-pozor');
	ovladace.panel = () => {
		const { varianta, venku, pojistka } = ovladace.stav(), dve = DVE(varianta);
		koren.querySelector('.so-panel').hidden = varianta === 'meridla'; pozor.hidden = varianta !== 'zkrat'; koren.querySelector('.m3-hlavni').classList.toggle('so-zkrat', varianta === 'zkrat'); tl('pojistka').hidden = pojistka;
		[0, 1].forEach((i) => { const b = tl(i); b.hidden = !JDE_VYSROUBOVAT(varianta) || (i === 1 && !dve); b.textContent = (venku[i] ? 'Zašroubovat ' : 'Vyšroubovat ') + (dve ? ['levou', 'pravou'][i] : 'žárovku'); });
	};
	koren.addEventListener('click', (e) => { const co = e.target.closest('[data-so]')?.dataset.so; if (co === undefined) return; if (co === 'pojistka') ovladace.novaPojistka(); else ovladace.sroubuj(Number(co)); karta(); });
	ovladace.panel();
}

const CELE = [[-5, 0, -3.3], [5, 2.75, 3.1]];
export const model = {
	...popis, rychlost: 1, otacekNaCyklus: 1, postav, pripoj,
	uklid() { pamet = probuzeni ?? ovladace.stav(); }, // probuzeni: usnul dřív, než se stihl překreslit
	zaber() { const k = ted?.krok; return k === 2 ? [[-0.1, -0.1, -2.2], [2.1, 2.75, -1]] : R.zaber(ted?.varianta ?? popis.vychoziVarianta, ted?.rozlozeni ?? 0, CELE, platno?.clientWidth < 500); },
	get pohled() { const p = ted?.krok === 2 ? [8, 14] : popis.pohled.slozeny; return { slozeny: p, rozlozeny: popis.pohled.rozlozeny }; },
};
