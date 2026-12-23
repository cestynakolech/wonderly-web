/**
 * Z řádkového zápisu vzorce („ρ = m : V", index podtržítkem) udělá:
 *  - strom (rozeber) — z něj se kreslí i zkouší v testech, že podoby vzorce sedí;
 *  - velký obrázek se zlomky a modrými šipkami k jednotkám (obrazVzorce);
 *  - zápis v řádku s dolními indexy (radekHtml).
 * Vzhled podle public/obrazky/…/hustota-obr-02.svg, který učitel schválil jako vzor.
 */
import type { Vzorec } from '../../data/vzorce';

export type Uzel =
	| { druh: 'znak'; text: string }
	| { druh: 'cislo'; text: string }
	| { druh: 'zavorka'; uvnitr: Uzel }
	| { druh: 'zlomek'; nahore: Uzel; dole: Uzel }
	/** Členy spojené znaménky; znamenka[i] stojí před cleny[i + 1]. */
	| { druh: 'rada'; cleny: Uzel[]; znamenka: string[] };

// Pořadí: p(celkový) · slovní veličina („větší síla") · značka s indexem, čárkou nebo mocninou · číslo · znaménko
const KUSY = /\s*(?:(\p{L}\([\p{L} ]+\)|\p{Ll}{4,}(?: \p{Ll}{3,})*|\p{L}+(?:_[\p{L}\d]+)?[′²³]?)|(\d+)|([=+−·:/()]))/uy;

/** Rozebere vzorec na strany rovnosti (řetěz „p = F₁ : S₁ = F₂ : S₂" má tři). */
export function rozeber(vzorec: string): Uzel[] {
	vzorec = vzorec.trim();
	const kusy: { typ: 'znak' | 'cislo' | 'op'; text: string }[] = [];
	KUSY.lastIndex = 0;
	while (KUSY.lastIndex < vzorec.length) {
		const od = KUSY.lastIndex;
		const m = KUSY.exec(vzorec);
		if (!m) throw new Error(`Vzorec „${vzorec}": nerozumím zápisu od „${vzorec.slice(od)}"`);
		kusy.push(m[1] ? { typ: 'znak', text: m[1] } : m[2] ? { typ: 'cislo', text: m[2] } : { typ: 'op', text: m[3] });
	}
	let i = 0;
	const jeOp = (...z: string[]) => kusy[i]?.typ === 'op' && z.includes(kusy[i].text);
	const cinitel = (): Uzel => {
		const k = kusy[i++];
		if (k?.typ === 'op' && k.text === '(') {
			const uvnitr = soucet();
			if (!jeOp(')')) throw new Error(`Vzorec „${vzorec}": chybí závorka`);
			i++;
			return { druh: 'zavorka', uvnitr };
		}
		if (!k || k.typ === 'op') throw new Error(`Vzorec „${vzorec}": chybí veličina`);
		return { druh: k.typ, text: k.text };
	};
	const soucin = (): Uzel => {
		let cleny = [cinitel()];
		const slozit = (): Uzel => (cleny.length > 1 ? { druh: 'rada', cleny, znamenka: cleny.slice(1).map(() => '·') } : cleny[0]);
		while (jeOp('·', ':', '/')) {
			if (kusy[i++].text === '·') cleny.push(cinitel());
			else cleny = [{ druh: 'zlomek', nahore: bezZavorky(slozit()), dole: bezZavorky(cinitel()) }];
		}
		return slozit();
	};
	const soucet = (): Uzel => {
		const cleny = [soucin()];
		const znamenka: string[] = [];
		while (jeOp('+', '−')) {
			znamenka.push(kusy[i++].text);
			cleny.push(soucin());
		}
		return cleny.length > 1 ? { druh: 'rada', cleny, znamenka } : cleny[0];
	};
	const strany = [soucet()];
	while (jeOp('=')) {
		i++;
		strany.push(soucet());
	}
	if (i < kusy.length) throw new Error(`Vzorec „${vzorec}": přebývá „${kusy[i].text}"`);
	return strany;
}

/** Ve zlomku závorku nahrazuje zlomková čára. */
const bezZavorky = (u: Uzel): Uzel => (u.druh === 'zavorka' ? u.uvnitr : u);

/** Mocnina patří k výpočtu, ne ke značce veličiny: c² → c. */
export const bezMocniny = (z: string) => z.replace(/[²³]$/, '');

export function znakyVeVzorci(vzorec: string): string[] {
	const vse: string[] = [];
	const projdi = (u: Uzel) => {
		if (u.druh === 'znak') vse.push(bezMocniny(u.text));
		else if (u.druh === 'zavorka') projdi(u.uvnitr);
		else if (u.druh === 'zlomek') { projdi(u.nahore); projdi(u.dole); }
		else if (u.druh === 'rada') u.cleny.forEach(projdi);
	};
	rozeber(vzorec).forEach(projdi);
	return [...new Set(vse)];
}

const maZlomek = (u: Uzel): boolean =>
	u.druh === 'zlomek' || (u.druh === 'zavorka' && maZlomek(u.uvnitr)) || (u.druh === 'rada' && u.cleny.some(maZlomek));
export const jeZlomkovy = (vzorec: string) => rozeber(vzorec).some(maZlomek);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Zápis v řádku: písmena kurzívou, index dolů. */
export function radekHtml(vzorec: string): string {
	return esc(vzorec)
		.replace(/_([\p{L}\d]+)/gu, '<sub>$1</sub>')
		.replace(/ ([·:/+−]) /g, '\u00a0$1 ');
}
/** Totéž prostým textem do aria-label (index bez podtržítka). */
export const radekText = (vzorec: string) => vzorec.replace(/_/g, '');

// ——— Velký obrázek ———
const PISMO = 84;
const BARVA = '#a85a12';
const MODRA = '#1864ab';
const JEDNOTKA_PISMO = 34;

// Šířky písma Helvetica/Arial v násobcích velikosti; stačí odhad, znaky se kreslí po jednom.
const SIRKY: [znaky: string, sirka: number][] = [
	["iljI ′", 0.27], ['tf()r·', 0.33], ['²³', 0.35], ['cskvxyz', 0.5], ['FTZLπ', 0.62], ['EPSVABKηλ', 0.67],
	['RCDHNUΩ', 0.73], ['GOQ°', 0.78], ['mwMW', 0.84],
];
const sirkaTextu = (text: string, velikost: number) =>
	[...text].reduce((s, z) => s + (SIRKY.find(([znaky]) => znaky.includes(z))?.[1] ?? 0.57), 0) * velikost;

type Cil = { znak: string; x: number; horni: number; dolni: number; pasmo: 'nahore' | 'dole' | 'radek' };
type Kresba = { w: number; nad: number; pod: number; kresli: (x: number, y: number, pasmo: Cil['pasmo']) => string };

export function obrazVzorce({ vzorec, znacky, nazev }: Pick<Vzorec, 'vzorec' | 'znacky' | 'nazev'>): { svg: string; sirka: number; vyska: number } {
	const cile: Cil[] = [];
	const text = (x: number, y: number, vel: number, obsah: string, dalsi = '') =>
		`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${vel}" fill="${BARVA}"${dalsi}>${esc(obsah)}</text>`;

	const znakKresba = (znak: string): Kresba => {
		// slovní veličina („větší síla") — dva řádky menším písmem
		if (/^\p{Ll}{4,}/u.test(znak)) {
			const slova = znak.split(' ');
			const vel = 46;
			const w = Math.max(...slova.map((s) => sirkaTextu(s, vel))) + 8;
			const vyskaBloku = slova.length * vel;
			return {
				w, nad: 26 + vyskaBloku / 2, pod: vyskaBloku / 2 - 26,
				kresli: (x, y, pasmo) => {
					cile.push({ znak, x: x + w / 2, horni: y - 26 - vyskaBloku / 2, dolni: y - 26 + vyskaBloku / 2 + 6, pasmo });
					return slova.map((s, i) => text(x + w / 2, y - 26 - vyskaBloku / 2 + (i + 0.8) * vel, vel, s, ' text-anchor="middle"')).join('');
				},
			};
		}
		const [, hlavni, slovo, index, konec] = znak.match(/^(\p{L}+)(\([\p{L} ]+\))?(?:_([\p{L}\d]+))?([′²³]?)$/u)!;
		const w1 = sirkaTextu(hlavni, PISMO);
		const malym = slovo ?? index ?? '';
		const velMale = slovo ? 34 : 42;
		const w2 = malym ? sirkaTextu(malym, velMale) + 4 : 0;
		const wk = konec ? (konec === '′' ? 22 : 40) : 0;
		const vysoke = /[\p{Lu}bdfhklλt]/u.test(hlavni) || konec;
		const pod = Math.max(/[gpqyρη]/.test(hlavni) ? 20 : 4, index ? 24 : slovo ? 10 : 0);
		return {
			w: w1 + w2 + wk, nad: PISMO * 0.75, pod: 24,
			kresli: (x, y, pasmo) => {
				cile.push({ znak: bezMocniny(znak), x: x + (index ? w1 + w2 * 0.3 : w1 + w2) / 2, horni: y - PISMO * (vysoke ? 0.75 : 0.56), dolni: y + pod, pasmo });
				return (
					text(x, y, PISMO, hlavni, ' font-style="italic"') +
					(malym ? text(x + w1 + 2, y + (index ? 18 : 0), velMale, malym) : '') +
					(konec ? text(x + w1 + w2 + (konec === '′' ? 0 : 8), y, PISMO, konec) : '')
				);
			},
		};
	};
	const prosty = (obsah: string, okraj = 0): Kresba => {
		const w = sirkaTextu(obsah, PISMO) + 2 * okraj;
		return { w, nad: PISMO * 0.75, pod: 10, kresli: (x, y) => text(x + w / 2, y, PISMO, obsah, ' text-anchor="middle"') };
	};
	const vedleSebe = (casti: Kresba[]): Kresba => ({
		w: casti.reduce((s, c) => s + c.w, 0),
		nad: Math.max(...casti.map((c) => c.nad)),
		pod: Math.max(...casti.map((c) => c.pod)),
		kresli: (x, y, pasmo) => casti.map((c) => { const kus = c.kresli(x, y, pasmo); x += c.w; return kus; }).join(''),
	});
	const OSA = 27; // výška zlomkové čáry nad účařím
	const uzel = (u: Uzel): Kresba => {
		if (u.druh === 'znak') return znakKresba(u.text);
		if (u.druh === 'cislo') return prosty(u.text);
		if (u.druh === 'zavorka') {
			// závorka kolem samotného zlomku je zbytečná: (m : 100) · E₁₀₀
			if (u.uvnitr.druh === 'zlomek') return uzel(u.uvnitr);
			return vedleSebe([prosty('('), uzel(u.uvnitr), prosty(')')]);
		}
		if (u.druh === 'rada')
			return vedleSebe(u.cleny.flatMap((c, i) => (i ? [prosty(u.znamenka[i - 1], u.znamenka[i - 1] === '·' ? 8 : 18), uzel(c)] : [uzel(c)])));
		const n = uzel(u.nahore);
		const d = uzel(u.dole);
		const w = Math.max(n.w, d.w) + 36;
		return {
			w, nad: OSA + 16 + n.pod + n.nad, pod: 16 + d.nad + d.pod - OSA,
			kresli: (x, y) =>
				n.kresli(x + (w - n.w) / 2, y - OSA - 16 - n.pod, 'nahore') +
				`<path d="M${(x + 4).toFixed(1)} ${y - OSA}H${(x + w - 4).toFixed(1)}" stroke="${BARVA}" stroke-width="6" stroke-linecap="round"/>` +
				d.kresli(x + (w - d.w) / 2, y - OSA + 16 + d.nad, 'dole'),
		};
	};

	const strany = rozeber(vzorec);
	const cela = vedleSebe(strany.flatMap((s, i) => (i ? [prosty('=', 22), uzel(s)] : [uzel(s)])));
	const vzorecSvg = cela.kresli(0, 0, 'radek');

	// Jednotky: čitatel nahoru, jmenovatel dolů, veličiny v řádku střídavě (první dolů).
	const jednotkaZnaku = new Map(znacky.map(([z, , j]) => [z, j?.split(', ')[0]]));
	let stridat = 0;
	const popisky = cile
		.filter((c) => jednotkaZnaku.get(c.znak))
		.sort((a, b) => a.x - b.x)
		.map((c) => {
			const t = `v ${jednotkaZnaku.get(c.znak)}`;
			const dolu = c.pasmo === 'dole' || (c.pasmo === 'radek' && stridat++ % 2 === 0);
			return { ...c, t, dolu, w: sirkaTextu(t, JEDNOTKA_PISMO) + 6, px: c.x };
		});
	const MEZERA = 26;
	for (const dolu of [false, true]) {
		// Popisky v řadě rozestoupit, aby se nepřekrývaly: překrývající se skupiny se posunou společně.
		const skupiny = popisky.filter((p) => p.dolu === dolu).map((p) => ({ cleny: [p], stred: p.x, w: p.w }));
		for (let i = 1; i < skupiny.length; ) {
			const [a, b] = [skupiny[i - 1], skupiny[i]];
			if (a && a.stred + a.w / 2 + MEZERA > b.stred - b.w / 2) {
				const cleny = [...a.cleny, ...b.cleny];
				const w = a.w + MEZERA + b.w;
				// střed skupiny tak, aby šipky byly v průměru co nejkolmější
				let od = 0;
				const odchylky = cleny.map((p) => { const s = od + p.w / 2; od += p.w + MEZERA; return p.x - s; });
				skupiny.splice(i - 1, 2, { cleny, w, stred: odchylky.reduce((s, o) => s + o, 0) / cleny.length + w / 2 });
				i = Math.max(1, i - 1);
			} else i++;
		}
		for (const s of skupiny) {
			let od = s.stred - s.w / 2;
			for (const p of s.cleny) { p.px = od + p.w / 2; od += p.w + MEZERA; }
		}
	}
	const SIPKA = 62;
	const horniUcari = -cela.nad - SIPKA;
	const dolniUcari = cela.pod + SIPKA + JEDNOTKA_PISMO * 0.8;
	const sipky = popisky.map((p) => {
		const y1 = p.dolu ? dolniUcari - JEDNOTKA_PISMO * 0.85 : horniUcari + 10;
		const y2 = p.dolu ? p.dolni + 8 : p.horni - 8;
		const delka = Math.hypot(p.x - p.px, y2 - y1);
		const [ux, uy] = [(p.x - p.px) / delka, (y2 - y1) / delka];
		const [bx, by] = [p.x - ux * 18, y2 - uy * 18];
		const b = (n: number) => n.toFixed(1);
		return (
			`<path d="M${b(p.px)} ${b(y1)}L${b(bx)} ${b(by)}" stroke="${MODRA}" stroke-width="5" stroke-linecap="round"/>` +
			`<path d="M${b(p.x)} ${b(y2)}L${b(bx - uy * 9)} ${b(by + ux * 9)}L${b(bx + uy * 9)} ${b(by - ux * 9)}Z" fill="${MODRA}"/>` +
			`<text x="${b(p.px)}" y="${b(p.dolu ? dolniUcari : horniUcari)}" font-size="${JEDNOTKA_PISMO}" font-weight="bold" fill="${MODRA}" text-anchor="middle">${esc(p.t)}</text>`
		);
	});

	const OKRAJ = 14;
	const vlevo = Math.min(0, ...popisky.map((p) => p.px - p.w / 2)) - OKRAJ;
	const vpravo = Math.max(cela.w, ...popisky.map((p) => p.px + p.w / 2)) + OKRAJ;
	const nahore = Math.min(-cela.nad - 14, popisky.some((p) => !p.dolu) ? horniUcari - JEDNOTKA_PISMO - 8 : 0);
	const dole = (popisky.some((p) => p.dolu) ? dolniUcari + 12 : cela.pod) + 8;
	const sirka = Math.round(vpravo - vlevo);
	const vyska = Math.round(dole - nahore);
	const jednotkySlovy = znacky.filter(([, , j]) => j).map(([z, , j]) => `${radekText(z)} v ${j!.split(', ')[0]}`).join(', ');
	const popis = `${nazev}: ${radekText(vzorec)}.${jednotkySlovy ? ` Jednotky: ${jednotkySlovy}.` : ''}`;
	return {
		sirka, vyska,
		svg:
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${Math.round(vlevo)} ${Math.round(nahore)} ${sirka} ${vyska}" ` +
			`font-family="'Segoe UI', Helvetica, Arial, sans-serif" role="img" aria-label="${esc(popis)}">${sipky.join('')}${vzorecSvg}</svg>`,
	};
}
