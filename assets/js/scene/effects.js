import * as THREE from 'three';
import { quality } from '../core/quality.js';

/**
 * Steam: soft additive sprites rising and curling above a hot dish.
 * All motion is computed in the vertex shader from a single time uniform.
 */
export function steam() {
    const count = Math.round(70 * quality.particles);
    const geo = new THREE.BufferGeometry();
    const seed = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
        seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 4));
    const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
            uTime: { value: 0 },
            uStrength: { value: 0 },
            uRadius: { value: 1 },
            uSize: { value: 260 * Math.min(window.devicePixelRatio, 2) },
        },
        vertexShader: /* glsl */`
            attribute vec4 seed;
            uniform float uTime, uRadius, uSize;
            varying float vLife;
            void main() {
                float life = fract(uTime * (0.08 + seed.w * 0.06) + seed.z);
                vLife = life;
                float a = seed.x * 6.2831;
                float r = sqrt(seed.y) * uRadius * 0.75;
                vec3 p = vec3(cos(a) * r, life * 2.6, sin(a) * r);
                p.x += sin(life * 5.0 + seed.z * 10.0) * 0.25 * life;
                p.z += cos(life * 4.0 + seed.x * 10.0) * 0.25 * life;
                vec4 mv = modelViewMatrix * vec4(p, 1.0);
                gl_Position = projectionMatrix * mv;
                gl_PointSize = uSize * (0.35 + life) / -mv.z;
            }`,
        fragmentShader: /* glsl */`
            uniform float uStrength;
            varying float vLife;
            void main() {
                vec2 c = gl_PointCoord - 0.5;
                float d = length(c);
                float a = smoothstep(0.5, 0.0, d) * smoothstep(0.0, 0.18, vLife) * (1.0 - vLife);
                gl_FragColor = vec4(vec3(1.0, 0.96, 0.9), a * 0.09 * uStrength);
            }`,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 5;
    return points;
}

/**
 * A burst of spice dust (paprika, cumin, turmeric) thrown up when a new dish lands.
 */
export function spiceBurst() {
    const count = Math.round(160 * quality.particles);
    const geo = new THREE.BufferGeometry();
    const dir = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [new THREE.Color(0xb3361b), new THREE.Color(0x7a4b23), new THREE.Color(0xd9a12b), new THREE.Color(0xe8d6a8)];
    for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2, up = 0.4 + Math.random() * 0.9, sp = 0.6 + Math.random() * 1.6;
        dir.set([Math.cos(a) * sp, up * sp * 1.4, Math.sin(a) * sp], i * 3);
        palette[i % 4].toArray(col, i * 3);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute('dir', new THREE.Float32BufferAttribute(dir, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uT: { value: 1 }, uSize: { value: 40 * Math.min(window.devicePixelRatio, 2) } },
        vertexShader: /* glsl */`
            attribute vec3 dir;
            attribute vec3 color;
            uniform float uT, uSize;
            varying vec3 vColor;
            varying float vA;
            void main() {
                vColor = color;
                vec3 p = dir * uT * 1.6;
                p.y -= 2.8 * uT * uT;
                p.y += 0.4;
                vA = 1.0 - uT;
                vec4 mv = modelViewMatrix * vec4(p, 1.0);
                gl_Position = projectionMatrix * mv;
                gl_PointSize = uSize / -mv.z;
            }`,
        fragmentShader: /* glsl */`
            varying vec3 vColor;
            varying float vA;
            void main() {
                float d = length(gl_PointCoord - 0.5);
                if (d > 0.5) discard;
                gl_FragColor = vec4(vColor, vA);
            }`,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.visible = false;
    return points;
}
