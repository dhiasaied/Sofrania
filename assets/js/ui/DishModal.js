import gsap from 'gsap';

/** Full-size photograph and notes for one dish, with previous / next. */
export class DishModal {
    constructor(dishes, { tray, lock, show3d }) {
        this.dishes = dishes;
        this.tray = tray;
        this.lock = lock;
        this.el = document.getElementById('modal');
        this.index = 0;
        const $ = (id) => document.getElementById(id);
        this.f = {
            img: $('modal-img'), course: $('modal-course'), ar: $('modal-ar'), name: $('modal-name'), tag: $('modal-tag'),
            desc: $('modal-desc'), ing: $('modal-ing'), facts: $('modal-facts'), add: $('modal-add'),
        };
        this.el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => this.close()));
        $('modal-prev').addEventListener('click', () => this.go(-1));
        $('modal-next').addEventListener('click', () => this.go(1));
        this.f.add.addEventListener('click', () => { this.tray.toggle(this.dish.slug); this.syncAdd(); });
        $('modal-3d').addEventListener('click', () => { const slug = this.dish.slug; this.close(); show3d(slug); });
        document.addEventListener('keydown', (e) => {
            if (this.el.hidden) return;
            if (e.key === 'Escape') this.close();
            if (e.key === 'ArrowRight') this.go(1);
            if (e.key === 'ArrowLeft') this.go(-1);
        });
    }

    get dish() { return this.dishes[this.index]; }

    open(slug) {
        this.index = Math.max(0, this.dishes.findIndex((d) => d.slug === slug));
        this.fill();
        if (!this.el.hidden) return;
        this.lastFocus = document.activeElement;
        this.el.hidden = false;
        this.lock(true);
        gsap.fromTo(this.el.querySelector('.modal__scrim'), { opacity: 0 }, { opacity: 1, duration: 0.4 });
        gsap.fromTo(this.el.querySelector('.modal__panel'), { y: 60, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: 'expo.out' });
        this.el.querySelector('.modal__close').focus({ preventScroll: true });
        history.replaceState(null, '', `/dish/${slug}`);
    }

    close() {
        if (this.el.hidden) return;
        gsap.to(this.el.querySelector('.modal__panel'), { y: 40, opacity: 0, duration: 0.3, ease: 'power2.in' });
        gsap.to(this.el.querySelector('.modal__scrim'), {
            opacity: 0, duration: 0.35, onComplete: () => {
                this.el.hidden = true;
                this.lock(false);
                this.lastFocus?.focus?.({ preventScroll: true });
            },
        });
        history.replaceState(null, '', '/');
    }

    go(step) {
        this.index = (this.index + step + this.dishes.length) % this.dishes.length;
        gsap.fromTo([this.f.img, this.el.querySelector('.modal__text')], { opacity: 0, x: step * 24 }, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out' });
        this.fill();
        history.replaceState(null, '', `/dish/${this.dish.slug}`);
    }

    syncAdd() {
        const on = this.tray.has(this.dish.slug);
        this.f.add.textContent = on ? 'On my sofra ✓' : 'Add to my sofra';
        this.f.add.classList.toggle('is-added', on);
    }

    fill() {
        const d = this.dish, f = this.f;
        this.el.style.setProperty('--accent', d.accent);
        f.img.src = d.image;
        f.img.alt = `${d.name}, photographed`;
        f.course.textContent = `${String(this.index + 1).padStart(2, '0')} · ${d.course} · ${d.region}`;
        f.ar.textContent = d.arabic;
        f.name.textContent = d.name;
        f.tag.textContent = d.tagline;
        f.desc.textContent = d.description;
        f.ing.replaceChildren(...d.ingredients.map((i) => Object.assign(document.createElement('li'), { textContent: i })));
        const chili = '<svg class="heat__chili is-on" viewBox="0 0 24 24"><path d="M15 3c-1 0-1.6.8-1.7 1.7C9 6 5 10 4 17c-.3 2 1 3.5 3 3 6-1.5 10-6 11-11 .3-1.4-.3-2.6-1.4-3.2.4-.8.2-1.8-.6-2.3"/></svg>';
        const off = chili.replace(' is-on', '');
        f.facts.innerHTML = `<div><dt>Heat</dt><dd><span class="heat">${chili.repeat(d.heat)}${off.repeat(3 - d.heat)}</span></dd></div>
            <div><dt>Time</dt><dd></dd></div><div><dt>Serves</dt><dd>${d.course === 'Dessert' ? 'A tray' : '4 to 6'}</dd></div>`;
        f.facts.querySelectorAll('dd')[1].textContent = d.time;
        this.syncAdd();
    }
}
