import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { quality } from '../core/quality.js';
import { ceramicTexture, zigzagBand, lineBand, diamondBand, bumpNoise, makeCanvas, toTexture, rng } from '../core/textures.js';

/**
 * Tableware. Each builder returns { group, surface } where `surface` tells the
 * food where to sit: { y, r } for round vessels or { y, w, d } for the tray.
 */

/** Lathe with arclength-uniform v so painted bands land where we expect them. */
function lathe(points, segments = quality.segments, samples = 90) {
    const curve = new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const pts = curve.getSpacedPoints(samples).map((p) => new THREE.Vector2(Math.max(0.0005, p.x), p.y));
    pts[0].x = Math.max(pts[0].x, 0.0005);
    pts[pts.length - 1].x = 0.0005;
    const geo = new THREE.LatheGeometry(pts, segments);
    // fraction of the profile closest to a key point: used to place bands
    const frac = (i) => {
        const [kx, ky] = points[i];
        let best = 0, bd = Infinity;
        pts.forEach((p, j) => {
            const d = (p.x - kx) ** 2 + (p.y - ky) ** 2;
            if (d < bd) { bd = d; best = j; }
        });
        return best / (pts.length - 1);
    };
    return { geo, frac };
}

const shadowy = (mesh) => { mesh.castShadow = true; mesh.receiveShadow = true; return mesh; };

/* --------------------------------------------------------- terracotta gsaa */
export function gsaa() {
    const P = [[0, 0], [0.95, 0], [1.3, 0.1], [1.72, 0.4], [1.82, 0.47], [1.76, 0.52], [1.64, 0.45], [1.22, 0.22], [0.6, 0.17], [0, 0.16]];
    const { geo, frac } = lathe(P);
    const fRimOut = frac(3), fRim = frac(5), fIn = frac(6), fIn2 = frac(7);
    const map = ceramicTexture('gsaa', '#9a4a25', (x, W, H) => {
        // glazed cream band inside the rim with black zigzags, like Nabeul pottery
        x.fillStyle = '#e8d3a8';
        x.fillRect(0, (1 - fIn2) * H, W, (fIn2 - fRim) * H);
        zigzagBand(x, W, H, fIn + 0.01, fIn2 - 0.01, '#1c120c', 64);
        lineBand(x, W, H, fIn, '#1c120c', 4);
        lineBand(x, W, H, fIn2, '#1c120c', 3);
        lineBand(x, W, H, fRimOut, '#6e2f15', 5);
        x.fillStyle = 'rgba(0,0,0,0.12)';
        x.fillRect(0, (1 - fRim) * H - 3, W, 6);
    });
    const mat = new THREE.MeshPhysicalMaterial({ map, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.4, bumpMap: bumpNoise('clay', 2), bumpScale: 0.6 });
    const group = new THREE.Group();
    group.add(shadowy(new THREE.Mesh(geo, mat)));
    return { group, surface: { y: 0.17, r: 1.32 } };
}

/* ------------------------------------------------------------ clay bowl */
export function bowl() {
    const P = [[0, 0], [0.55, 0], [0.7, 0.05], [1.02, 0.34], [1.24, 0.7], [1.3, 0.8], [1.23, 0.83], [1.17, 0.72], [0.96, 0.38], [0.5, 0.11], [0, 0.09]];
    const { geo, frac } = lathe(P);
    const fRim = frac(5);
    const map = ceramicTexture('bowl', '#a55a2c', (x, W, H) => {
        // honey glaze inside, raw clay foot outside
        x.fillStyle = '#8f4b22';
        x.fillRect(0, (1 - fRim) * H, W, fRim * H);
        x.fillStyle = 'rgba(255,190,120,0.15)';
        for (let i = 0; i < 30; i++) x.fillRect((i / 30) * W, 0, 6, (1 - fRim) * H);
        lineBand(x, W, H, fRim, '#5a2a12', 8);
    });
    const mat = new THREE.MeshPhysicalMaterial({ map, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.25, bumpMap: bumpNoise('clay', 2), bumpScale: 0.4 });
    const group = new THREE.Group();
    group.add(shadowy(new THREE.Mesh(geo, mat)));
    return { group, surface: { y: 0.64, r: 1.13, mound: { y: 0.4, r: 0.95 } } };
}

/* ------------------------------------------------- Nabeul white plate */
export function plate() {
    const P = [[0, 0], [0.85, 0], [0.98, 0.05], [1.2, 0.11], [1.62, 0.26], [1.68, 0.3], [1.62, 0.32], [1.2, 0.18], [0.95, 0.1], [0, 0.08]];
    const { geo, frac } = lathe(P);
    const fRimA = frac(6), fRimB = frac(7), fOutA = frac(3), fOutB = frac(4);
    const map = ceramicTexture('plate', '#f3efe6', (x, W, H) => {
        diamondBand(x, W, H, fRimA + 0.02, fRimB - 0.02, '#1f3f8f', '#5fa4d8', 9);
        lineBand(x, W, H, fRimA + 0.008, '#111', 3);
        lineBand(x, W, H, fRimB, '#111', 3);
        lineBand(x, W, H, (fOutA + fOutB) / 2, '#2b4c9b', 3);
    });
    const mat = new THREE.MeshPhysicalMaterial({ map, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
    const group = new THREE.Group();
    group.add(shadowy(new THREE.Mesh(geo, mat)));
    return { group, surface: { y: 0.16, r: 1.13, mound: { y: 0.09, r: 0.98 } } };
}

/* ------------------------------------------ white dessert plate, gold rim */
export function dessertPlate() {
    const P = [[0, 0], [1.05, 0], [1.18, 0.04], [1.55, 0.1], [1.62, 0.13], [1.56, 0.15], [1.18, 0.08], [0, 0.065]];
    const { geo, frac } = lathe(P);
    const fRim = frac(4);
    const map = ceramicTexture('dessert', '#f6f1e8', (x, W, H) => {
        lineBand(x, W, H, fRim, '#c9a14a', 10);
        lineBand(x, W, H, frac(6), '#c9a14a', 3);
    });
    const mat = new THREE.MeshPhysicalMaterial({ map, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.1 });
    const group = new THREE.Group();
    group.add(shadowy(new THREE.Mesh(geo, mat)));
    return { group, surface: { y: 0.07, r: 1.15 } };
}

/* ---------------------------------------------------- cast-iron skillet */
export function skillet() {
    const P = [[0, 0], [1.18, 0], [1.27, 0.05], [1.4, 0.34], [1.45, 0.4], [1.39, 0.41], [1.3, 0.12], [1.18, 0.065], [0, 0.06]];
    const { geo } = lathe(P);
    const mat = new THREE.MeshStandardMaterial({ color: 0x1b1a19, metalness: 0.55, roughness: 0.62, bumpMap: bumpNoise('iron', 9, 2), bumpScale: 1.2 });
    const group = new THREE.Group();
    group.add(shadowy(new THREE.Mesh(geo, mat)));
    const handle = shadowy(new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.12, 0.26, 3, 0.05), mat));
    handle.position.set(2.05, 0.36, 0);
    handle.rotation.z = 0.12;
    group.add(handle);
    const helper = shadowy(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 10, 24, Math.PI), mat));
    helper.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    helper.position.set(-1.45, 0.36, 0);
    group.add(helper);
    return { group, surface: { y: 0.24, r: 1.31 } };
}

/* -------------------------------------------- enamel roasting pan (mosli) */
export function pan() {
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x17181c, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, metalness: 0.2 });
    const group = new THREE.Group();
    const W = 2.9, D = 2.1, H = 0.44, T = 0.07;
    const parts = [
        [W, T, D, 0, T / 2, 0],
        [W, H, T, 0, H / 2, D / 2],
        [W, H, T, 0, H / 2, -D / 2],
        [T, H, D, W / 2, H / 2, 0],
        [T, H, D, -W / 2, H / 2, 0],
    ];
    for (const [w, h, d, px, py, pz] of parts) {
        const m = shadowy(new THREE.Mesh(new RoundedBoxGeometry(w + T, h, d + (d > T ? T : 0), 2, 0.03), mat));
        m.position.set(px, py, pz);
        group.add(m);
    }
    for (const s of [-1, 1]) {
        const h = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.08, 0.9, 2, 0.03), mat));
        h.position.set(s * (W / 2 + 0.12), H - 0.08, 0);
        group.add(h);
    }
    return { group, surface: { y: 0.28, w: W - 0.12, d: D - 0.12 } };
}

/* ----------------------------------------------- footed glass bowl (assida) */
export function glassBowl() {
    const P = [[0, 0], [0.55, 0], [0.6, 0.04], [0.34, 0.12], [0.3, 0.22], [0.78, 0.32], [1.12, 0.56], [1.22, 1.0], [1.18, 1.03], [1.13, 0.6], [0.76, 0.37], [0, 0.34]];
    const { geo } = lathe(P);
    const mat = quality.transmission
        ? new THREE.MeshPhysicalMaterial({ color: 0xfff6ea, roughness: 0.04, transmission: 1, thickness: 0.25, ior: 1.5, clearcoat: 1, attenuationColor: new THREE.Color(0xffe6c0), attenuationDistance: 3 })
        : new THREE.MeshPhysicalMaterial({ color: 0xfff3e2, roughness: 0.05, transparent: true, opacity: 0.32, clearcoat: 1, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.renderOrder = 2;
    const group = new THREE.Group();
    group.add(m);
    // gold line engraved on the rim, like the reference glasses
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.018, 8, 96), new THREE.MeshStandardMaterial({ color: 0xd4a84b, metalness: 1, roughness: 0.25 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.94;
    group.add(rim);
    return { group, surface: { y: 0.92, r: 1.16 }, glass: true };
}

/* ------------------------------------------- kraft paper on a slate (bambalouni) */
export function paperSlate() {
    const group = new THREE.Group();
    const slate = shadowy(new THREE.Mesh(
        new RoundedBoxGeometry(3.4, 0.12, 2.7, 3, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.85, bumpMap: bumpNoise('slate', 13, 2), bumpScale: 1.5 }),
    ));
    slate.position.y = 0.06;
    group.add(slate);

    const [c, x] = makeCanvas(512);
    x.fillStyle = '#c69c6d';
    x.fillRect(0, 0, 512, 512);
    const r = rng(31);
    for (let i = 0; i < 2500; i++) {
        x.fillStyle = r() > 0.5 ? 'rgba(90,60,30,0.12)' : 'rgba(240,210,170,0.12)';
        x.fillRect(r() * 512, r() * 512, 1 + r() * 18, 1);
    }
    // grease spots
    for (let i = 0; i < 7; i++) {
        x.fillStyle = 'rgba(120,80,40,0.18)';
        x.beginPath();
        x.arc(r() * 512, r() * 512, 20 + r() * 40, 0, Math.PI * 2);
        x.fill();
    }
    const geo = new THREE.PlaneGeometry(2.6, 2.4, 24, 24);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i), py = pos.getY(i);
        pos.setZ(i, Math.sin(px * 3.1) * 0.015 + Math.cos(py * 4.3 + px) * 0.012 + (Math.abs(px) > 1.1 ? 0.04 : 0));
    }
    geo.computeVertexNormals();
    const paper = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: toTexture(c), roughness: 0.95, side: THREE.DoubleSide }));
    paper.receiveShadow = true;
    paper.rotation.set(-Math.PI / 2, 0, 0.18);
    paper.position.y = 0.125;
    group.add(paper);
    return { group, surface: { y: 0.14, r: 1.1 } };
}

/* --------------------------------------- oval clay roasting dish (mosli) */
export function ovalDish() {
    // a round clay profile stretched into an oval, with a lug handle at each end
    const SX = 1.45;
    const P = [[0, 0], [1.0, 0], [1.12, 0.05], [1.3, 0.38], [1.36, 0.5], [1.4, 0.56], [1.33, 0.58], [1.27, 0.46], [1.16, 0.18], [0.9, 0.11], [0, 0.1]];
    const { geo, frac } = lathe(P);
    geo.scale(SX, 1, 1);
    const fRim = frac(5);
    const map = ceramicTexture('oval', '#a8552c', (x, W, H) => {
        // glazed, darker inside; raw terracotta outside with a slightly lighter rim
        x.fillStyle = '#8e4423';
        x.fillRect(0, 0, W, (1 - fRim) * H);
        lineBand(x, W, H, fRim, '#b9663a', 8);
    });
    const mat = new THREE.MeshPhysicalMaterial({ map, roughness: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.45, bumpMap: bumpNoise('clay', 2), bumpScale: 0.5 });
    const group = new THREE.Group();
    group.add(shadowy(new THREE.Mesh(geo, mat)));
    for (const s of [-1, 1]) {
        const lug = shadowy(new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.1, 0.62, 3, 0.04), mat));
        lug.position.set(s * (1.4 * SX + 0.1), 0.48, 0);
        group.add(lug);
    }
    return { group, surface: { y: 0.24, r: 1.22, sx: SX } };
}

export const VESSELS = { gsaa, bowl, plate, dessert: dessertPlate, skillet, pan, glass: glassBowl, paper: paperSlate, oval: ovalDish };
