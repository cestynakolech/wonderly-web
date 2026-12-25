/**
 * 3D modely na stránkách podtémat.
 * Klíč = predmet/rocnik/tema/podtema, stejně jako v kvizy.ts; hodnota = složky modelů
 * v src/components/skola2/stroje3d/modely/ v pořadí, v jakém se na stránce ukážou.
 *
 * Model s více nastaveními: 'slozka--nastaveni' (popis.js pak má popisPro, model.js modelPro).
 *
 * Nový model = nová složka + jeden řádek (nebo slug) tady. Nic dalšího se nezapojuje;
 * úplnost hlídá testy/simulace/modely-3d.mjs.
 */
export const modely3d: Record<string, string[]> = {
	'fyzika/6-rocnik/fyzikalni-veliciny/objem': ['teleso-v-kapaline--objem'],
	'fyzika/7-rocnik/vztlakova-sila-a-plovani-teles/archimeduv-zakon': ['teleso-v-kapaline', 'teleso-v-kapaline--plovani'],
	'fyzika/7-rocnik/jednoduche-stroje/kladka': ['kladkostroj'],
	'fyzika/7-rocnik/sily-kolem-nas/treci-sila': ['kulickove-lozisko'],
	'fyzika/7-rocnik/svetlo-a-jeho-sireni/svetlo-jeho-zdroje': ['svetlo-a-stin'],
	'fyzika/7-rocnik/svetlo-a-jeho-sireni/stin-faze-mesice': ['slunce-zeme-mesic'],
	'fyzika/6-rocnik/elektrina-a-magnetismus/jednoduche-elektricke-obvody': ['stavebnice-obvodu'],
	'fyzika/6-rocnik/latka-a-teleso/casticove-slozeni-latek': ['castice--difuze'],
	'fyzika/6-rocnik/latka-a-teleso/skupenstvi-latek': ['castice--skupenstvi-6'],
	'fyzika/7-rocnik/tlak-v-kapalinach/hydrostaticky-tlak': ['plavebni-komora'],
	'fyzika/7-rocnik/tlak-v-kapalinach/pascaluv-zakon': ['hydraulicky-zvedak'],
	'fyzika/7-rocnik/atmosfera-a-tlak-vzduchu/atmosfericky-tlak': ['tlakomery'],
	'fyzika/7-rocnik/atmosfera-a-tlak-vzduchu/pretlak-podtlak-vakuum': ['tlakomery--manometr'],
	'fyzika/7-rocnik/vztlakova-sila-a-plovani-teles/telesa-stejnoroda-a-nestejnoroda': ['ponorka'],
	'fyzika/7-rocnik/svetlo-a-jeho-sireni/lom-svetla': ['opticke-vlakno'],
	'fyzika/7-rocnik/zrcadla-a-cocky/kulova-zrcadla-dute-zrcadlo': ['opticka-lavice'],
	'fyzika/7-rocnik/zrcadla-a-cocky/opticka-cocka': ['opticka-lavice--cocka'],
	'fyzika/7-rocnik/zrcadla-a-cocky/optika-rovinneho-zrcadla': ['zrcadlo-a-periskop'],
	'fyzika/8-rocnik/elektrina/chemicke-zdroje-napeti': ['suchy-clanek'],
	'fyzika/8-rocnik/mechanicka-prace-a-vykon/ucinnost': ['kladkostroj--ucinnost'],
	'fyzika/8-rocnik/tepelne-motory/alternativni-motory': ['proudovy-motor'],
	'fyzika/8-rocnik/elektrina/elektricke-pole': ['elektricke-pole'],
	'fyzika/8-rocnik/tepelne-motory/spalovaci-motory': ['spalovaci-motor'],
	'fyzika/8-rocnik/tepelne-motory/tepelny-motor-parni-stroj': ['parni-stroj'],
	'fyzika/8-rocnik/elektrina/elektricke-obvody': ['stavebnice-obvodu'],
	'fyzika/8-rocnik/elektrina/elektricky-naboj': ['atom'],
	'fyzika/8-rocnik/teplo-a-zmeny-skupenstvi/skupenske-zmeny-vody-v-prirode': ['kolobeh-vody'],
	'fyzika/8-rocnik/elektrina/ucinky-proudu-a-bezpecnost': ['telo-a-proud'],
	'fyzika/8-rocnik/teplo-a-zmeny-skupenstvi/vyparovani': ['hladina'],
	'fyzika/8-rocnik/teplo-a-zmeny-skupenstvi/kondenzace': ['hladina--kondenzace'],
	'fyzika/8-rocnik/teplo-a-zmeny-skupenstvi/teplo-a-premeny-skupenstvi': ['castice'],
	'fyzika/8-rocnik/teplo-a-zmeny-skupenstvi/tani': ['castice--tani'],
	'fyzika/8-rocnik/teplo-a-zmeny-skupenstvi/tuhnuti': ['castice--tuhnuti'],
	'fyzika/8-rocnik/energie/vnitrni-energie-telesa': ['castice--vnitrni-energie'],
	'fyzika/8-rocnik/teplo-a-zmeny-skupenstvi/var': ['hrnec'],
	'fyzika/8-rocnik/zvuk/kmitani-a-vlneni': ['zvukova-vlna--kmitani'],
	'fyzika/8-rocnik/zvuk/zvuk-vznik-a-sireni': ['zvukova-vlna'],
	'fyzika/9-rocnik/elektricky-proud-v-latkach/vedeni-proudu-v-kapalinach': ['elektrolyza'],
	'fyzika/9-rocnik/indukce-a-stridavy-proud/elektromagneticka-indukce': ['civka-a-magnet'],
	'fyzika/9-rocnik/magneticke-pole/magnety-magneticke-pole-opakovani': ['civka-a-magnet--magnet'],
	'fyzika/9-rocnik/magneticke-pole/magneticke-pole-vodice-a-civky': ['civka-a-magnet--vodic-civka'],
	'fyzika/9-rocnik/magneticke-pole/elektromagnet': ['civka-a-magnet--elektromagnet'],
	'fyzika/6-rocnik/elektrina-a-magnetismus/magneticke-vlastnosti-latek': ['civka-a-magnet--magnet-6'],
	'fyzika/9-rocnik/elektricky-proud-v-latkach/chemicke-zdroje-napeti': ['suchy-clanek'],
	'fyzika/9-rocnik/elektricky-proud-v-latkach/polovodice-vlastni-vodivost': ['krystal-kremiku'],
	'fyzika/9-rocnik/elektricky-proud-v-latkach/polovodice-typu-n-a-p-dioda': ['krystal-kremiku--dioda'],
	'fyzika/9-rocnik/indukce-a-stridavy-proud/vznik-stridaveho-proudu-alternator': ['alternator'],
	'fyzika/9-rocnik/indukce-a-stridavy-proud/pusobeni-pole-na-vodic-elektromotor': ['elektromotor'],
	'fyzika/9-rocnik/elektricka-energie-a-bezpecnost/elektricka-energie-a-premeny': ['elektromotor', 'alternator'],
	'fyzika/9-rocnik/elektricka-energie-a-bezpecnost/ucinky-proudu-bezpecnost': ['telo-a-proud'],
	'fyzika/9-rocnik/indukce-a-stridavy-proud/transformator': ['transformator'],
	'fyzika/9-rocnik/elektricky-proud-v-latkach/prenos-elektricke-energie': ['rozvodna-sit'],
};
