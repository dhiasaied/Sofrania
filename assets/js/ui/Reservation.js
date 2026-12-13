/** Table request form posting JSON to the Symfony API. */
export class Reservation {
    constructor(form, { tray, endpoint, toast, bySlug }) {
        this.form = form;
        this.tray = tray;
        this.endpoint = endpoint;
        this.toast = toast;
        this.bySlug = bySlug;
        this.status = document.getElementById('form-status');
        const date = form.elements.namedItem('date');
        const today = new Date();
        const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        date.min = iso(today);
        date.value = iso(new Date(today.getTime() + 2 * 86400000));
        form.addEventListener('submit', (e) => { e.preventDefault(); this.submit(); });
    }

    renderPreorder() {
        const box = document.getElementById('preorder');
        if (!this.tray.items.length) {
            box.innerHTML = '<p class="muted">Nothing yet. Add dishes from the table above.</p>';
            return;
        }
        box.replaceChildren(...this.tray.items.map((slug) => {
            const d = this.bySlug[slug];
            const chip = document.createElement('span');
            chip.className = 'pre-chip';
            chip.innerHTML = '<img alt=""><span></span><button type="button" aria-label="Remove">×</button>';
            chip.querySelector('img').src = d.image;
            chip.querySelector('span').textContent = d.name;
            chip.querySelector('button').addEventListener('click', () => this.tray.remove(slug));
            return chip;
        }));
    }

    async submit() {
        const f = this.form;
        if (this.busy) return;
        const field = (n) => f.elements.namedItem(n);
        const body = {
            name: field('name').value,
            guests: Number(field('guests').value),
            date: field('date').value,
            time: f.querySelector('[name=time]:checked')?.value ?? '',
            dishes: [...this.tray.items],
        };
        this.busy = true;
        const button = f.querySelector('[type=submit]');
        button.disabled = true;
        f.querySelectorAll('[data-error]').forEach((em) => { em.textContent = ''; });
        this.status.className = 'form__status';
        this.status.textContent = 'Sending…';
        try {
            const res = await fetch(this.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
            const json = await res.json();
            if (res.status === 422) {
                Object.entries(json.errors).forEach(([k, msg]) => { const em = f.querySelector(`[data-error="${k}"]`); if (em) em.textContent = msg; });
                this.status.textContent = 'Please check the highlighted fields.';
                return;
            }
            if (!res.ok) throw new Error(json.error || 'Request failed');
            const r = json.reservation;
            this.status.className = 'form__status ok';
            this.status.innerHTML = '<div class="ticket"><b></b><span></span></div>';
            this.status.querySelector('b').textContent = `Table requested · ${r.ref}`;
            this.status.querySelector('span').textContent = `${r.guests} guest${r.guests > 1 ? 's' : ''}, ${r.date} at ${r.time}${r.dishes.length ? ` · ${r.dishes.length} dish${r.dishes.length > 1 ? 'es' : ''} pre-ordered` : ''}.`;
            this.toast('Your table request was received');
        } catch (err) {
            this.status.textContent = `Could not send: ${err.message}`;
        } finally {
            this.busy = false;
            button.disabled = false;
        }
    }
}
