// Propojení tlačítek, posuvníku, klávesnice a doteku se scénou. Společné všem strojům.
import { vytvorScenu } from './scena.js';
import { VYZVA, CHOD } from './sablona.js';

export function spust(koren, model) {
	const $ = (v) => koren.querySelector(v), $$ = (v) => [...koren.querySelectorAll(v)];
	const hlavni = $('.m3-hlavni'), nahrada = $('.m3-nahrada'), platno = $('canvas'), posuv = $('.m3-posuv input');
	const akce = (a) => $(`[data-akce="${a}"]`), stisk = (el, b) => { if (el && el.getAttribute('aria-pressed') !== String(b)) el.setAttribute('aria-pressed', String(b)); };
	const omezeny = matchMedia('(prefers-reduced-motion: reduce)').matches;

	hlavni.hidden = false; $('.m3-uvod').hidden = false; nahrada.hidden = true;
	let scena;
	try {
		// vlastní zkouška WebGL, aby knihovna zbytečně nepsala chyby do konzole
		const zk = document.createElement('canvas').getContext('webgl2');
		if (!zk) throw new Error('bez WebGL');
		zk.getExtension('WEBGL_lose_context')?.loseContext();
		scena = vytvorScenu(platno, model, { omezeny, naZmenu: prekresli });
	} catch (e) {
		hlavni.hidden = true; $('.m3-uvod').hidden = true; nahrada.hidden = false; koren.dataset.nahrada = 'ano';
		return null;
	}
	const s = scena.stav, vyzva = model.vyzva ?? VYZVA, chodText = model.textChodu ?? CHOD;

	function karta() {
		const k = scena.krokTed(s.krok), z = model.dily.find((x) => x.id === s.vybrane[0]), d = z && scena.dil(z);
		$('.m3-nazev').innerHTML = k ? `${s.krok + 1}. ${k.nazev}` : d ? `${d.nazev} <small>${d.pohyb}</small>` : vyzva[0];
		$('.m3-veta').textContent = k ? k.veta : d ? d.veta : vyzva[1];
		for (const b of $$('[data-dil]')) stisk(b, s.vybrane.includes(b.dataset.dil));
		for (const b of $$('[data-krok]')) stisk(b, Number(b.dataset.krok) === s.krok);
		prekresli(s, -1);
	}
	let text = null, varianta = null, dotek = null; // dotek = prst leží na posuvníku a ještě není jasné, jestli neposouvá stránku
	function prekresli(st, ted) {
		if (!scena) return;
		const t = chodText[st.bezi ? 1 : 0];
		if (t !== text) { text = t; akce('chod').textContent = t; }
		stisk(akce('chod'), st.bezi); stisk(akce('rez'), st.rez);
		const jde = model.proudJde?.(st) ?? true; // není-li co ukázat, tlačítko nesvítí a nejde stisknout
		if (akce('proud')) { stisk(akce('proud'), st.proud && jde); akce('proud').disabled = !jde; }
		for (const b of $$('[data-rychlost]')) stisk(b, Number(b.dataset.rychlost) === st.rychlost);
		if (st.varianta !== varianta) {
			varianta = st.varianta;
			for (const b of $$('[data-varianta]')) stisk(b, b.dataset.varianta === varianta);
			for (const x of model.dily) { const b = $(`[data-dil="${x.id}"]`); b.hidden = !scena.videt(x); b.lastChild.textContent = scena.dil(x).nazev; }
		}
		if (posuv && !dotek) if (document.activeElement !== posuv || st.krok >= 0) posuv.value = Math.round(st.rozlozeniCil * 100);
		for (const b of $$('[data-krok]')) b.classList.toggle('m3-ted', st.vykon > 0 && Number(b.dataset.krok) === ted);
	}

	const co = {
		chod: () => { if (!s.bezi && model.chodRusiKrok && scena.krokTed(s.krok)?.faze) scena.vyber(null); scena.chod(!s.bezi); }, rez: () => scena.rez(!s.rez), proud: () => scena.proud(!s.proud),
		sloz: () => scena.rozloz(0), rozloz: () => scena.rozloz(1), vychozi: () => scena.vychozi(),
		bliz: () => scena.priblizit(0.8), dal: () => scena.priblizit(1.25), dalsi: () => scena.krok((s.krok + 1) % model.kroky.length),
	};
	koren.addEventListener('click', (e) => {
		const b = e.target.closest('button');
		if (!b) return;
		if (b.dataset.akce) co[b.dataset.akce]();
		else if (b.dataset.dil) scena.vyber(b.getAttribute('aria-pressed') === 'true' && s.krok < 0 ? null : b.dataset.dil);
		else if (b.dataset.krok) scena.krok(Number(b.dataset.krok));
		else if (b.dataset.varianta) scena.varianta(b.dataset.varianta);
		else if (b.dataset.rychlost) scena.rychlost(Number(b.dataset.rychlost));
		karta();
		// telefon: když model není celý vidět, vrať se k němu, ať je vidět, co se změnilo
		const r = platno.getBoundingClientRect();
		if (!platno.contains(e.target) && (r.top < 0 || r.bottom > innerHeight)) platno.parentElement.scrollIntoView({ block: 'start', behavior: omezeny ? 'auto' : 'smooth' });
	});
	posuv?.addEventListener('input', () => { scena.rozloz(posuv.value / 100); karta(); });

	// Prst na kterémkoli posuvníku (i v panelu modelu): hodnota platí až při tahu do stran nebo po zvednutí prstu.
	// Svislý tah patří stránce: prohlížeč pošle pointercancel a posuvník se vrátí, model o ničem neví.
	const jePosuvnik = (e) => e.target.type === 'range';
	koren.addEventListener('pointerdown', (e) => { if (jePosuvnik(e) && e.pointerType !== 'mouse') dotek = { el: e.target, x: e.clientX, y: e.clientY, puvodni: e.target.value, ceka: null }; }, true);
	koren.addEventListener('input', (e) => { if (e.target === dotek?.el) { dotek.ceka = e.target.value; e.stopImmediatePropagation(); } }, true);
	const pouzij = () => { const d = dotek; dotek = null; if (d?.ceka == null) return; d.el.value = d.ceka; d.el.dispatchEvent(new Event('input', { bubbles: true })); };
	koren.addEventListener('pointermove', (e) => { if (e.target === dotek?.el && Math.abs(e.clientX - dotek.x) > Math.max(8, Math.abs(e.clientY - dotek.y))) pouzij(); }, true);
	koren.addEventListener('pointerup', (e) => { if (jePosuvnik(e)) pouzij(); }, true);
	koren.addEventListener('pointercancel', (e) => { if (e.target === dotek?.el) { dotek.el.value = dotek.puvodni; dotek = null; } }, true);

	// klepnutí na díl = krátký dotek bez tažení a bez druhého prstu
	let dole = null, prstu = 0;
	platno.addEventListener('pointerdown', (e) => { prstu++; dole = prstu === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; });
	platno.addEventListener('pointercancel', () => { prstu = Math.max(0, prstu - 1); dole = null; });
	platno.addEventListener('pointerup', (e) => {
		prstu = Math.max(0, prstu - 1);
		if (!dole || Math.hypot(e.clientX - dole.x, e.clientY - dole.y) > (e.pointerType === 'mouse' ? 5 : 10) || e.timeStamp - dole.t > 600) return;
		const r = platno.getBoundingClientRect();
		scena.vyber(scena.dilNa(e.clientX - r.left, e.clientY - r.top));
		karta();
	});
	platno.addEventListener('keydown', (e) => {
		const k = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
		if (k) scena.otoc(...k); else if (e.key === '+') co.bliz(); else if (e.key === '-') co.dal(); else return;
		e.preventDefault();
	});
	// kdo jen projíždí stránku kolečkem, tomu se model nezačne přibližovat
	let posun = -1e9;
	addEventListener('scroll', () => { posun = performance.now(); }, { passive: true });
	// a na mezi přiblížení nebo oddálení patří kolečko zase stránce (s Ctrl ne, to by zvětšilo celou stránku)
	const naMezi = (e) => { const { ovl, kamera } = scena, d = kamera.position.distanceTo(ovl.target); return !e.ctrlKey && (e.deltaY > 0 ? d >= ovl.maxDistance * 0.999 : d <= ovl.minDistance * 1.001); };
	platno.parentElement.addEventListener('wheel', (e) => { if (performance.now() - posun < 350 || naMezi(e)) e.stopPropagation(); }, { capture: true, passive: true });

	koren.addEventListener('m3-zmena', karta);
	model.pripoj?.({ koren, scena, karta }); // vlastní ovládání modelu (tažení dílu, volby)
	karta();
	koren.__m3 = scena; // pro zkoušky
	if (model.samoSpustit && !omezeny) scena.chod(true);
	return scena;
}
