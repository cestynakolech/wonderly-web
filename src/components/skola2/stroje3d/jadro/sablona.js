// HTML společné všem 3D strojům. Vstup = popis modelu (texty), výstup = obsah rámečku.
export const VYZVA = ['Klepni na díl', 'Klepni přímo do modelu, nebo na název v seznamu.'], CHOD = ['▶ Spustit', '■ Zastavit'];
export function sablona(m) {
	const ma = (co) => !m.bez?.includes(co); // bez: ['rez', 'rozlozeni'] = model tyhle ovladače nemá
	const volba = (nazev, druh, pole) => `<div class="m3-volba m3-${druh}" role="group" aria-label="${nazev}"><span>${nazev}:</span>${pole.map(([h, t]) => `<button type="button" data-${druh}="${h}" aria-pressed="false">${t}</button>`).join('')}</div>`;
	const vyzva = m.vyzva ?? VYZVA, proud = m.proudJde?.({ rozlozeni: 0, vykon: 0, krok: -1, bezi: false }) ?? true;
	const vety = (kroky) => `<ol>${kroky.map((k) => `<li><strong>${k.nazev}.</strong> ${k.veta}</li>`).join('')}</ol>`;
	// varianta s vlastními větami má v náhradě vlastní postup
	const postup = m.varianty?.some((v) => v.kroky)
		? m.varianty.map((v) => `<p><strong>Jak to jde za sebou, ${v.nazev}:</strong></p>${vety(m.kroky.map((k, i) => ({ ...k, ...v.kroky?.[i] })))}`).join('')
		: `<p><strong>Jak to jde za sebou:</strong></p>${vety(m.kroky)}`;
	const dilTl = m.dily.map((d, i) => `<button type="button" class="m3-dil" data-dil="${d.id}" aria-pressed="false"><b style="background:${d.barva}">${i + 1}</b>${d.nazev}</button>`).join('');
	const krokTl = m.kroky.map((k, i) => `<li><button type="button" data-krok="${i}" aria-pressed="false"><b>${i + 1}</b><span>${k.nazev}</span></button></li>`).join('');
	return `<section class="ramecek simulace m3" data-m3="${m.id}">
<h2><span class="podtrh">${m.nadpis}</span></h2>
<p class="m3-uvod" hidden>${m.uvod} Prstem do stran model otočíš, dvěma prsty ho nakloníš a přiblížíš.</p>
<div class="m3-hlavni${m.varianty ? ' m3-s-variantou' : ''}" style="--m3-kroku:${m.kroky.length}" hidden>
	${m.varianty ? volba(m.nazevVariant, 'varianta', m.varianty.map((v) => [v.id, v.nazev])) : ''}
	<div class="m3-scena"><canvas tabindex="0" role="img" aria-label="${m.popisObrazu} Šipkami na klávesnici ho otočíš."></canvas>
		<div class="m3-lupa${m.lupaDole ? ' m3-dole' : ''}"><button type="button" data-akce="bliz" aria-label="Přiblížit">+</button><button type="button" data-akce="dal" aria-label="Oddálit">−</button><button type="button" data-akce="vychozi" aria-label="Výchozí pohled" title="Výchozí pohled">↺</button></div>
	</div>
	<div class="m3-karta" aria-live="polite"><p class="m3-nazev">${vyzva[0]}</p><p class="m3-veta">${vyzva[1]}</p></div>
	${m.panel ?? ''}
	<div class="m3-ovladani">
		<button type="button" data-akce="chod" aria-pressed="false">${(m.textChodu ?? CHOD)[0]}</button>
		${ma('rez') ? `<button type="button" data-akce="rez" aria-pressed="${!!m.rezNaZacatku}">Řez</button>` : ''}
		${m.proud ? `<button type="button" data-akce="proud" aria-pressed="${proud}"${proud ? '' : ' disabled'}>${m.proud}</button>` : ''}
		${m.rychlosti ? volba(m.nazevRychlosti ?? 'Chod', 'rychlost', m.rychlosti.map((r) => [r.nasobek, r.nazev])) : ''}
		${ma('rozlozeni') ? `<div class="m3-posuv"><button type="button" data-akce="sloz">Složený</button><input type="range" min="0" max="100" value="0" step="1" aria-label="Rozložení: vlevo složený, vpravo rozložený" /><button type="button" data-akce="rozloz">Rozložený</button></div>` : ''}
	</div>
	<div class="m3-dily" role="group" aria-label="${m.nazevDilu ?? 'Díly'}">${dilTl}</div>
	<div class="m3-postup"><ol aria-label="Postup krok za krokem">${krokTl}</ol><button type="button" data-akce="dalsi" aria-label="Další krok">Další<span class="m3-slovo"> krok</span> ›</button></div>
</div>
<div class="m3-nahrada">
	${m.nahrada()}
	<ol>${m.dily.map((d) => `<li><strong>${d.nazev}</strong> (${d.pohyb}): ${d.veta}</li>`).join('')}</ol>
	${postup}
</div>
<p class="m3-pozn">${m.zjednoduseni}</p>
</section>`;
}
