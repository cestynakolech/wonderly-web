// Tažení dílu prstem nebo myší. Prázdné místo dál otáčí pohled; svislý tah prstem mimo díl posouvá stránku.
import { Raycaster, Vector2, Vector3, Plane } from 'three';

/** co = { [id dílu]: { rovina?: () => Plane, smi?: () => bool, zacni(bod), tahni(bod), pust?() } }; bez roviny se táhne po ose x. */
export function pripojTazeni({ koren, scena, karta }, co) {
	const platno = koren.querySelector('canvas'), obal = platno.parentElement, paprsek = new Raycaster(), m = new Vector2(), b = new Vector3(), osaX = new Vector3();
	let t = null, predavam = false;
	const prsty = new Set(); // dotyky právě položené na plátně
	const misto = (e) => { const r = platno.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
	const bod = (e, c) => {
		const [x, y, w, h] = misto(e); m.set((x / w) * 2 - 1, 1 - (y / h) * 2); paprsek.setFromCamera(m, scena.kamera);
		if (c.rovina) return paprsek.ray.intersectPlane(c.rovina(), b) ? b.clone() : null;
		const { origin: o, direction: d } = paprsek.ray, k = 1 - d.x * d.x; // nejbližší bod osy x k paprsku
		return k < 0.03 ? null : osaX.set((o.x - d.x * d.dot(o)) / k, 0, 0).clone();
	};
	obal.addEventListener('pointerdown', (e) => {
		if (e.target !== platno || predavam) return;
		const dalsi = prsty.size > 0; if (e.pointerType === 'touch') prsty.add(e.pointerId);
		if (t?.hnul) { e.stopPropagation(); return; } // druhý prst při tažení nic nedělá
		if (t) { // druhý prst dřív, než se začalo táhnout = přiblížení: první prst dostane dodatečně jádro
			const { prvni } = t; t = null; predavam = true; const u = new PointerEvent('pointerdown', prvni); for (const k of ['pageX', 'pageY']) Object.defineProperty(u, k, { value: prvni[k] }); platno.dispatchEvent(u); predavam = false; return;
		}
		if (dalsi) return; // druhý prst nikdy nechytá díl, patří přiblížení
		if (e.button !== 0 || scena.stav.rozlozeni > 0.02) return;
		const [x, y] = misto(e), id = scena.dilNa(x, y), c = co[id], p = c && (c.smi?.() ?? true) && bod(e, c);
		if (!p) return;
		e.stopPropagation();
		t = { id, c, prst: e.pointerId, x: e.clientX, y: e.clientY, cas: e.timeStamp, dotyk: e.pointerType !== 'mouse', hnul: false, start: p, prvni: { pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary, clientX: e.clientX, clientY: e.clientY, pageX: e.pageX, pageY: e.pageY, button: 0, buttons: 1, bubbles: true, cancelable: true } };
		platno.setPointerCapture(e.pointerId);
	}, true);
	obal.addEventListener('pointermove', (e) => {
		if (!t || e.pointerId !== t.prst) return;
		e.stopPropagation();
		if (!t.hnul) { const dx = Math.abs(e.clientX - t.x), dy = Math.abs(e.clientY - t.y); if (Math.hypot(dx, dy) < (t.dotyk ? 6 : 3) || (t.dotyk && dy > dx)) return; /* svisle = posun stránky, převezme ho prohlížeč */ t.hnul = true; t.c.zacni(t.start); }
		const p = bod(e, t.c); if (p) { t.c.tahni(p); scena.budik(); }
	}, true);
	const konec = (e) => {
		prsty.delete(e.pointerId);
		if (!t || e.pointerId !== t.prst) return;
		e.stopPropagation(); const q = t; t = null;
		if (q.hnul) q.c.pust?.(); else if (e.type === 'pointerup' && e.timeStamp - q.cas < 600) { scena.vyber(q.id); karta(); } // krátké klepnutí = výběr dílu
		scena.budik();
	};
	obal.addEventListener('pointerup', konec, true); obal.addEventListener('pointercancel', konec, true);
	// Posouvání stránky hlídá jádro (touch-action: pan-y): svislý tah patří stránce, i když začne na magnetu.
	return () => t?.hnul ? t.id : null;
}

/** Přepínače v panelu: skupina data-volba, tlačítka data-hodnota. Vrací funkci, která srovná stisknuté tlačítko se stavem. */
export function pripojVolby(koren, st, zmena) {
	const tl = [...koren.querySelectorAll('[data-volba]')];
	const srovnej = () => { for (const b of tl) { const a = String(String(st[b.dataset.volba]) === b.dataset.hodnota); if (b.getAttribute('aria-pressed') !== a) b.setAttribute('aria-pressed', a); } };
	koren.addEventListener('click', (e) => { const b = e.target.closest('[data-volba]'); if (!b) return; const h = b.dataset.hodnota; zmena(b.dataset.volba, h === 'true' ? true : h === 'false' ? false : isNaN(h) ? h : Number(h)); srovnej(); });
	srovnej();
	return srovnej;
}
