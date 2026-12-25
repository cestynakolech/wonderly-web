// Cívka a magnet: modelPro(nastaveni) složí texty, stavbu a ovládání. Nastavení viz popis.js.
import { popisPro } from './popis.js';
import { indukce } from './indukce.js';
import { magnety, vodicCivka } from './pole.js';
import { elektromagnet } from './zvonek.js';
import { pripojTazeni, pripojVolby } from './tazeni.js';

const STAVBY = { indukce, magnet: magnety, 'magnet-6': magnety, 'vodic-civka': vodicCivka, elektromagnet };
export function modelPro(nastaveni = 'indukce') {
	const model = { ...popisPro(nastaveni), otacekNaCyklus: 1 }, x = STAVBY[nastaveni](model);
	x.voleb(pripojVolby);
	model.postav = x.postav;
	model.pripoj = (ctx) => pripojTazeni(ctx, x.pripoj(ctx));
	model.zkouska = { st: x.st, p: x.p }; // jen ke čtení ve zkouškách
	return model;
}
export const model = modelPro();
