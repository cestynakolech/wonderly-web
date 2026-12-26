// Kuličky částic pro další nastavení modelu atomu: proton má +, elektron −, neutron je bez znaku. Vzhled je stejný jako v prvním nastavení.
import { Mesh, SphereGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, Group, MeshBasicMaterial, Vector3, Quaternion, Color, Matrix4 } from 'three';
const SEDA = new Color('#ccd2d8'), BARVY = { protony: '#c92a2a', neutrony: '#adb5bd', elektrony: '#1864ab' };

export function kulicky(n, polomery) {
	const material = (id, barva, drsnost = 0.42) => n.material(id, barva, { kov: 0, drsnost });
	const mat = Object.fromEntries(Object.entries(BARVY).map(([id, b]) => [id, material(id, b)])), tvary = Object.fromEntries(Object.entries(polomery).map(([id, r]) => [id, new SphereGeometry(r, 36, 24)]));
	const kam = new Vector3(), stred = new Vector3(), kv = new Quaternion(), velikost = new Vector3(), m4 = new Matrix4(), bile = {};
	/** Znaménko leží na povrchu kuličky a vždy je otočené ke kameře. */
	function znamenko(id, plus, r, rodic) {
		const d = r * 1.05, s = r * 0.26; bile[id] ??= material(id, '#ffffff', 0.9);
		for (const [a, b] of plus ? [[d, s], [s, d]] : [[d, s]]) {
			const o = n.pridej(id, new BoxGeometry(a, b, r * 0.12).translate(0, 0, r * 0.98), bile[id], { v: rodic });
			o.raycast = () => {}; o.frustumCulled = false; o.name = 'znamenko';
			o.onBeforeRender = (_r, _s, kamera) => {
				rodic.matrixWorld.decompose(stred, kv, velikost); kam.setFromMatrixPosition(kamera.matrixWorld);
				m4.lookAt(kam, stred, kamera.up); kv.setFromRotationMatrix(m4); o.matrixWorld.compose(stred, kv, velikost);
			};
		}
	}
	return {
		mat, znamenko, material,
		castice(id, misto = [0, 0, 0], v) {
			const g = n.skupina(id, v && { v }); g.position.set(...misto);
			n.pridej(id, new Mesh(tvary[id], mat[id]), null, { v: g }).name = { protony: 'proton', neutrony: 'neutron', elektrony: 'elektron' }[id];
			if (id !== 'neutrony') znamenko(id, id === 'protony', polomery[id], g);
			return g;
		},
		/** Oranžová šipka, `namir(smer)` ji otočí. */
		sipka() {
			const g = n.efekt(new Group()), b = new MeshBasicMaterial({ color: '#e8590c' }), nahoru = new Vector3(0, 1, 0); g.name = 'sipka'; g.visible = false;
			g.add(new Mesh(new CylinderGeometry(0.055, 0.055, 0.8, 14).translate(0, -0.2, 0), b), new Mesh(new ConeGeometry(0.17, 0.4, 20).translate(0, 0.4, 0), b));
			g.namir = (x) => g.quaternion.setFromUnitVectors(nahoru, kam.set(...x)); return g;
		},
		/** Průhledná hmota: `kryti` se nastavuje v každém snímku, protože jádro 3D ho při výběru dílu vrací na 1. */
		pruhledne(m, kryti) { if (!m.transparent) { m.transparent = true; m.needsUpdate = true; } m.depthWrite = false; m.opacity = kryti; m.color.copy(m.userData.barva); m.emissiveIntensity = 0; },
		/** Jádro 3D nevybrané díly silně zešedí; tady musí zůstat poznat barva, podle které se částice rozlišují. */
		barvy(vybrane) {
			if (vybrane.length) for (const id in BARVY) if (!vybrane.includes(id)) mat[id].color.copy(mat[id].userData.barva).lerp(SEDA, 0.25);
			mat.elektrony.emissive.set('#339af0');
		},
	};
}
