import * as THREE from 'three';

/**
 * Every surface in Sofrania is painted at runtime on a canvas: wood, halfa mats,
 * Nabeul ceramics, fried pastry. Only the 15 dish photographs come from disk.
 */
let anisotropy = 4;
export const setAnisotropy = (v) => { anisotropy = v; };

export function rng(seed = 1) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export function makeCanvas(w, h = w) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return [c, c.getContext('2d', { willReadFrequently: false })];
}

export function toTexture(canvas, { srgb = true, repeat = null } = {}) {
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = anisotropy;
    if (repeat) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(repeat[0], repeat[1]);
    }
    return t;
}

const cache = new Map();
const once = (key, make) => {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key);
};

/** Speckle noise used as bump on food, pastry and clay. */
function speckle(ctx, w, h, count, colors, sizes, seed) {
    const r = rng(seed);
    for (let i = 0; i < count; i++) {
        ctx.fillStyle = colors[Math.floor(r() * colors.length)];
        ctx.globalAlpha = 0.25 + r() * 0.6;
        const s = sizes[0] + r() * (sizes[1] - sizes[0]);
        ctx.beginPath();
        ctx.ellipse(r() * w, r() * h, s, s * (0.5 + r() * 0.6), r() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------- wood */
export const woodTextures = () => once('wood', () => {
    const W = 1024;
    const [c, x] = makeCanvas(W);
    const [b, bx] = makeCanvas(W);
    const r = rng(7);
    const g = x.createLinearGradient(0, 0, W, W);
    g.addColorStop(0, '#3a2416');
    g.addColorStop(1, '#2a180e');
    x.fillStyle = g;
    x.fillRect(0, 0, W, W);
    bx.fillStyle = '#808080';
    bx.fillRect(0, 0, W, W);

    for (let i = 0; i < 520; i++) {
        const y0 = r() * W;
        const amp = 3 + r() * 10;
        const f = 0.004 + r() * 0.01;
        const ph = r() * 10;
        const light = r() > 0.55;
        x.strokeStyle = light ? `rgba(150,96,58,${0.05 + r() * 0.12})` : `rgba(14,7,3,${0.08 + r() * 0.2})`;
        bx.strokeStyle = light ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
        x.lineWidth = bx.lineWidth = 0.6 + r() * 3;
        x.beginPath();
        bx.beginPath();
        for (let px = -10; px <= W + 10; px += 12) {
            const py = y0 + Math.sin(px * f + ph) * amp + Math.sin(px * f * 3.1 + ph) * amp * 0.25;
            if (px < 0) { x.moveTo(px, py); bx.moveTo(px, py); } else { x.lineTo(px, py); bx.lineTo(px, py); }
        }
        x.stroke();
        bx.stroke();
    }
    // plank seams
    for (let p = 0; p <= 4; p++) {
        const y = (p * W) / 4;
        x.fillStyle = 'rgba(5,2,1,0.85)';
        x.fillRect(0, y - 2, W, 4);
        bx.fillStyle = '#111';
        bx.fillRect(0, y - 3, W, 6);
    }
    // knots
    for (let k = 0; k < 5; k++) {
        const kx = r() * W, ky = r() * W;
        for (let ring = 0; ring < 9; ring++) {
            x.strokeStyle = `rgba(20,10,4,${0.25 - ring * 0.02})`;
            x.lineWidth = 2;
            x.beginPath();
            x.ellipse(kx, ky, 6 + ring * 5, 3 + ring * 2.2, 0, 0, Math.PI * 2);
            x.stroke();
        }
    }
    return { map: toTexture(c, { repeat: [3, 3] }), bump: toTexture(b, { srgb: false, repeat: [3, 3] }) };
});

/* ------------------------------------------------- halfa / mergoum placemat */
export const matTexture = (palette = ['#c9a56a', '#b48a4f', '#dcc08a'], accent = '#9b2f22', seed = 3) => once(`mat${accent}${seed}`, () => {
    const W = 1024;
    const [c, x] = makeCanvas(W);
    const r = rng(seed);
    const cx = W / 2;
    x.fillStyle = palette[0];
    x.fillRect(0, 0, W, W);
    const coil = 9;
    for (let rad = 4, i = 0; rad < W / 2; rad += coil, i++) {
        const band = (i % 11 === 6 || i % 11 === 7) ? accent : (i % 23 === 15 ? '#2f4d3a' : palette[i % palette.length]);
        x.strokeStyle = band;
        x.lineWidth = coil - 1.5;
        x.beginPath();
        x.arc(cx, cx, rad, 0, Math.PI * 2);
        x.stroke();
        // stitches binding the coil
        const n = Math.floor(rad * 0.45);
        x.strokeStyle = 'rgba(70,45,20,0.45)';
        x.lineWidth = 1.2;
        for (let s = 0; s < n; s++) {
            const a = (s / n) * Math.PI * 2 + i * 0.3;
            x.beginPath();
            x.moveTo(cx + Math.cos(a) * (rad - coil / 2), cx + Math.sin(a) * (rad - coil / 2));
            x.lineTo(cx + Math.cos(a + 0.012) * (rad + coil / 2), cx + Math.sin(a + 0.012) * (rad + coil / 2));
            x.stroke();
        }
    }
    speckle(x, W, W, 3000, ['rgba(255,240,200,0.4)', 'rgba(60,35,10,0.35)'], [0.5, 1.6], seed);
    return toTexture(c);
});

/* -------------------------------------------------------- ceramic bands */
/**
 * A texture for a lathe vessel. v runs along the profile (0 = outer foot,
 * 1 = inner centre), u runs around. `bands` paints decoration between profile
 * fractions.
 */
export function ceramicTexture(key, base, paint) {
    return once(`cer-${key}`, () => {
        const [c, x] = makeCanvas(1024, 512);
        x.fillStyle = base;
        x.fillRect(0, 0, 1024, 512);
        paint(x, 1024, 512);
        return toTexture(c);
    });
}

export function zigzagBand(x, W, H, v0, v1, color, count = 48, fill = true) {
    const y0 = (1 - v1) * H, y1 = (1 - v0) * H; // canvas y is flipped against v
    const step = W / count;
    x.fillStyle = color;
    x.strokeStyle = color;
    for (let i = 0; i < count; i++) {
        x.beginPath();
        x.moveTo(i * step, y1);
        x.lineTo(i * step + step / 2, y0);
        x.lineTo((i + 1) * step, y1);
        x.closePath();
        if (fill) x.fill(); else x.stroke();
    }
}

export function lineBand(x, W, H, v, color, width = 3) {
    x.fillStyle = color;
    x.fillRect(0, (1 - v) * H - width / 2, W, width);
}

export function diamondBand(x, W, H, v0, v1, color, inner, count = 10) {
    const y0 = (1 - v1) * H, y1 = (1 - v0) * H, ym = (y0 + y1) / 2;
    const step = W / count;
    for (let i = 0; i < count; i++) {
        const cx = i * step + step / 2;
        const hw = (y1 - y0) * 0.75;
        x.fillStyle = color;
        x.beginPath();
        x.moveTo(cx - hw, ym); x.lineTo(cx, y0); x.lineTo(cx + hw, ym); x.lineTo(cx, y1); x.closePath();
        x.fill();
        x.fillStyle = inner;
        x.fillRect(cx - hw * 0.28, ym - hw * 0.28, hw * 0.56, hw * 0.56);
        // little rays
        x.strokeStyle = color;
        x.lineWidth = 1.5;
        for (let k = -3; k <= 3; k++) {
            x.beginPath();
            x.moveTo(cx - hw + Math.abs(k) * 2, ym + k * 2.5);
            x.lineTo(cx - hw - 7, ym + k * 4);
            x.moveTo(cx + hw - Math.abs(k) * 2, ym + k * 2.5);
            x.lineTo(cx + hw + 7, ym + k * 4);
            x.stroke();
        }
    }
}

/* ------------------------------------------------------- food surfaces */
export const friedTexture = (key, base, dark, light, seed = 11) => once(`fried${key}`, () => {
    const W = 512;
    const [c, x] = makeCanvas(W);
    x.fillStyle = base;
    x.fillRect(0, 0, W, W);
    speckle(x, W, W, 900, [dark, light, base], [2, 14], seed);
    speckle(x, W, W, 1600, [dark], [0.6, 2.5], seed + 1);
    return toTexture(c);
});

export const bumpNoise = (key, seed = 5, scale = 1) => once(`bump${key}`, () => {
    const W = 256;
    const [c, x] = makeCanvas(W);
    x.fillStyle = '#808080';
    x.fillRect(0, 0, W, W);
    speckle(x, W, W, 1400 * scale, ['#ffffff', '#000000', '#a0a0a0', '#505050'], [1, 6], seed);
    return toTexture(c, { srgb: false });
});

/** Dough / filling / dough stripes used on the cut sides of makroudh. */
export const makroudhSide = () => once('mkside', () => {
    const [c, x] = makeCanvas(64, 256);
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#9a4e14');
    g.addColorStop(0.3, '#b9681e');
    g.addColorStop(0.36, '#2b1208');
    g.addColorStop(0.64, '#3a180a');
    g.addColorStop(0.7, '#b9681e');
    g.addColorStop(1, '#8e4511');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 256);
    speckle(x, 64, 256, 300, ['rgba(255,200,120,0.5)', 'rgba(40,15,5,0.6)'], [0.5, 2], 4);
    const t = toTexture(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
});

/** Speckled egg-and-herb crumb for the cut sides of the Tunisian tajine. */
export const tajineSide = () => once('tjside', () => {
    const W = 512;
    const [c, x] = makeCanvas(W);
    x.fillStyle = '#e6d39a';
    x.fillRect(0, 0, W, W);
    speckle(x, W, W, 700, ['#3f6b25', '#2d4e19', '#5c8a34'], [1, 4], 21);
    speckle(x, W, W, 220, ['#f4ead2', '#efe0bb'], [6, 18], 22);
    const g = x.createLinearGradient(0, 0, 0, 60);
    g.addColorStop(0, 'rgba(150,70,20,0.95)');
    g.addColorStop(1, 'rgba(150,70,20,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, 60);
    return toTexture(c);
});

/* -------------------------------------------------- photograph crops */
/**
 * Crops a dish photograph into a square canvas (the visible food only) and
 * returns its texture plus a small luminance grid used to sculpt the 3D relief.
 */
export function cropPhoto(img, crop, aspect = 1, size = 512) {
    const min = Math.min(img.naturalWidth, img.naturalHeight);
    // `ry` (optional) gives an oval crop for photos shot at an angle: the oval
    // food area is stretched back into the round / rectangular 3D surface.
    const rh = (crop.ry ?? crop.r) * min;
    const rw = crop.r * min * aspect;
    const sx = Math.max(0, crop.x * img.naturalWidth - rw);
    const sy = Math.max(0, crop.y * img.naturalHeight - rh);
    const sw = Math.min(img.naturalWidth - sx, rw * 2);
    const sh = Math.min(img.naturalHeight - sy, rh * 2);

    const W = size, H = Math.round(size / aspect);
    const [c, x] = makeCanvas(W, H);
    x.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);

    const G = 96;
    const [hc, hx] = makeCanvas(G, Math.round(G / aspect));
    hx.filter = 'blur(1.2px)';
    hx.drawImage(c, 0, 0, hc.width, hc.height);
    const px = hx.getImageData(0, 0, hc.width, hc.height).data;
    const lum = new Float32Array(hc.width * hc.height);
    for (let i = 0; i < lum.length; i++) {
        lum[i] = (px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114) / 255;
    }
    const sample = (u, v) => {
        const gx = Math.min(hc.width - 1, Math.max(0, u * (hc.width - 1)));
        const gy = Math.min(hc.height - 1, Math.max(0, (1 - v) * (hc.height - 1)));
        const x0 = Math.floor(gx), y0 = Math.floor(gy);
        const x1 = Math.min(hc.width - 1, x0 + 1), y1 = Math.min(hc.height - 1, y0 + 1);
        const fx = gx - x0, fy = gy - y0;
        const a = lum[y0 * hc.width + x0], b = lum[y0 * hc.width + x1];
        const cc = lum[y1 * hc.width + x0], d = lum[y1 * hc.width + x1];
        return (a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + d * fx) * fy;
    };

    const map = toTexture(c);
    const bump = toTexture(c, { srgb: false });
    return { map, bump, sample };
}
