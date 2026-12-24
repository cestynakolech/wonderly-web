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
	let text = null, varianta = null;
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
		if (posuv) if (document.activeElement !== posuv || st.krok >= 0) posuv.value = Math.round(st.rozlozeniCil * 100);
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
	platno.parentElement.addEventListener('wheel', (e) => { if (performance.now() - posun < 350) e.stopPropagation(); }, { capture: true, passive: true });

	koren.addEventListener('m3-zmena', karta);
	model.pripoj?.({ koren, scena, karta }); // vlastní ovládání modelu (tažení dílu, volby)
	karta();
	koren.__m3 = scena; // pro zkoušky
	if (model.samoSpustit && !omezeny) scena.chod(true);
	return scena;
}
