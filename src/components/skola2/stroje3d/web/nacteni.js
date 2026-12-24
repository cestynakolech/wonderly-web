// Zapíná a vypíná model na stránce webu: knihovna se stáhne, až když je model blízko záběru,
// a když žák odjede jinam, uvolní se paměť grafiky i modelu.
// S jádrem mluví jen přes: spust(koren, model) → rozhraní scény nebo null; zrus(), stav, varianta, rychlost, chod, rez, proud, rozloz.
// Díky tomu jde složka jadro/ vyměnit prostou kopií.

const BLIZKO = '400px'; // o kolik dřív, než je model vidět, se začne načítat
const UVOLNIT_PO = 8000; // ms mimo záběr

/** Zkouška WebGL, dokud ještě není stažená knihovna. */
function umiWebgl() {
	const gl = document.createElement('canvas').getContext('webgl2');
	gl?.getExtension('WEBGL_lose_context')?.loseContext();
	return Boolean(gl);
}

/**
 * Spustí `f` a všem posluchačům, které přitom přidá, dá `signal`. Jádro si je samo neodpojuje
 * (posluchač posunu stránky by držel celý model v paměti); takhle zmizí naráz.
 */
function sPosluchaci(signal, f) {
	const puvodni = EventTarget.prototype.addEventListener;
	EventTarget.prototype.addEventListener = function (typ, co, volby) {
		return puvodni.call(this, typ, co, { signal, ...(typeof volby === 'object' ? volby : { capture: Boolean(volby) }) });
	};
	try { return f(); } finally { EventTarget.prototype.addEventListener = puvodni; }
}

export function pripoj(koren, nactiOvladani, nactiModel) {
	const $ = (v) => koren.querySelector(v), hlavni = $('.m3-hlavni');
	const ukaz = (model) => { hlavni.hidden = $('.m3-uvod').hidden = !model; $('.m3-nahrada').hidden = model; if (!model) koren.dataset.nahrada = 'ano'; };
	if (!umiWebgl()) return ukaz(false);
	ukaz(true); // rám má hned konečnou výšku, stránka při načtení neposkočí
	const cekam = Object.assign(document.createElement('p'), { className: 'm3-cekam', textContent: 'Model se načítá…' });
	$('.m3-scena').append(cekam);
	for (const [v, text] of [['.m3-nazev', 'Klepni na díl'], ['.m3-veta', 'Klepni přímo do modelu, nebo na název v seznamu.']]) $(v).textContent ||= text; // než ho přepíše jádro
	hlavni.inert = true;

	let blizko = false, nacita = false, casovac = 0, scena = null, konec, nastaveno;
	async function zapni() {
		if (scena || nacita) return;
		nacita = true;
		try {
			const [{ spust }, model] = await Promise.all([nactiOvladani(), nactiModel()]);
			if (!blizko) return;
			konec = new AbortController();
			scena = sPosluchaci(konec.signal, () => spust(koren, model));
			if (!scena) return pozor.disconnect(); // jádro samo ukázalo náhradní obrázek
			hlavni.inert = false;
			cekam.hidden = true;
			koren.dataset.stav = 'bezi';
			if (nastaveno) for (const [co, hodnota] of nastaveno) scena[co]?.(hodnota);
		} catch (e) {
			console.error('3D model se nenačetl:', e);
			pozor.disconnect();
			ukaz(false);
		} finally { nacita = false; }
	}
	function vypni() {
		if (!scena) return;
		const s = scena.stav, renderer = scena.renderer, platno = $('canvas');
		nastaveno = [['varianta', s.varianta], ['rychlost', s.rychlost], ['proud', s.proud], ['rozloz', s.rozlozeniCil], ['rez', s.rez], ['chod', s.bezi]]; // vybraný díl a krok se nepamatují
		konec.abort();
		scena.zrus();
		if (renderer && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
		platno.replaceWith(platno.cloneNode(false)); // na použitém plátně už nový obraz vytvořit nejde
		delete koren.__m3;
		scena = konec = null;
		hlavni.inert = true;
		cekam.hidden = false;
		koren.dataset.stav = 'spi';
	}
	const pozor = new IntersectionObserver((z) => {
		blizko = z[z.length - 1].isIntersecting;
		clearTimeout(casovac);
		if (blizko) zapni(); else casovac = setTimeout(vypni, UVOLNIT_PO);
	}, { rootMargin: BLIZKO });
	pozor.observe(koren);
}
