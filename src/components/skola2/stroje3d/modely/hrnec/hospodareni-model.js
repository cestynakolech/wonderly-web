// Kudy odchází teplo z hrnce: stavba 3D dílů a pohyb značek. Rozměry a průběh ohřevu jsou v hospodareni-vypocet.js.
import { InstancedMesh, SphereGeometry, TorusGeometry, CircleGeometry, CylinderGeometry, ConeGeometry, TubeGeometry, CatmullRomCurve3, BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, Vector2, Vector3, ShapeUtils, Color, Object3D } from 'three';
import { TAU, rotacni } from '../../jadro/tvary.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cesta, DIRA } from './fyzika.js';
import * as F from './hospodareni-vypocet.js';
import { popis } from './hospodareni-popis.js';

const OKRAJE = [[[-3.3, -0.4, -2], [3.3, 4.25, 2.5]], [[-3.4, -2.6, -2.2], [7.9, 5.3, 2.2]], [[-3.4, -2.6, -2.2], [3.4, 5.3, 2.2]]]; // záběr: složený, rozložený s poklicí, rozložený bez ní
const REZ = '#aab3bc';
const slozeny = (s) => s.rozlozeni < 0.02;

/** Rovná plocha profilu pod daným úhlem. */
function plocha(profil, u) {
	const b = profil.map(([x, r]) => new Vector2(x, r)), g = new BufferGeometry();
	g.setAttribute('position', new Float32BufferAttribute(b.flatMap((p) => [p.x, p.y * Math.cos(u), p.y * Math.sin(u)]), 3));
	g.setIndex(ShapeUtils.triangulateShape(b, []).flat()); g.computeVertexNormals();
	return g;
}
/** Šipka dlouhá 1, míří nahoru, střed v počátku. */
const sipka = () => mergeGeometries([new CylinderGeometry(0.11, 0.11, 0.55, 10).translate(0, -0.22, 0), new ConeGeometry(0.29, 0.5, 14).translate(0, 0.25, 0)]);
/** Vlnka se šipkou, míří doprava. */
const vlnka = () => mergeGeometries([new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => new Vector3(-0.5 + (i / 24) * 0.75, 0.13 * Math.sin((i / 24) * 4 * Math.PI), 0))), 48, 0.05, 6).toNonIndexed(), new ConeGeometry(0.17, 0.3, 12).rotateZ(-Math.PI / 2).translate(0.38, 0, 0).toNonIndexed()]);

export function vytvor() {
	let ukaz = null, scena = null, rozlozeni = 0, varianta = null, ted = F.prubeh('bez', 0), t = 0;
	function postav(n) {
		const stoj = {}; // svislé skupiny dílů: osa rotačních těles (x) míří nahoru
		for (const d of popis.dily) { const g = n.skupina(d.id); stoj[d.id] = n.skupina(d.id, { v: g }); stoj[d.id].rotation.z = Math.PI / 2; stoj[d.id].userData.posuv = g; }
		const cele = (id, profil, m, v = stoj[id]) => n.rotacni(id, profil, m, { v, rez: true, dilku: 96 });

		n.rotacni('plotynka', F.P.deska, n.material('plotynka', '#343a40', { kov: 0.2, drsnost: 0.3 }), { v: stoj.plotynka });
		const zhave = n.material('plotynka', '#5c5f66', { kov: 0.1, drsnost: 0.6 });
		n.rotacni('plotynka', F.P.plotna, zhave, { v: stoj.plotynka });
		const STUDENA = new Color('#5c5f66'), HORKA = new Color('#ff3b14'), SEDA = new Color('#ccd2d8');

		const kov = n.material('hrnec', '#c3cad1', { kov: 0.7, drsnost: 0.34 }), plast = { kov: 0.1, drsnost: 0.55 };
		cele('hrnec', F.P.hrnec, kov); cele('hrnec', F.P.lem, kov);
		stoj.hrnec.traverse((x) => { if (x.material && x.material !== kov) { x.material.color.set(REZ); x.material.userData.barva.set(REZ); } }); // světlý řez, aby na něm byly vidět šipky tepla
		const ucho = n.material('hrnec', '#495057', plast), uchoRez = n.material('hrnec', REZ, { kov: 0, drsnost: 0.75, oboustranny: true });
		for (const s of [-1, 1]) for (const predni of [true, false]) { // ucho ze dvou půlek, dělí je rovina řezu
			const g = new TorusGeometry(0.42, 0.085, 12, 24, Math.PI / 2).rotateX(Math.PI / 2).rotateY((predni ? (s > 0 ? 0 : -1) : (s > 0 ? 1 : 2)) * (Math.PI / 2)).translate(s * 2.1, 1.75, 0);
			n.pridej('hrnec', g, ucho, { predni }); n.pridej('hrnec', new CircleGeometry(0.085, 16).translate(s * 2.52, 1.75, 0), uchoRez, { predni });
		}

		const modra = n.material('voda', '#4dabf7', { kov: 0, drsnost: 0.2, oboustranny: true }); // průhledná, aby bylo vidět dovnitř
		for (const [a, b, predni] of [[Math.PI, TAU, false], [0, Math.PI, true]]) {
			n.pridej('voda', rotacni(F.P.voda, a, b, 96), modra, { v: stoj.voda, predni });
			for (const u of [a, b]) n.pridej('voda', plocha(F.P.voda, u), modra, { v: stoj.voda, predni });
		}

		const zelena = n.material('poklice', '#63a088', { kov: 0.45, drsnost: 0.4 }), [vnitrek, pas, kraj] = F.P.poklice, zad = F.OTVOR_UHEL;
		cele('poklice', vnitrek, zelena); cele('poklice', kraj, zelena);
		n.rotacni('poklice', pas, zelena, { v: stoj.poklice, od: Math.PI, do: zad - DIRA.pul, dilku: 96 }); n.rotacni('poklice', pas, zelena, { v: stoj.poklice, od: zad + DIRA.pul, do: TAU, dilku: 96 }); // otvor je vzadu vlevo, vedle úchytu
		n.rotacni('poklice', pas, zelena, { v: stoj.poklice, od: 0, do: Math.PI, dilku: 96, predni: true });
		cele('poklice', F.P.knoflik, n.material('poklice', '#343a40', plast));

		// značky děje
		const TEPLA = new Color('#e8590c'), CHLADNA = new Color('#1864ab'), barva = new Color(), o = new Object3D();
		const mnoho = (jm, pocet, g, m) => { const x = n.efekt(new InstancedMesh(g, m, pocet)); x.name = jm; x.frustumCulled = false; x.renderOrder = 2; return x; };
		const svit = (b) => new MeshStandardMaterial({ color: b, emissive: b, emissiveIntensity: 0.35, roughness: 0.6 }), tvar = sipka();
		const Z = {
			vedeni: mnoho('vedeni', F.VEDENI, tvar, svit('#e8590c')), voda: mnoho('proudeni', F.VODNICH, tvar, new MeshBasicMaterial({ color: '#ffffff' })),
			nad: mnoho('nad', F.NAD, tvar, svit('#e8590c')), otvor: mnoho('otvor', 3, tvar, svit('#e8590c')),
			zareni: mnoho('zareni', F.ZARENI, vlnka(), svit('#c2255c')), para: mnoho('para', F.PAR, new SphereGeometry(1, 6, 5), new MeshBasicMaterial({ color: '#1864ab' })),
			bubliny: mnoho('bubliny', F.BUBLIN, new SphereGeometry(1, 12, 8), new MeshStandardMaterial({ color: '#ffffff', emissive: '#9fd3ff', emissiveIntensity: 0.25, roughness: 0.25 })),
		};
		Z.voda.setColorAt(0, TEPLA);
		const dej = (sit, k, b, vel, natoc = 0) => { o.position.set(b.x, b.y, b.z); o.rotation.set(0, 0, natoc); o.scale.setScalar(Math.max(1e-5, vel)); o.updateMatrix(); sit.setMatrixAt(k, o.matrix); };

		const bezi = (s) => slozeny(s) && (s.vykon > 0 || (s.omezeny && s.krok >= 0)); // cedulky o ději jen když děj běží
		const krok = (i) => (s) => bezi(s) && s.krok === i, NAHORE = [0, 4.25, 0];
		n.popisek('dno vede teplo do vody', NAHORE, '#c2410c', krok(0));
		n.popisek('teplejší voda stoupá, chladnější klesá', NAHORE, '#2b2a26', krok(1));
		n.popisek('do kuchyně odchází hodně tepla', NAHORE, '#c2410c', (s) => bezi(s) && s.varianta === 'bez' && ted.teplota > 45 && (s.krok < 0 || s.krok === 2));
		n.popisek('do kuchyně odchází méně tepla', NAHORE, '#c2410c', (s) => bezi(s) && s.varianta === 'poklice' && ted.teplota > 45 && s.krok < 5);
		n.popisek('záření jde vedle hrnce', NAHORE, '#a61e4d', krok(5));

		let cas = 0, minule = 0, kr = -1, odKroku = 0;
		return function obnov(s) {
			const dt = Math.max(0, s.cas - minule); minule = s.cas; rozlozeni = s.rozlozeni;
			if (s.varianta !== varianta) { varianta = s.varianta; t = 0; } // jiný hrnec = pokus od začátku se studenou vodou
			const v = s.varianta, K = F.KROKY[s.krok];
			if (s.rozlozeniCil > 0) { s.bezi = false; s.vykon = 0; }
			if (!slozeny(s)) t = 0; // rozkládá se jen studený hrnec
			else if (K) {
				if (s.krok !== kr) odKroku = 0; else odKroku += dt;
				t = s.omezeny ? K.do : Math.min(K.do, K.od + ((K.do - K.od) * odKroku) / K.trva);
			} else t = (t + dt) % F.konec(v);
			kr = slozeny(s) ? s.krok : -1; cas += dt;
			ted = F.prubeh(v, t);

			for (const d of popis.dily) { // cesta při rozložení; jádro samo posouvá díl rovně, tady je rozdíl
				if (d.id === 'plotynka' || d.id === 'hrnec') continue;
				const [x, y] = cesta(d.id, d.rozlozeni, s.rozlozeni);
				stoj[d.id].userData.posuv.position.set(x - d.rozlozeni[0] * s.rozlozeni, y - d.rozlozeni[1] * s.rozlozeni, 0);
			}
			zhave.color.copy(STUDENA).lerp(HORKA, ted.hreje); if (s.vybrane.length && !s.vybrane.includes('plotynka') && s.rozlozeni < 0.5) zhave.color.lerp(SEDA, 0.25);
			modra.transparent = true; modra.opacity = 0.34 + 0.55 * Math.min(1, s.rozlozeni * 2); modra.depthWrite = s.rozlozeni > 0.5;

			const vidi = (co) => slozeny(s) && t > 0 && (!K || K.ukaz.includes(co)), skryt = (b, r) => (s.rez && b.z > -r ? 0 : 1); // v řezu zůstává jen zadní půlka
			Z.vedeni.visible = vidi('vedeni'); Z.voda.visible = vidi('voda'); Z.zareni.visible = vidi('zareni');
			Z.nad.visible = Z.para.visible = vidi('nad'); Z.otvor.visible = vidi('nad') && v === 'poklice'; Z.bubliny.visible = slozeny(s);
			for (let k = 0; k < F.VEDENI; k++) { const b = F.vedeni(k, cas); dej(Z.vedeni, k, b, 0.4 * b.vel * ted.hreje); }
			for (let k = 0; k < F.VODNICH; k++) { const b = F.voda(k, cas); dej(Z.voda, k, b, 0.3 * ted.hreje * F.najezd(ted.teplota, 20, 28) * (1 - ted.var), -b.smer); Z.voda.setColorAt(k, barva.copy(CHLADNA).lerp(TEPLA, b.teple)); }
			const kolik = ted.unik * F.NAD, ohrate = F.najezd(ted.teplota, 28, 45); // méně šipek = méně tepla
			for (let k = 0; k < F.NAD; k++) { const b = F.nad(v, k, cas); dej(Z.nad, k, b, (v === 'bez' ? 0.42 * Math.min(1, Math.max(0, kolik - k)) : 0.24 * ohrate) * b.vel, -b.smer); }
			for (let k = 0; k < 3; k++) { const b = F.otvorem(k, cas); dej(Z.otvor, k, b, 0.24 * b.vel * Math.min(1, Math.max(0, kolik - k))); }
			for (let k = 0; k < F.PAR; k++) { const b = F.para(v, k, cas); dej(Z.para, k, b, 0.03 * b.vel * Math.min(1, Math.max(0, ted.para * F.PAR - k)) * skryt(b, 0)); }
			for (let k = 0; k < F.ZARENI; k++) { const b = F.zareni(k, cas); dej(Z.zareni, k, b, 0.62 * b.vel * ted.hreje, b.strana > 0 ? 0.3 : Math.PI - 0.3); }
			for (let k = 0; k < F.BUBLIN; k++) { const b = F.bublina(k, cas, ted.var); dej(Z.bubliny, k, b, b.r * skryt(b, b.r)); }
			for (const x of Object.values(Z)) x.instanceMatrix.needsUpdate = true; Z.voda.instanceColor.needsUpdate = true;

			if (!ukaz) return;
			ukaz.teplota.style.width = F.naTeplote(ted.teplota) + '%'; ukaz.energie.style.width = F.naEnergii(ted.energie) + '%';
			const stojiCas = K && t >= K.do && ted.zapnuto && ted.var === 0 && s.vykon > 0;
			const veta = !slozeny(s) ? 'Rozkládáme studený hrnec, plotýnka je vypnutá.' : t === 0 ? 'Plotýnka je vypnutá, voda je studená.'
				: !bezi(s) ? 'Děj je zastavený.' : stojiCas ? 'Ohřev stojí, šipky dál ukazují cestu tepla.'
					: !ted.zapnuto ? 'Plotýnka je vypnutá, energie už nepřibývá.' : ted.teplota >= F.VAR ? 'Voda vře, teplota se už nemění.' : 'Plotýnka hřeje, voda se ohřívá.';
			if (ukaz.stav.textContent !== veta) ukaz.stav.textContent = veta;
		};
	}
	return {
		...popis, rychlost: 0.4, postav,
		zaber() { const e = rozlozeni * rozlozeni * (3 - 2 * rozlozeni), [a, r, bez] = OKRAJE, b = varianta === 'bez' ? bez : r; return a.map((q, i) => q.map((x, j) => x + (b[i][j] - x) * e)); },
		pripoj({ koren, scena: sc }) {
			scena = sc; const q = (x) => koren.querySelector(`[data-ht="${x}"]`); ukaz = { teplota: q('teplota'), energie: q('energie'), stav: q('stav') }; scena.budik();
			koren.addEventListener('click', (e) => { // dřív než tlačítko zpracuje jádro
				const s = scena.stav, b = e.target.closest('[data-varianta],[data-akce="chod"]'); if (!b) return;
				if (b.dataset.akce) { if (s.bezi) return; if (s.rozlozeniCil > 0) scena.rozloz(0); } else if (b.dataset.varianta === s.varianta) return;
				if (s.krok >= 0) scena.vyber(null); // Spustit po kroku = celý pokus dál; jiný hrnec krok zruší
			}, true);
		},
		get ted() { return { t, ...ted }; },
	};
}
export const model = vytvor();
