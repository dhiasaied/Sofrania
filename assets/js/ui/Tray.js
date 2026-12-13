/**
 * "My sofra": the dishes a guest wants to pre-order. Persisted in localStorage
 * and mirrored on every add button, the header counter and the reservation form.
 */
const KEY = 'sofrania.tray';

export class Tray {
    constructor(bySlug, { onChange, toast }) {
        this.bySlug = bySlug;
        this.onChange = onChange;
        this.toast = toast;
        try {
            this.items = JSON.parse(localStorage.getItem(KEY) || '[]').filter((s) => bySlug[s]);
        } catch {
            this.items = [];
        }
        this.panel = document.getElementById('tray');
        this.btn = document.getElementById('tray-btn');
        this.btn.addEventListener('click', () => this.setOpen(this.panel.hidden));
        this.panel.querySelectorAll('[data-tray-close]').forEach((b) => b.addEventListener('click', () => this.setOpen(false)));
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.setOpen(false); });
        this.render();
    }

    has(slug) { return this.items.includes(slug); }

    toggle(slug) {
        const name = this.bySlug[slug].name;
        if (this.has(slug)) {
            this.items = this.items.filter((s) => s !== slug);
            this.toast(`${name} removed from your sofra`);
        } else {
            this.items.push(slug);
            this.toast(`${name} added to your sofra`);
            this.btn.classList.remove('bump');
            void this.btn.offsetWidth;
            this.btn.classList.add('bump');
        }
        this.save();
    }

    remove(slug) {
        this.items = this.items.filter((s) => s !== slug);
        this.save();
    }

    clear() {
        this.items = [];
        this.save();
    }

    save() {
        localStorage.setItem(KEY, JSON.stringify(this.items));
        this.render();
        this.onChange?.();
    }

    setOpen(open) {
        this.panel.hidden = !open;
        this.btn.setAttribute('aria-expanded', String(open));
    }

    render() {
        document.getElementById('tray-count').textContent = this.items.length;
        document.querySelectorAll('[data-add]').forEach((b) => {
            const on = this.has(b.dataset.add);
            b.classList.toggle('is-added', on);
            b.textContent = on ? 'On my sofra ✓' : 'Add to my sofra';
        });
        const list = document.getElementById('tray-list');
        list.replaceChildren(...this.items.map((slug) => {
            const d = this.bySlug[slug];
            const li = document.createElement('li');
            li.innerHTML = `<img alt=""><span></span><button type="button" aria-label="Remove">×</button>`;
            li.querySelector('img').src = d.image;
            li.querySelector('span').textContent = d.name;
            li.querySelector('button').addEventListener('click', () => this.remove(slug));
            return li;
        }));
        document.getElementById('tray-empty').hidden = this.items.length > 0;
    }
}
