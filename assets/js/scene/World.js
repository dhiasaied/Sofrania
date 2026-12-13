import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { quality } from '../core/quality.js';
import { setAnisotropy } from '../core/textures.js';
import { DishFactory } from './DishFactory.js';
import { table, mat, tableProps, floatingIngredients } from './props.js';
import { steam, spiceBurst } from './effects.js';

const FOG = 0x0e0907;

/**
 * The whole 3D table: one renderer, one scene, one camera rig.
 *
 * Modes
 *  - hero / chapter: a single dish on the halfa mat, swapped with a lift-spin-drop.
 *  - sofra: the fifteen dishes laid out on a large round mat; drag to turn it,
 *    tap a dish to open it.
 */
export class World {
    constructor(canvas, dishes, images) {
        this.canvas = canvas;
        this.dishes = dishes;
        this.factory = new DishFactory(images);
        this.listeners = { pick: new Set(), hover: new Set() };

        const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.antialias, alpha: true, powerPreference: 'high-performance' });
        r.setPixelRatio(quality.dpr);
        r.outputColorSpace = THREE.SRGBColorSpace;
        r.toneMapping = THREE.ACESFilmicToneMapping;
        r.toneMappingExposure = 1.08;
        r.shadowMap.enabled = quality.shadows;
        r.shadowMap.type = THREE.PCFShadowMap;
        setAnisotropy(Math.min(8, r.capabilities.getMaxAnisotropy()));

        const scene = this.scene = new THREE.Scene();
        scene.fog = new THREE.Fog(FOG, 9, 26);
        const pmrem = new THREE.PMREMGenerator(r);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.38;
        pmrem.dispose();

        this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
        // camera rig: spherical around a target, plus a screen-space shift so the
        // dish can sit beside the text without changing perspective.
        this.rig = { theta: 0.35, phi: 0.95, dist: 9.5, ty: 0.4, tx: 0, tz: 0, shiftX: 0, shiftY: 0, fov: 34 };
        this.pointer = new THREE.Vector2();
        this.pointerSmooth = new THREE.Vector2();

        this.lights();
        this.buildTable();

        this.stage = new THREE.Group(); // holds the single featured dish
        scene.add(this.stage);
        this.steam = steam();
        this.burst = spiceBurst();
        scene.add(this.steam, this.burst);
        this.floaters = floatingIngredients();
        scene.add(this.floaters);

        this.current = null;
        this.currentIndex = -1;
        this.spin = { angle: 0, vel: 0, drag: false };
        this.sofra = null;
        this.sofraState = { angle: 0, vel: 0, scroll: 0 };
        this.hovered = null;
        this.mode = 'hero';

        this.raycaster = new THREE.Raycaster();
        this.bindPointer();
        this.resize = this.resize.bind(this);
        window.addEventListener('resize', this.resize);
        this.resize();
        this.timer = new THREE.Timer();
    }

    on(evt, fn) { this.listeners[evt].add(fn); }
    emit(evt, payload) { this.listeners[evt].forEach((fn) => fn(payload)); }

    lights() {
        const s = this.scene;
        s.add(new THREE.HemisphereLight(0xffe2c4, 0x1a0e08, 0.55));
        const key = this.key = new THREE.SpotLight(0xffd3a1, 160, 30, 0.55, 0.65, 1.6);
        key.position.set(4.5, 9, 4);
        key.target.position.set(0, 0, 0);
        key.castShadow = quality.shadows;
        key.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
        key.shadow.bias = -0.0002;
        key.shadow.normalBias = 0.02;
        key.shadow.radius = 4;
        s.add(key, key.target);
        this.rim = new THREE.DirectionalLight(0xff9a5a, 1.6);
        this.rim.position.set(-6, 4, -6);
        s.add(this.rim);
        const fill = new THREE.PointLight(0x9fb8ff, 6, 14, 2);
        fill.position.set(-5, 3, 5);
        s.add(fill);
        // warm bounce off the table, under the dish
        this.glow = new THREE.PointLight(0xff7a3a, 4, 5, 2);
        this.glow.position.set(0, 0.6, 0);
        s.add(this.glow);
    }

    buildTable() {
        this.scene.add(table());
        this.mat = mat(2.45);
        this.scene.add(this.mat);
        this.props = tableProps();
        this.scene.add(this.props);
        this.bigMat = mat(6.2, '#2f4d3a', 8);
        this.bigMat.scale.setScalar(0.001);
        this.bigMat.position.y = 0.012;
        this.scene.add(this.bigMat);
    }

    /* ------------------------------------------------------------ dishes */
    showDish(index, { instant = false } = {}) {
        if (index === this.currentIndex) return;
        const dir = index > this.currentIndex ? 1 : -1;
        this.currentIndex = index;
        const dish = this.dishes[index];
        const next = this.factory.build(dish, index);
        const old = this.current;
        this.current = next;
        this.stage.add(next);

        const accent = new THREE.Color(dish.accent);
        gsap.to(this.rim.color, { r: accent.r * 0.6 + 0.4, g: accent.g * 0.6 + 0.25, b: accent.b * 0.6 + 0.15, duration: 1.2 });
        gsap.to(this.glow.color, { r: accent.r, g: accent.g, b: accent.b, duration: 1.2 });
        gsap.to(this.steam.material.uniforms.uStrength, { value: next.userData.hot ? 1 : 0, duration: 1.5 });
        this.steam.position.y = next.userData.top;
        this.steam.material.uniforms.uRadius.value = Math.min(1.3, next.userData.radius);

        if (old) {
            gsap.killTweensOf([old.position, old.rotation, old.scale]);
            gsap.to(old.position, { y: instant ? 0 : 1.6, x: -dir * 2.5, duration: instant ? 0 : 0.7, ease: 'power2.in' });
            gsap.to(old.rotation, { y: old.rotation.y - dir * 1.4, z: dir * 0.3, duration: instant ? 0 : 0.7, ease: 'power2.in' });
            gsap.to(old.scale, {
                x: 0.001, y: 0.001, z: 0.001, duration: instant ? 0 : 0.7, ease: 'power2.in',
                onComplete: () => this.dispose(old),
            });
        }
        if (instant || quality.reducedMotion) return;
        next.position.set(dir * 2.2, 3.2, 0);
        next.rotation.set(0, dir * 1.2, -dir * 0.25);
        next.scale.setScalar(0.55);
        const tl = gsap.timeline({ delay: old ? 0.28 : 0 });
        tl.to(next.position, { x: 0, duration: 0.85, ease: 'power3.out' }, 0)
            .to(next.position, { y: 0, duration: 0.85, ease: 'bounce.out' }, 0)
            .to(next.rotation, { y: 0, z: 0, duration: 1.1, ease: 'power3.out' }, 0)
            .to(next.scale, { x: 1, y: 1, z: 1, duration: 0.9, ease: 'back.out(1.6)' }, 0)
            .add(() => this.puff(), 0.42);
        this.spin.angle = 0;
    }

    puff() {
        const b = this.burst;
        b.visible = true;
        b.position.set(0, 0.1, 0);
        gsap.fromTo(b.material.uniforms.uT, { value: 0 }, { value: 1, duration: 1.3, ease: 'power1.out', onComplete: () => { b.visible = false; } });
        gsap.fromTo(this.mat.scale, { x: 1, z: 1 }, { x: 1.04, z: 1.04, duration: 0.12, yoyo: true, repeat: 1 });
    }

    dispose(group) {
        group.removeFromParent();
        group.traverse((o) => {
            if (o.geometry) o.geometry.dispose();
            // materials and crop textures are cached / shared: leave them
        });
    }

    /* --------------------------------------------------------- sofra ring */
    buildSofra() {
        if (this.sofra) return this.sofra;
        const ring = new THREE.Group();
        const R = quality.mobile ? 3.9 : 4.3;
        this.dishes.forEach((dish, i) => {
            const holder = new THREE.Group();
            const d = this.factory.build(dish, i);
            const s = 1.0 / Math.max(1.4, d.userData.radius) * 0.85;
            d.scale.setScalar(s);
            const a = (i / this.dishes.length) * Math.PI * 2;
            holder.position.set(Math.cos(a) * R, 0.03, Math.sin(a) * R);
            holder.rotation.y = -a + Math.PI / 2;
            holder.add(d);
            holder.userData = { slug: dish.slug, index: i, dish: d, lift: 0 };
            d.userData.proxy.userData.holder = holder;
            ring.add(holder);
        });
        // centre piece: a big clay gsaa of couscous, as at a family sofra
        const centre = this.factory.build(this.dishes[0], 0);
        centre.scale.setScalar(1.05);
        ring.add(centre);
        centre.userData.proxy.userData.holder = { userData: { slug: this.dishes[0].slug, index: 0, dish: centre, lift: 0 } };
        ring.scale.setScalar(0.001);
        ring.visible = false;
        this.scene.add(ring);
        this.sofra = ring;
        return ring;
    }

    setMode(mode) {
        if (mode === this.mode) return;
        this.mode = mode;
        const sofra = mode === 'sofra';
        if (sofra) this.buildSofra();
        const d = 1.1;
        if (this.sofra) {
            this.sofra.visible = true;
            gsap.to(this.sofra.scale, { x: sofra ? 1 : 0.001, y: sofra ? 1 : 0.001, z: sofra ? 1 : 0.001, duration: d, ease: sofra ? 'back.out(1.2)' : 'power2.in', onComplete: () => { if (!sofra) this.sofra.visible = false; } });
        }
        gsap.to(this.bigMat.scale, { x: sofra ? 1 : 0.001, y: 1, z: sofra ? 1 : 0.001, duration: d, ease: 'power3.inOut' });
        gsap.to(this.stage.scale, { x: sofra ? 0.001 : 1, y: sofra ? 0.001 : 1, z: sofra ? 0.001 : 1, duration: d * 0.8, ease: 'power3.inOut' });
        gsap.to(this.mat.scale, { x: sofra ? 0.001 : 1, z: sofra ? 0.001 : 1, duration: d * 0.8, ease: 'power3.inOut' });
        gsap.to(this.props.position, { y: sofra ? -1.2 : 0, duration: d, ease: 'power3.inOut' });
        gsap.to(this.props.scale, { x: sofra ? 1.6 : 1, z: sofra ? 1.6 : 1, duration: d, ease: 'power3.inOut' });
        gsap.to(this.steam.material.uniforms.uStrength, { value: sofra || !this.current?.userData.hot ? 0 : 1, duration: 0.8 });
    }

    /* ------------------------------------------------------------- camera */
    moveCamera(pose, duration = 1.6) {
        gsap.to(this.rig, { ...pose, duration, ease: 'power3.inOut', overwrite: 'auto' });
    }

    resize() {
        const w = window.innerWidth, h = window.innerHeight;
        this.renderer.setSize(w, h, false);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.width = w;
        this.height = h;
    }

    applyRig() {
        const k = this.rig, c = this.camera;
        const ps = this.pointerSmooth;
        const theta = k.theta + ps.x * 0.06; // pointer parallax
        const phi = Math.min(1.45, Math.max(0.25, k.phi - ps.y * 0.04));
        c.position.set(
            k.tx + k.dist * Math.sin(phi) * Math.sin(theta),
            k.ty + k.dist * Math.cos(phi),
            k.tz + k.dist * Math.sin(phi) * Math.cos(theta),
        );
        c.lookAt(k.tx, k.ty, k.tz);
        // fog follows the camera distance so far shots (the sofra) stay readable
        this.scene.fog.near = k.dist * 0.95;
        this.scene.fog.far = k.dist * 2.7;
        if (c.fov !== k.fov) c.fov = k.fov;
        const w = this.width, h = this.height;
        c.setViewOffset(w, h, -k.shiftX * w, -k.shiftY * h, w, h);
        c.updateProjectionMatrix();
    }

    /* ------------------------------------------------------------ pointer */
    bindPointer() {
        const el = this.canvas;
        let downX = 0, downY = 0, lastX = 0, moved = 0, downAt = 0;
        el.addEventListener('pointerdown', (e) => {
            downX = lastX = e.clientX; downY = e.clientY; moved = 0; downAt = performance.now();
            this.spin.drag = true;
        });
        window.addEventListener('pointermove', (e) => {
            this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
            if (this.spin.drag) {
                const dx = e.clientX - lastX;
                lastX = e.clientX;
                moved += Math.abs(dx);
                if (this.mode === 'sofra') this.sofraState.vel = dx * 0.0035;
                else this.spin.vel = dx * 0.006;
            } else if (e.pointerType === 'mouse') {
                this.updateHover(e);
            }
        });
        const up = (e) => {
            if (!this.spin.drag) return;
            this.spin.drag = false;
            const tap = moved < 8 && Math.abs(e.clientY - downY) < 8 && performance.now() - downAt < 450;
            if (tap) {
                const hit = this.pick(e);
                if (hit) this.emit('pick', hit);
            }
        };
        window.addEventListener('pointerup', up);
        window.addEventListener('pointercancel', () => { this.spin.drag = false; });
    }

    pick(e) {
        const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
        this.raycaster.setFromCamera(ndc, this.camera);
        const targets = [];
        if (this.mode === 'sofra' && this.sofra) this.sofra.traverse((o) => { if (o.userData.holder) targets.push(o); });
        else if (this.current) targets.push(this.current.userData.proxy);
        const hit = this.raycaster.intersectObjects(targets, false)[0];
        if (!hit) return null;
        return { slug: hit.object.userData.slug ?? hit.object.userData.holder?.userData.slug, x: e.clientX, y: e.clientY };
    }

    updateHover(e) {
        const hit = this.pick(e);
        const slug = hit?.slug ?? null;
        this.canvas.style.cursor = slug ? 'pointer' : (this.mode === 'sofra' || this.mode === 'chapter' ? 'grab' : 'default');
        if (slug !== this.hovered) {
            this.hovered = slug;
            this.emit('hover', hit);
        } else if (hit) {
            this.emit('hover', hit);
        }
    }

    /** Projects a dish in the sofra ring to screen space (for labels). */
    screenOf(slug) {
        if (!this.sofra) return null;
        const holder = this.sofra.children.find((h) => h.userData.slug === slug && h.userData.dish);
        if (!holder) return null;
        const v = new THREE.Vector3(0, 0.9, 0);
        holder.localToWorld(v).project(this.camera);
        return { x: (v.x * 0.5 + 0.5) * this.width, y: (-v.y * 0.5 + 0.5) * this.height };
    }

    /* ---------------------------------------------------------------- loop */
    setFloaters(v) {
        this.floaters.visible = v > 0.01;
        this.floaters.scale.setScalar(Math.max(0.001, v));
    }

    tick() {
        this.timer.update();
        const dt = Math.min(this.timer.getDelta(), 1 / 20);
        const t = this.timer.getElapsed();
        this.pointerSmooth.lerp(this.pointer, 0.05);

        // turntable with drag inertia
        if (!this.spin.drag) this.spin.vel += (0.15 * dt - this.spin.vel) * 0.04;
        this.spin.angle += this.spin.vel;
        if (this.current) this.stage.rotation.y = this.spin.angle;

        if (this.sofra?.visible) {
            const s = this.sofraState;
            if (!this.spin.drag) s.vel *= 0.95;
            s.angle += s.vel + (this.spin.drag ? 0 : 0.0006);
            this.sofra.rotation.y = s.angle + s.scroll;
            for (const h of this.sofra.children) {
                if (!h.userData.dish) continue;
                const target = h.userData.slug === this.hovered ? 1 : 0;
                h.userData.lift += (target - h.userData.lift) * 0.12;
                h.position.y = 0.03 + h.userData.lift * 0.35;
                h.userData.dish.rotation.y = h.userData.lift * 0.6;
            }
        }

        this.steam.material.uniforms.uTime.value = t;
        if (this.floaters.visible) this.floaters.userData.update(t, this.pointerSmooth);
        this.applyRig();
        this.renderer.render(this.scene, this.camera);
    }
}
