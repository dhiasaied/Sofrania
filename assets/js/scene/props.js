import * as THREE from 'three';
import { quality } from '../core/quality.js';
import { woodTextures, matTexture, bumpNoise, friedTexture, rng } from '../core/textures.js';
import { pepper, scatter } from './foods.js';

const shadowy = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

/** Dark walnut table that fades into the fog. */
export function table() {
    const { map, bump } = woodTextures();
    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(40, 40),
        new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.2, roughness: 0.62, metalness: 0.02 }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
    return mesh;
}

/** Round coiled halfa mat with mergoum-red bands. */
export function mat(radius = 2.35, accent = '#9b2f22', seed = 3) {
    const m = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, 0.03, quality.segments),
        [
            new THREE.MeshStandardMaterial({ color: 0x9f7c48, roughness: 0.9 }),
            new THREE.MeshStandardMaterial({ map: matTexture(undefined, accent, seed), roughness: 0.85, bumpMap: bumpNoise('halfa', 12, 2), bumpScale: 1.2 }),
            new THREE.MeshStandardMaterial({ color: 0x6b5030 }),
        ],
    );
    m.position.y = 0.015;
    m.receiveShadow = true;
    return m;
}

function smallBowl(color, fillColor, r = 0.42, glaze = true) {
    const P = [[0.0005, 0], [r * 0.6, 0], [r * 0.95, r * 0.35], [r, r * 0.58], [r * 0.93, r * 0.6], [r * 0.86, r * 0.38], [r * 0.5, r * 0.1], [0.0005, r * 0.09]]
        .map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({ color, roughness: glaze ? 0.35 : 0.8, clearcoat: glaze ? 0.8 : 0, bumpMap: bumpNoise('clay', 2), bumpScale: 0.5 });
    g.add(shadowy(new THREE.Mesh(new THREE.LatheGeometry(P, 40), mat)));
    const fill = new THREE.Mesh(new THREE.SphereGeometry(r * 0.86, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: fillColor, roughness: 0.9, bumpMap: bumpNoise(`spice${fillColor}`, fillColor % 97, 3), bumpScale: 3 }));
    fill.scale.y = 0.35;
    fill.position.y = r * 0.42;
    fill.receiveShadow = true;
    g.add(fill);
    return g;
}

function bread() {
    const g = new THREE.Group();
    const map = friedTexture('tabouna', '#e3c08a', '#9a6327', '#f4e2bc', 33);
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.85, bumpMap: bumpNoise('crust', 34, 2), bumpScale: 3 });
    for (let i = 0; i < 3; i++) {
        const m = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.95, 40, 16), mat));
        m.scale.set(1, 0.09, 1);
        m.position.set(i * 0.12, 0.09 + i * 0.13, i * 0.08);
        m.rotation.y = i * 1.3;
        g.add(m);
    }
    return g;
}

function garlic() {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xf2e9dc, roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color(0xffe8f0) });
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const clove = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 12), mat));
        clove.scale.set(0.75, 1.2, 0.85);
        clove.position.set(Math.cos(a) * 0.13, 0.17, Math.sin(a) * 0.13);
        clove.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
        g.add(clove);
    }
    const tip = shadowy(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 10), mat));
    tip.position.y = 0.4;
    g.add(tip);
    return g;
}

function teaGlass() {
    const g = new THREE.Group();
    const P = [[0.0005, 0], [0.22, 0], [0.25, 0.04], [0.3, 0.55], [0.28, 0.56], [0.23, 0.05], [0.0005, 0.035]].map(([x, y]) => new THREE.Vector2(x, y));
    const glass = new THREE.Mesh(new THREE.LatheGeometry(P, 32), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false }));
    glass.renderOrder = 2;
    const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.225, 0.4, 32),
        new THREE.MeshPhysicalMaterial({ color: 0x8a2a0a, roughness: 0.1, transparent: true, opacity: 0.85, clearcoat: 1 }));
    tea.position.y = 0.24;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 6), new THREE.MeshStandardMaterial({ color: 0x3e7d2c, roughness: 0.5 }));
    leaf.scale.set(1, 0.25, 0.6);
    leaf.position.set(0.05, 0.47, 0.03);
    // pine nuts floating on top, the Tunisian way
    const nuts = scatter(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf1e2b8, roughness: 0.5 }), 9,
        (r, p, s) => { const a = r() * 6.3, d = r() * 0.2; p.set(Math.cos(a) * d, 0.45, Math.sin(a) * d); s.set(1, 0.6, 1.6); }, 44);
    g.add(tea, leaf, nuts, glass);
    tea.castShadow = true;
    return g;
}

function starAnise() {
    const s = new THREE.Shape();
    for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, rr = i % 2 ? 0.05 : 0.17;
        if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 2 });
    geo.rotateX(-Math.PI / 2);
    return shadowy(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x5a2f17, roughness: 0.7 })));
}

/** Everything around the plate. Placed in a ring outside the hero dish. */
export function tableProps() {
    const g = new THREE.Group();
    const place = (obj, x, z, ry = 0, s = 1) => { obj.position.set(x, 0, z); obj.rotation.y = ry; obj.scale.setScalar(s); g.add(obj); return obj; };

    const harissa = smallBowl(0x8a3d1d, 0x9e1a0e, 0.48);
    harissa.children[1].material.roughness = 0.4; // oily paste
    place(harissa, 3.1, -1.7);
    place(bread(), -3.3, -2.2, 0.4);
    place(smallBowl(0x2d3f73, 0x7a4b23, 0.36), 2.9, 1.9);   // cumin in a blue Nabeul cup
    place(smallBowl(0x6b4a2b, 0xb3361b, 0.34, false), 3.9, 0.2); // paprika in olive wood
    place(garlic(), -3.4, 1.0, 0, 0.9);
    place(teaGlass(), -3.7, -0.5, 0, 1.2);
    for (const [x, z, ry] of [[-1.9, 3.0, 0.4], [-2.6, 3.2, 1.6], [1.7, 3.1, -0.8]]) {
        const ch = pepper(0x8c140e, 0.85, 0.08);
        ch.position.set(x, 0.07, z);
        ch.rotation.y = ry;
        g.add(ch);
    }
    const r = rng(9);
    for (let i = 0; i < 5; i++) {
        const a = starAnise();
        a.position.set(-1 + r() * 4.5, 0.04, 2.8 + r() * 1.2);
        a.rotation.y = r() * 6;
        g.add(a);
    }
    return g;
}

/* ------------------------------------------- floating hero ingredients */
export function floatingIngredients() {
    const g = new THREE.Group();
    const items = [];
    const r = rng(77);
    const chick = new THREE.SphereGeometry(0.12, 14, 10);
    const chickMat = new THREE.MeshStandardMaterial({ color: 0xd9b475, roughness: 0.55, bumpMap: bumpNoise('pea', 3), bumpScale: 0.6 });
    const olive = new THREE.SphereGeometry(0.13, 16, 12);
    const oliveMat = new THREE.MeshPhysicalMaterial({ color: 0x2e3416, roughness: 0.2, clearcoat: 1 });
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, -0.3);
    leafShape.quadraticCurveTo(0.14, 0, 0, 0.3);
    leafShape.quadraticCurveTo(-0.14, 0, 0, -0.3);
    const leaf = new THREE.ShapeGeometry(leafShape, 8);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f6b2a, roughness: 0.55, side: THREE.DoubleSide });

    const n = Math.round(18 * quality.particles) + 4;
    for (let i = 0; i < n; i++) {
        const kind = i % 5;
        let m;
        if (kind === 0 || kind === 3) m = new THREE.Mesh(chick, chickMat);
        else if (kind === 1) { m = new THREE.Mesh(olive, oliveMat); m.scale.set(1, 1.3, 1); }
        else if (kind === 2) m = new THREE.Mesh(leaf, leafMat);
        else m = pepper(i % 2 ? 0xb31c12 : 0x6f8f2e, 0.7, 0.07);
        m.castShadow = true;
        const a = r() * Math.PI * 2;
        const d = 1.7 + r() * 1.1;
        const home = new THREE.Vector3(Math.cos(a) * d, 1.2 + r() * 1.9, Math.sin(a) * d);
        // keep the hero title clear: nothing on the camera-left side of the dish
        const side = home.x * 0.85 - home.z * 0.52;
        if (side < -0.6) { home.x -= side * 0.85 * 1.6; home.z += side * 0.52 * 1.6; }
        m.position.copy(home);
        m.rotation.set(r() * 6, r() * 6, r() * 6);
        items.push({ m, home, phase: r() * 10, spin: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.8) });
        g.add(m);
    }
    g.userData.update = (t, pointer) => {
        for (const it of items) {
            it.m.position.set(
                it.home.x + Math.sin(t * 0.5 + it.phase) * 0.15 + pointer.x * 0.25 * (it.home.y / 3),
                it.home.y + Math.sin(t * 0.8 + it.phase) * 0.22,
                it.home.z + Math.cos(t * 0.4 + it.phase) * 0.15 - pointer.y * 0.2,
            );
            it.m.rotation.x += it.spin.x * 0.01;
            it.m.rotation.y += it.spin.y * 0.01;
        }
    };
    return g;
}
