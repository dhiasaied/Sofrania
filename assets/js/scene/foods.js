import * as THREE from 'three';
import { quality } from '../core/quality.js';
import { cropPhoto, friedTexture, bumpNoise, makroudhSide, tajineSide, makeCanvas, toTexture, rng } from '../core/textures.js';

/**
 * Food. Savoury dishes are sculpted from their own photograph: the cropped
 * photo is the colour map and its luminance pushes a domed disc into a real
 * 3D relief (grains, chickpeas, egg yolks rise off the surface). Pastries are
 * modelled outright.
 */

const shadowy = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

/* ------------------------------------------------------- photo relief disc */
export function reliefDisc(photo, R, { dome = 0.3, relief = 0.1, gloss = false, tint = 1, coat = 0.7 } = {}) {
    const rings = quality.rings, segs = quality.segments;
    const heightAt = (x, z) => {
        const rr = Math.min(1, Math.hypot(x, z) / R);
        const u = 0.5 + x / (2 * R), v = 0.5 - z / (2 * R);
        const fall = 1 - rr ** 4;
        return dome * Math.pow(Math.max(0, 1 - rr * rr), 0.75) + relief * (photo.sample(u, v) - 0.45) * fall - 0.02 * rr ** 6;
    };
    const pos = [], uv = [], idx = [];
    pos.push(0, heightAt(0, 0), 0);
    uv.push(0.5, 0.5);
    for (let i = 1; i <= rings; i++) {
        const r = (R * i) / rings;
        for (let j = 0; j < segs; j++) {
            const a = (j / segs) * Math.PI * 2;
            const x = Math.cos(a) * r, z = Math.sin(a) * r;
            pos.push(x, heightAt(x, z), z);
            uv.push(0.5 + x / (2 * R), 0.5 - z / (2 * R));
        }
    }
    for (let j = 0; j < segs; j++) idx.push(0, 1 + ((j + 1) % segs), 1 + j);
    for (let i = 1; i < rings; i++) {
        const a0 = 1 + (i - 1) * segs, a1 = 1 + i * segs;
        for (let j = 0; j < segs; j++) {
            const j1 = (j + 1) % segs;
            idx.push(a0 + j, a0 + j1, a1 + j);
            idx.push(a0 + j1, a1 + j1, a1 + j);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = gloss
        ? new THREE.MeshPhysicalMaterial({ map: photo.map, bumpMap: photo.bump, bumpScale: 1.2, roughness: 0.32, clearcoat: coat, clearcoatRoughness: 0.18, color: new THREE.Color(tint, tint, tint), envMapIntensity: tint })
        : new THREE.MeshStandardMaterial({ map: photo.map, bumpMap: photo.bump, bumpScale: 2.4, roughness: 0.72 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    return { mesh, heightAt };
}

/* ------------------------------------------------------ rectangular tray */
export function reliefTray(photo, W, D, relief = 0.22) {
    const sx = Math.round(quality.segments * 0.9), sz = Math.round(sx * (D / W));
    const geo = new THREE.PlaneGeometry(W, D, sx, sz);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        const ex = 1 - (Math.abs(x) / (W / 2)) ** 6, ez = 1 - (Math.abs(z) / (D / 2)) ** 6;
        pos.setY(i, (0.08 + relief * (photo.sample(uv.getX(i), uv.getY(i)) - 0.35)) * ex * ez);
    }
    geo.computeVertexNormals();
    const mesh = shadowy(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
        map: photo.map, bumpMap: photo.bump, bumpScale: 2, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.3,
    })));
    return { mesh };
}

/* ------------------------------------------------------ tajine square */
export function tajineSlice(photo) {
    const side = new THREE.MeshStandardMaterial({ map: tajineSide(), roughness: 0.8, bumpMap: bumpNoise('crumb', 4, 2), bumpScale: 1.5 });
    const top = new THREE.MeshStandardMaterial({ map: photo.map, bumpMap: photo.bump, bumpScale: 3, roughness: 0.55 });
    const bottom = new THREE.MeshStandardMaterial({ color: 0x9a5a22, roughness: 0.8 });
    const geo = new THREE.BoxGeometry(1.45, 0.62, 1.16, 6, 4, 6);
    // soften the box so it reads as a baked slab rather than a cube
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (y > 0.2) p.setY(i, y + 0.035 * Math.sin(x * 4.2) * Math.cos(z * 3.3));
    }
    geo.computeVertexNormals();
    const mesh = shadowy(new THREE.Mesh(geo, [side, side, top, bottom, side, side]));
    mesh.position.y = 0.31;
    mesh.rotation.y = -0.35;
    const g = new THREE.Group();
    g.add(mesh);
    // a few crumbs
    const crumbs = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.045, 0), side, 9);
    const r = rng(14), m = new THREE.Matrix4();
    for (let i = 0; i < 9; i++) {
        const a = r() * Math.PI * 2, d = 0.95 + r() * 0.15;
        m.compose(new THREE.Vector3(Math.cos(a) * d, 0.04, Math.sin(a) * d), new THREE.Quaternion().random(), new THREE.Vector3(1, 1, 1).multiplyScalar(0.6 + r()));
        crumbs.setMatrixAt(i, m);
    }
    crumbs.castShadow = true;
    g.add(crumbs);
    return g;
}

/* ------------------------------------------------------------- garnishes */
function taperedTube(points, radius, taper, segs = 40) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const geo = new THREE.TubeGeometry(curve, segs, radius, 14, false);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    const c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
        const t = uv.getX(i);
        curve.getPointAt(t, c);
        v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(taper(t)).add(c);
        pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return { geo, curve };
}

export function pepper(color = 0xb5231b, length = 1.3, radius = 0.15) {
    const L = length / 2;
    const { geo } = taperedTube([[-L, 0, 0], [-L * 0.3, 0.05, 0.08], [L * 0.4, 0.02, -0.05], [L, -0.04, 0.06]], radius,
        (t) => Math.pow(Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.5 + 0.18), 0.8) * (t > 0.85 ? 1 - (t - 0.85) * 5.5 : 1));
    const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.2, bumpMap: bumpNoise('skin', 8), bumpScale: 0.5 });
    const g = new THREE.Group();
    g.add(shadowy(new THREE.Mesh(geo, mat)));
    const stem = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0x5b6b2a, roughness: 0.7 })));
    stem.rotation.z = Math.PI / 2 + 0.3;
    stem.position.set(-L - 0.08, 0.03, 0);
    g.add(stem);
    return g;
}

export function scatter(geo, mat, count, place, seed = 1) {
    const inst = new THREE.InstancedMesh(geo, mat, count);
    const r = rng(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
        place(r, p, s, q, i);
        inst.setMatrixAt(i, m.compose(p, q, s));
    }
    inst.castShadow = true;
    inst.receiveShadow = true;
    return inst;
}

const chickpeaGeo = () => {
    const g = new THREE.SphereGeometry(0.075, 12, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        if (y > 0.05) p.setX(i, p.getX(i) * 0.85); // the little beak of a chickpea
    }
    g.computeVertexNormals();
    return g;
};

export function garnish(kind, heightAt, R, seed, flat = false) {
    const ON = (r, p, rad) => {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * rad;
        p.set(Math.cos(a) * d, 0, Math.sin(a) * d);
        p.y = heightAt(p.x, p.z);
    };
    if (kind === 'chickpeas') {
        return scatter(chickpeaGeo(), new THREE.MeshStandardMaterial({ color: 0xc4934f, roughness: 0.55, bumpMap: bumpNoise('pea', 3), bumpScale: 0.6 }), 11,
            (r, p, s, q) => { ON(r, p, 0.78); p.y += 0.05; s.setScalar(0.9 + r() * 0.3); q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)); }, seed);
    }
    if (kind === 'peas') {
        return scatter(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0x6e9e2c, roughness: 0.3, clearcoat: 0.6 }), 26,
            (r, p, s) => { ON(r, p, 0.85); p.y += 0.035; s.setScalar(0.8 + r() * 0.4); }, seed);
    }
    if (kind === 'pepper' || kind === 'chili') {
        if (flat && kind === 'chili') {
            // a long green chili lying half-sunk in the sauce, as served on mloukhia
            // placed over the chili of the photograph: from the lower-left of the
            // plate (tip) up towards the meat (stem)
            const c = pepper(0x5f7a2a, 1.9, 0.14);
            const x = -R * 0.55, z = -R * 0.05;
            c.position.set(x, heightAt(x, z) + 0.06, z);
            c.rotation.set(0, -2.09, 0);
            c.scale.set(1, 0.7, 1);
            return c;
        }
        const g = kind === 'pepper' ? pepper(0xb5231b, 1.35, 0.17) : pepper(0x7f9d3a, 1.45, 0.1);
        const x = R * 0.12, z = -R * 0.05;
        g.position.set(x, heightAt(x, z) + (kind === 'pepper' ? 0.1 : 0.07), z);
        g.rotation.set(0, kind === 'pepper' ? 0.6 : -0.45, kind === 'pepper' ? -0.12 : 0.05);
        return g;
    }
    return null;
}

/* ------------------------------------------------------------------- brik */
function triangleShape(w, h, round = 0.12) {
    const s = new THREE.Shape();
    const A = new THREE.Vector2(-w / 2, -h / 2), B = new THREE.Vector2(w / 2, -h / 2), C = new THREE.Vector2(0, h / 2);
    const pts = [A, B, C];
    const lerp = (p, q, t) => p.clone().lerp(q, t);
    for (let i = 0; i < 3; i++) {
        const p = pts[i], prev = pts[(i + 2) % 3], next = pts[(i + 1) % 3];
        const a = lerp(p, prev, round), b = lerp(p, next, round);
        if (i === 0) s.moveTo(a.x, a.y); else s.lineTo(a.x, a.y);
        s.quadraticCurveTo(p.x, p.y, b.x, b.y);
    }
    s.closePath();
    return s;
}

/** Golden fried malsouka: smooth glaze with small blisters, no tiling. */
function malsoukaTextures() {
    const W = 1024;
    const [c, x] = makeCanvas(W);
    const [bc, bx] = makeCanvas(W);
    const g = x.createRadialGradient(W / 2, W / 2, W * 0.05, W / 2, W / 2, W * 0.62);
    g.addColorStop(0, '#d98f34');
    g.addColorStop(0.55, '#bb6c22');
    g.addColorStop(1, '#8a4512');
    x.fillStyle = g;
    x.fillRect(0, 0, W, W);
    bx.fillStyle = '#7a7a7a';
    bx.fillRect(0, 0, W, W);
    const r = rng(17);
    for (let i = 0; i < 420; i++) {
        const px = r() * W, py = r() * W, rad = 4 + r() * 20;
        const bl = x.createRadialGradient(px - rad * 0.3, py - rad * 0.3, 0, px, py, rad);
        bl.addColorStop(0, 'rgba(250,212,140,0.7)');
        bl.addColorStop(0.65, 'rgba(225,160,75,0.35)');
        bl.addColorStop(1, 'rgba(140,72,20,0.55)');
        x.fillStyle = bl;
        x.beginPath(); x.arc(px, py, rad, 0, Math.PI * 2); x.fill();
        const bb = bx.createRadialGradient(px, py, 0, px, py, rad);
        bb.addColorStop(0, '#ffffff');
        bb.addColorStop(1, 'rgba(122,122,122,0)');
        bx.fillStyle = bb;
        bx.beginPath(); bx.arc(px, py, rad, 0, Math.PI * 2); bx.fill();
    }
    for (let i = 0; i < 260; i++) { // browned specks
        x.fillStyle = `rgba(120,55,15,${0.2 + r() * 0.4})`;
        x.beginPath(); x.arc(r() * W, r() * W, 1 + r() * 3.5, 0, Math.PI * 2); x.fill();
    }
    const map = toTexture(c), bump = toTexture(bc, { srgb: false });
    for (const t of [map, bump]) { t.repeat.set(0.62, 0.62); t.offset.set(0.5, 0.5); }
    return { map, bump };
}

export function brik() {
    const g = new THREE.Group();
    const { map, bump } = malsoukaTextures();
    const top = new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 2.5, roughness: 0.6, clearcoat: 0.2, clearcoatRoughness: 0.45 });
    const side = new THREE.MeshPhysicalMaterial({ color: 0xb06c28, roughness: 0.5, clearcoat: 0.3, bumpMap: bumpNoise('blister', 23, 2), bumpScale: 1.5 });
    const w = 1.3, h = 0.98, depth = 0.08, bt = 0.07;
    const geo = new THREE.ExtrudeGeometry(triangleShape(w, h, 0.09), { depth, bevelEnabled: true, bevelThickness: bt, bevelSize: 0.07, bevelSegments: 6, curveSegments: 12 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, bt, 0);
    // puff the top skin around the filling, like a fried parcel (centroid sits at z = h/6)
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        if (y > depth * 0.6) {
            const k = Math.max(0, 1 - (x / (w * 0.42)) ** 2 - ((z - h / 6) / (h * 0.4)) ** 2);
            p.setY(i, y + 0.2 * Math.sqrt(k));
        }
    }
    geo.computeVertexNormals();

    // the whole brik behind, the cut one in front with its long edge to the guest
    const whole = shadowy(new THREE.Mesh(geo, [top, side]));
    whole.position.set(-0.42, 0.01, -0.36);
    whole.rotation.y = 0.35;
    g.add(whole);
    const open = shadowy(new THREE.Mesh(geo, [top, side]));
    open.position.set(0.35, 0.01, 0.35);
    open.rotation.y = -0.35;
    g.add(open);

    // filling spilling out of the cut edge: runny yolk, flaked tuna, capers
    const front = new THREE.Vector3(0.18, 0, 0.8);
    const yolkMat = new THREE.MeshPhysicalMaterial({ color: 0xf29a00, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x3a1800 });
    const yolk = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.26, 28, 18), yolkMat));
    yolk.scale.set(1.15, 0.45, 0.9);
    yolk.position.set(front.x + 0.1, 0.16, front.z - 0.06);
    g.add(yolk);
    const white = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 12), new THREE.MeshPhysicalMaterial({ color: 0xfbf7ee, roughness: 0.25, clearcoat: 0.5 }));
    white.scale.set(1.2, 0.18, 0.7);
    white.position.set(front.x - 0.1, 0.13, front.z - 0.1);
    g.add(white);
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), yolkMat);
    puddle.rotation.x = -Math.PI / 2;
    puddle.scale.set(1.15, 0.6, 1);
    puddle.position.set(front.x + 0.2, 0.1, front.z + 0.2);
    puddle.receiveShadow = true;
    g.add(puddle);

    const tuna = scatter(new THREE.DodecahedronGeometry(0.075, 0), new THREE.MeshStandardMaterial({ color: 0xb98a73, roughness: 0.8 }), 14,
        (r, pp, sc, q) => { pp.set(front.x - 0.45 + r() * 0.6, 0.14 + r() * 0.05, front.z - 0.05 + r() * 0.15); sc.set(1 + r(), 0.6, 0.8 + r() * 0.5); q.random(); }, 5);
    const capers = scatter(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0x55652a, roughness: 0.35, clearcoat: 0.5 }), 7,
        (r, pp) => { pp.set(front.x - 0.5 + r() * 0.9, 0.17, front.z - 0.02 + r() * 0.22); }, 6);
    g.add(tuna, capers);
    // chopped parsley sprinkled over the top of both pastries
    [whole, open].forEach((m, k) => {
        const herbs = parsley(5, 0.28, 8 + k);
        herbs.position.set(0, 0.19, h / 6);
        m.add(herbs);
    });
    return g;
}

export function parsley(count, spread, seed) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.05, 0.04, 0.06, 0.1, 0, 0.14);
    shape.bezierCurveTo(-0.06, 0.1, -0.05, 0.04, 0, 0);
    const geo = new THREE.ShapeGeometry(shape, 4);
    geo.rotateX(-Math.PI / 2);
    return scatter(geo, new THREE.MeshStandardMaterial({ color: 0x3f7a22, roughness: 0.6, side: THREE.DoubleSide }), count,
        (r, p, s, q) => { const a = r() * Math.PI * 2, d = spread * (0.3 + r() * 0.7); p.set(Math.cos(a) * d, 0.25, Math.sin(a) * d); s.setScalar(0.8 + r() * 0.8); q.setFromEuler(new THREE.Euler(r() * 0.4, r() * 6.3, r() * 0.4)); }, seed);
}

/* --------------------------------------------------------------- makroudh */
export function makroudh() {
    const g = new THREE.Group();
    const s = new THREE.Shape();
    s.moveTo(-0.44, 0); s.lineTo(0, 0.27); s.lineTo(0.44, 0); s.lineTo(0, -0.27); s.closePath();
    const depth = 0.2, bt = 0.04;
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bt, bevelSize: 0.035, bevelSegments: 3 });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, bt, 0);
    const side = makroudhSide();
    side.repeat.set(1, 1 / (depth + bt * 2));
    side.offset.set(0, -(1 - depth - bt) / (depth + bt * 2));
    const cap = new THREE.MeshPhysicalMaterial({ color: 0xa8571b, roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.2, bumpMap: bumpNoise('semolina', 41, 2), bumpScale: 2 });
    const wall = new THREE.MeshPhysicalMaterial({ map: side, roughness: 0.45, clearcoat: 0.6 });

    const layout = [
        [-0.5, 0, -0.35, 0.1], [0.45, 0, -0.4, -0.2], [0, 0, 0.1, 1.4], [-0.6, 0, 0.45, -0.3], [0.55, 0, 0.42, 0.3],
        [0.0, 0.29, -0.2, 0.25, 0.18], [-0.25, 0.29, 0.3, 1.2, -0.12], [0.3, 0.29, 0.25, -0.5, 0.1], [0.05, 0.56, 0.05, 0.7, 0.08],
    ];
    const seedGeo = new THREE.SphereGeometry(0.022, 7, 5);
    const seedMat = new THREE.MeshStandardMaterial({ color: 0xe9d29e, roughness: 0.6 });
    layout.forEach(([x, y, z, ry, tilt = 0], i) => {
        const piece = new THREE.Group();
        piece.add(shadowy(new THREE.Mesh(geo, [cap, wall])));
        piece.add(scatter(seedGeo, seedMat, 34, (r, p, sc, q) => {
            let px, pz;
            do { px = (r() * 2 - 1) * 0.42; pz = (r() * 2 - 1) * 0.26; } while (Math.abs(px) / 0.42 + Math.abs(pz) / 0.26 > 0.95);
            p.set(px, depth + bt * 2 + 0.008, pz);
            sc.set(1, 0.42, 0.62);
            q.setFromEuler(new THREE.Euler(0, r() * 6.3, 0));
        }, 50 + i));
        piece.position.set(x, y + 0.075, z);
        piece.rotation.set(tilt, ry, tilt * 0.5);
        g.add(piece);
    });
    return g;
}

/* ------------------------------------------------------------- bambalouni */
export function bambalouni() {
    const g = new THREE.Group();
    const [c, x] = makeCanvas(32, 256);
    const grad = x.createLinearGradient(0, 0, 0, 256);
    [[0, '#efc27e'], [0.1, '#c98235'], [0.25, '#a8601f'], [0.4, '#c98235'], [0.5, '#dca055'], [0.6, '#c98235'], [0.75, '#9f581c'], [0.9, '#c98235'], [1, '#efc27e']]
        .forEach(([t, col]) => grad.addColorStop(t, col));
    x.fillStyle = grad;
    x.fillRect(0, 0, 32, 256);
    const map = toTexture(c);
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.62, bumpMap: bumpNoise('dough', 61, 2), bumpScale: 2.5 });
    const R = 0.48, rT = 0.22;
    const geo = new THREE.TorusGeometry(R, rT, 22, quality.segments);
    geo.rotateX(-Math.PI / 2);
    const sugarGeo = new THREE.BoxGeometry(0.014, 0.014, 0.014);
    const sugarMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const donut = (px, py, pz, rx, rz, seed) => {
        const d = new THREE.Group();
        d.add(shadowy(new THREE.Mesh(geo, mat)));
        d.add(scatter(sugarGeo, sugarMat, Math.round(260 * quality.particles), (r, p, s, q) => {
            const u = r() * Math.PI * 2, v = Math.acos(1 - r() * 1.2) * (r() > 0.5 ? 1 : 0.6);
            p.set((R + (rT + 0.005) * Math.cos(v)) * Math.cos(u), (rT + 0.005) * Math.sin(v), (R + (rT + 0.005) * Math.cos(v)) * Math.sin(u));
            s.setScalar(0.6 + r() * 1.2);
            q.random();
        }, seed));
        d.position.set(px, py, pz);
        d.rotation.set(rx, 0, rz);
        g.add(d);
    };
    donut(-0.55, 0.22, 0.25, 0, 0, 71);
    donut(0.62, 0.22, -0.15, 0.04, 0, 72);
    donut(0.05, 0.52, 0.05, 0.25, 0.32, 73);
    return g;
}

/* ------------------------------------------------------------- kaak warka */
export function kaakWarka() {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xf1e8d4, roughness: 0.78, sheen: 0.6, sheenColor: new THREE.Color(0xfff6e6), bumpMap: bumpNoise('flour', 81), bumpScale: 0.8 });
    const paste = new THREE.MeshStandardMaterial({ color: 0xdcb66d, roughness: 0.9, bumpMap: bumpNoise('almond', 82, 3), bumpScale: 2 });
    const ring = new THREE.TorusGeometry(0.36, 0.105, 18, quality.segments);
    ring.rotateX(-Math.PI / 2);
    const positions = [[-0.55, -0.35, 0.1], [0.3, -0.55, -0.2], [0.75, 0.2, 0.15], [-0.15, 0.45, -0.1], [-0.8, 0.45, 0.2]];
    positions.forEach(([x, z, tilt]) => {
        const m = shadowy(new THREE.Mesh(ring, mat));
        m.position.set(x, 0.17, z);
        m.rotation.set(tilt * 0.3, 0, tilt * 0.4);
        g.add(m);
    });
    // a broken ring showing the almond paste inside
    const arc = new THREE.TorusGeometry(0.36, 0.105, 18, 40, Math.PI * 1.05);
    const half = shadowy(new THREE.Mesh(arc, mat));
    const cutGeo = new THREE.CircleGeometry(0.1, 20);
    paste.side = THREE.DoubleSide;
    const caps = [0, Math.PI * 1.05].map((a) => {
        const cap = new THREE.Mesh(cutGeo, paste);
        cap.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0);
        cap.lookAt(cap.position.x - Math.sin(a), cap.position.y + Math.cos(a), 0);
        return cap;
    });
    const [capA, capB] = caps;
    const hg = new THREE.Group();
    hg.add(half, capA, capB);
    hg.rotation.set(-Math.PI / 2 + 0.25, 0, 0.9);
    hg.position.set(0.35, 0.36, 0.25);
    g.add(hg);
    return g;
}

/* --------------------------------------------------------- assida zgougou */
export function assida(photo) {
    const g = new THREE.Group();
    const fill = new THREE.LatheGeometry(
        [[0.0005, 0.36], [0.4, 0.37], [0.74, 0.39], [1.0, 0.5], [1.1, 0.62], [1.13, 0.9], [0.0005, 0.9]].map(([x, y]) => new THREE.Vector2(x, y)),
        quality.segments,
    );
    const cream = new THREE.Mesh(fill, new THREE.MeshStandardMaterial({ color: 0x4a2716, roughness: 0.5 }));
    cream.receiveShadow = true;
    g.add(cream);
    const top = reliefDisc(photo, 1.13, { dome: 0.07, relief: 0.07, gloss: true });
    top.mesh.position.y = 0.9;
    g.add(top.mesh);
    // custard dome and a ring of whole almonds
    const custard = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.33, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshPhysicalMaterial({ color: 0xf4efe2, roughness: 0.25, clearcoat: 0.6 })));
    custard.scale.y = 0.45;
    custard.position.y = 0.93;
    g.add(custard);
    g.add(scatter(new THREE.SphereGeometry(0.1, 14, 10), new THREE.MeshStandardMaterial({ color: 0xb4733d, roughness: 0.55, bumpMap: bumpNoise('almondskin', 91), bumpScale: 1 }), 9,
        (r, p, s, q, i) => {
            const a = (i / 9) * Math.PI * 2;
            p.set(Math.cos(a) * 0.68, 0.97, Math.sin(a) * 0.68);
            s.set(1.1, 0.42, 0.62);
            q.setFromEuler(new THREE.Euler(0, -a + 0.3, 0.1));
        }, 92));
    const sprinkles = ['#e05a87', '#7fbf4a', '#f2f2f2', '#f3c63c'];
    sprinkles.forEach((col, k) => g.add(scatter(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 }), 7,
        (r, p) => { const a = r() * Math.PI * 2, d = 0.38 + r() * 0.65; p.set(Math.cos(a) * d, 0.96, Math.sin(a) * d); }, 95 + k)));
    return g;
}

export { cropPhoto };
