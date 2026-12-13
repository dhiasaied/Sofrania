import './styles/app.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger.js';
import Lenis from 'lenis';
import { quality } from './js/core/quality.js';
import { World } from './js/scene/World.js';
import { Tray } from './js/ui/Tray.js';
import { DishModal } from './js/ui/DishModal.js';
import { Reservation } from './js/ui/Reservation.js';

gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const data = JSON.parse($('#sofrania-data').textContent);
const { dishes } = data;
const bySlug = Object.fromEntries(dishes.map((d, i) => [d.slug, { ...d, index: i }]));

document.body.classList.add('is-loading');

/* ------------------------------------------------------------------ loader */
const progress = { v: 0 };
const setProgress = (v) => gsap.to(progress, {
    v, duration: 0.35, overwrite: true,
    onUpdate: () => {
        $('#loader-bar').style.transform = `scaleX(${progress.v / 100})`;
        $('#loader-pct').textContent = `${Math.round(progress.v)}%`;
    },
});

function loadImages() {
    let done = 0;
    return Promise.all(dishes.map((d) => new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = img.onerror = () => {
            done += 1;
            setProgress((done / dishes.length) * 80);
            resolve([d.slug, img]);
        };
        img.src = d.image;
    }))).then(Object.fromEntries);
}

async function waitFonts() {
    if (!document.fonts) return;
    await Promise.race([
        Promise.all(['300 64px Fraunces', 'italic 300 64px Fraunces', '400 16px Inter', '400 30px Amiri'].map((f) => document.fonts.load(f))),
        new Promise((r) => setTimeout(r, 2500)),
    ]);
}

/* -------------------------------------------------------------------- boot */
const [images] = await Promise.all([loadImages(), waitFonts()]);
const world = new World($('#scene'), dishes, images);
world.showDish(0, { instant: true });
setProgress(92);
// warm up the gallery during idle time so La sofra opens instantly
(window.requestIdleCallback ?? ((fn) => setTimeout(fn, 600)))(() => world.buildSofra());

/* ---- smooth scrolling: Lenis drives ScrollTrigger and the render loop */
const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, syncTouch: false });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
    world.tick();
});
gsap.ticker.lagSmoothing(0);
const scrollTo = (target, opts = {}) => lenis.scrollTo(target, { offset: 0, duration: 1.6, ...opts });
window.__sofrania = { world, lenis, gsap, ScrollTrigger, dishes, scrollTo };

/* ------------------------------------------------------------ UI modules */
const toast = (msg) => {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => t.classList.remove('is-on'), 2200);
};
const tray = new Tray(bySlug, { onChange: () => reservation.renderPreorder(), toast });
const modal = new DishModal(dishes, {
    tray,
    lock: (on) => (on ? lenis.stop() : lenis.start()),
    show3d: (slug) => scrollTo(`#dish-${slug}`),
});
const reservation = new Reservation($('#reserve-form'), { tray, endpoint: data.api.reserve, toast, bySlug });
reservation.renderPreorder();

world.on('pick', ({ slug }) => modal.open(slug));
const label = $('#sofra-label');
world.on('hover', (hit) => {
    if (!hit || document.body.dataset.pose !== 'sofra') { label.classList.remove('is-on'); return; }
    const d = bySlug[hit.slug];
    label.querySelector('b').textContent = d.name;
    label.querySelector('span').textContent = d.arabic;
    label.style.left = `${hit.x}px`;
    label.style.top = `${hit.y}px`;
    label.classList.add('is-on');
});

$$('[data-scroll]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    scrollTo(a.dataset.scroll);
}));
$$('[data-open]').forEach((b) => b.addEventListener('click', () => modal.open(b.dataset.open)));
$$('[data-add]').forEach((b) => b.addEventListener('click', () => tray.toggle(b.dataset.add)));

/* ------------------------------------------------------------ camera poses */
const mobile = () => window.innerWidth <= 760;
const poses = {
    hero: () => (mobile()
        ? { theta: 0.5, phi: 0.92, dist: 11.5, ty: 0.3, shiftX: 0, shiftY: 0.2, fov: 36 }
        : { theta: 0.55, phi: 0.98, dist: 8.6, ty: 0.25, shiftX: 0.19, shiftY: 0.02, fov: 34 }),
    intro: () => ({ theta: -0.4, phi: 0.5, dist: mobile() ? 14 : 11, ty: 0, shiftX: 0, shiftY: 0.42, fov: 36 }),
    chapter: (i) => {
        const side = i % 2 ? -1 : 1; // even chapters: card left, dish right
        const theta = side * (0.25 + (i % 3) * 0.22) + (i % 4 === 3 ? 0.4 : 0);
        const phi = 0.72 + ((i * 37) % 5) * 0.07;
        return mobile()
            ? { theta, phi, dist: 9.6, ty: 0.25, shiftX: 0, shiftY: -0.2, fov: 36 }
            : { theta, phi, dist: 8.4, ty: 0.3, shiftX: side * 0.22, shiftY: 0.03, fov: 34 };
    },
    sofra: () => ({ theta: world.rig.theta, phi: mobile() ? 0.5 : 0.78, dist: mobile() ? 33 : 15.5, ty: -0.2, shiftX: mobile() ? 0 : 0.1, shiftY: mobile() ? 0.12 : 0.04, fov: 36 }),
    menu: () => ({ theta: world.rig.theta + 0.6, phi: 0.35, dist: 18, ty: 0, shiftX: 0, shiftY: 0, fov: 36 }),
    reserve: () => ({ theta: world.rig.theta + 0.6, phi: 0.5, dist: 13, ty: 0, shiftX: mobile() ? 0 : -0.2, shiftY: 0, fov: 36 }),
};
let activePose = null;
function enter(name, index = null) {
    const key = index === null ? name : `${name}-${index}`;
    if (activePose === key) return;
    activePose = key;
    if (name === 'chapter') {
        world.setMode('chapter');
        world.showDish(index);
        world.moveCamera(poses.chapter(index));
    } else if (name === 'hero' || name === 'intro') {
        world.setMode(name);
        world.showDish(0);
        world.moveCamera(poses[name]());
    } else {
        world.setMode('sofra');
        world.moveCamera(poses[name](), name === 'sofra' ? 2.2 : 1.6);
    }
    document.body.dataset.pose = name;
    if (name !== 'sofra') label.classList.remove('is-on');
    $('#rail').classList.toggle('is-visible', name === 'chapter');
    $$('#rail a').forEach((a) => a.classList.toggle('is-active', Number(a.dataset.rail) === index));
    $$('.topnav a').forEach((a) => a.classList.toggle('is-active',
        (name === 'chapter' && a.dataset.scroll === '#chapters') || a.dataset.scroll === `#${name}`));
}

/* -------------------------------------------------------- scroll story */
function intro() {
    world.rig.dist = 22;
    world.rig.phi = 0.35;
    world.rig.theta = -1.4;
    const tl = gsap.timeline({ delay: 0.15 });
    tl.add(() => $('#loader').classList.add('is-done'))
        .to(world.rig, { ...poses.hero(), duration: 2.6, ease: 'expo.out' }, 0)
        .to('.hero__title .char > span', { y: 0, duration: 1.3, ease: 'expo.out', stagger: 0.06 }, 0.35)
        .from('.reveal-hero', { y: 30, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.12 }, 0.8)
        .from('.topbar', { y: -30, opacity: 0, duration: 0.9, ease: 'power3.out' }, 0.9)
        .add(() => document.body.classList.remove('is-loading'), 0.8);
    world.setFloaters(1);
    return tl;
}

function story() {
    // starts above the page so scroll position 0 still counts as inside the hero
    ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: 'bottom 60%', onToggle: (s) => s.isActive && enter('hero') });
    ScrollTrigger.create({ trigger: '#intro', start: 'top 60%', end: 'bottom 50%', onToggle: (s) => s.isActive && enter('intro') });
    $$('.dish-chapter').forEach((el) => {
        const i = Number(el.dataset.index);
        ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && enter('chapter', i) });
        const card = el.querySelector('.dish-card');
        const parts = card.querySelectorAll('.dish-card__head, .dish-card__ar, .dish-card__name, .dish-card__tag, .dish-card__body, .dish-card__foot');
        gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 72%', toggleActions: 'play none none reverse' } })
            .fromTo(card, { y: 80, opacity: 0, rotateX: 8 }, { y: 0, opacity: 1, rotateX: 0, duration: 1.1, ease: 'expo.out' })
            .from(parts, { y: 26, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07 }, 0.15);
        gsap.to(card, { yPercent: -8, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    ScrollTrigger.create({ trigger: '#sofra', start: 'top 50%', end: 'bottom 50%', onToggle: (s) => s.isActive && enter('sofra') });
    ScrollTrigger.create({ trigger: '#menu', start: 'top 50%', end: 'bottom 50%', onToggle: (s) => s.isActive && enter('menu') });
    ScrollTrigger.create({ trigger: '#reserve', start: 'top 50%', end: 'max', onToggle: (s) => s.isActive && enter('reserve') });

    // the sofra slowly orbits as you scroll through it
    ScrollTrigger.create({
        trigger: '#sofra', start: 'top bottom', end: 'bottom top', scrub: true,
        onUpdate: (s) => { world.sofraState.scroll = s.progress * Math.PI * 1.2; },
    });

    // hero copy drifts away, floating ingredients fall back into the dish
    gsap.to('.hero__copy', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: '75% top', scrub: true } });
    ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => world.setFloaters(1 - s.progress) });

    // intro sentence lights up word by word
    const title = $('.intro__title');
    title.innerHTML = title.innerHTML.replace(/(<em>.*?<\/em>|[^\s<]+)/g, '<span class="w">$1</span>');
    gsap.to('.intro__title .w', { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: '#intro', start: 'top 70%', end: 'center 45%', scrub: true } });

    ScrollTrigger.batch('.menu-card', {
        start: 'top 92%',
        onEnter: (els) => gsap.fromTo(els, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.06, ease: 'expo.out', overwrite: true }),
    });
    gsap.from('.reserve__copy > *, .form > *', { y: 30, opacity: 0, duration: 0.9, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: '#reserve', start: 'top 65%' } });

    ScrollTrigger.create({ start: 80, end: 'max', onToggle: (s) => $('#topbar').classList.toggle('is-scrolled', s.isActive) });
}

/* ------------------------------------------------------------- photo tilt */
function tilt() {
    if (quality.mobile) return;
    $$('[data-tilt]').forEach((el) => {
        el.addEventListener('pointermove', (e) => {
            const r = el.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
            gsap.to(el, { rotateY: x * 14, rotateX: -y * 14, transformPerspective: 600, duration: 0.5, ease: 'power2.out' });
        });
        el.addEventListener('pointerleave', () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'elastic.out(1, 0.5)' }));
        el.addEventListener('click', () => modal.open(el.closest('[data-slug]').dataset.slug));
        el.style.cursor = 'zoom-in';
    });
}

/* ---------------------------------------------------------------- filters */
$$('.filter').forEach((btn) => btn.addEventListener('click', () => {
    $$('.filter').forEach((b) => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
    const f = btn.dataset.filter;
    const cards = $$('.menu-card');
    cards.forEach((c) => c.classList.toggle('is-hidden', f !== 'All' && c.dataset.course !== f));
    gsap.fromTo(cards.filter((c) => !c.classList.contains('is-hidden')), { y: 24, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.6, stagger: 0.04, ease: 'expo.out' });
    ScrollTrigger.refresh();
}));

/* ------------------------------------------------------------------- go */
setProgress(100);
activePose = 'hero';
story();
tilt();
await new Promise((r) => setTimeout(r, 380));
intro();
ScrollTrigger.refresh();

if (data.initial && bySlug[data.initial]) {
    setTimeout(() => {
        lenis.scrollTo(`#dish-${data.initial}`, { immediate: true });
        modal.open(data.initial);
    }, 900);
}
