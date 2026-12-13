import * as THREE from 'three';
import { VESSELS } from './vessels.js';
import * as F from './foods.js';
import { cropPhoto } from '../core/textures.js';

const MOUND = { couscous: [0.5, 0.14], kafteji: [0.32, 0.12], makrouna: [0.42, 0.16], 'rouz-jerbi': [0.45, 0.12] };
const SOUP = { lablabi: 0.08, ojja: 0.12, mloukhia: 0.02, 'marqa-jelbana': 0.06 };
// mloukhia is a near-black glossy sauce: keep reflections from washing it out to grey
const SOUP_LOOK = { mloukhia: { tint: 0.45, coat: 0.3 } };
const COLD = new Set(['makroudh', 'kaak-warka', 'assida-zgougou']);

/**
 * Builds one complete dish (vessel + food + garnish) from its catalogue entry
 * and its loaded photograph. Photo crops are cached per slug so the hero dish
 * and its gallery twin share textures.
 */
export class DishFactory {
    constructor(images) {
        this.images = images; // slug -> HTMLImageElement
        this.crops = new Map();
    }

    photo(dish, aspect = 1) {
        const key = `${dish.slug}:${aspect}`;
        if (!this.crops.has(key)) this.crops.set(key, cropPhoto(this.images[dish.slug], dish.crop, aspect));
        return this.crops.get(key);
    }

    build(dish, index = 0) {
        const vessel = VESSELS[dish.vessel]();
        const group = new THREE.Group();
        group.name = dish.slug;
        group.add(vessel.group);
        const s = vessel.surface;
        let top = s.y + 0.3;

        switch (dish.food) {
            case 'mound': {
                const m = s.mound ?? s;
                const [dome, relief] = MOUND[dish.slug] ?? [0.35, 0.12];
                const { mesh, heightAt } = F.reliefDisc(this.photo(dish), m.r, { dome, relief });
                mesh.position.y = m.y;
                group.add(mesh);
                top = m.y + dome;
                for (const kind of dish.garnish) {
                    const gar = F.garnish(kind, heightAt, m.r, index * 7 + kind.length);
                    if (gar) { gar.position.y += m.y; group.add(gar); }
                }
                break;
            }
            case 'soup': {
                const look = SOUP_LOOK[dish.slug] ?? {};
                const { mesh, heightAt } = F.reliefDisc(this.photo(dish), s.r, { dome: 0.05, relief: SOUP[dish.slug] ?? 0.06, gloss: true, ...look });
                mesh.position.y = s.y;
                group.add(mesh);
                top = s.y + 0.08;
                for (const kind of dish.garnish) {
                    const gar = F.garnish(kind, heightAt, s.r, index * 7 + kind.length, true);
                    if (gar) { gar.position.y += s.y; group.add(gar); }
                }
                break;
            }
            case 'tray': {
                if (s.sx) { // oval dish: a domed relief disc stretched to the oval
                    const { mesh } = F.reliefDisc(this.photo(dish), s.r, { dome: 0.22, relief: 0.2 });
                    mesh.scale.x = s.sx;
                    mesh.position.y = s.y;
                    group.add(mesh);
                    top = s.y + 0.35;
                    break;
                }
                const { mesh } = F.reliefTray(this.photo(dish, s.w / s.d), s.w, s.d);
                mesh.position.y = s.y;
                group.add(mesh);
                top = s.y + 0.3;
                break;
            }
            case 'slice': {
                const slab = F.tajineSlice(this.photo(dish, 1.25));
                slab.position.y = s.y - 0.08;
                group.add(slab);
                const herbs = F.parsley(7, 1.05, 3);
                herbs.position.y = s.y - 0.22;
                group.add(herbs);
                top = s.y + 0.6;
                break;
            }
            case 'brik': {
                const b = F.brik();
                b.position.y = s.y - 0.07;
                group.add(b);
                top = s.y + 0.4;
                break;
            }
            case 'makroudh': {
                const m = F.makroudh();
                m.position.y = s.y - 0.07;
                group.add(m);
                top = 0.9;
                break;
            }
            case 'bambalouni': {
                const b = F.bambalouni();
                b.position.y = s.y;
                group.add(b);
                top = 0.95;
                break;
            }
            case 'kaak': {
                const k = F.kaakWarka();
                k.position.y = s.y - 0.07;
                group.add(k);
                top = 0.6;
                break;
            }
            case 'cream': {
                group.add(F.assida(this.photo(dish)));
                top = 1.05;
                break;
            }
            default:
                break;
        }

        // generous invisible proxy: easy to hover / tap, even on phones
        const box = new THREE.Box3().setFromObject(group);
        const size = box.getSize(new THREE.Vector3());
        const proxy = new THREE.Mesh(
            new THREE.CylinderGeometry(Math.max(size.x, size.z) / 2 + 0.1, Math.max(size.x, size.z) / 2 + 0.1, size.y + 0.3, 16),
            new THREE.MeshBasicMaterial({ visible: false }),
        );
        proxy.position.y = size.y / 2;
        proxy.userData.slug = dish.slug;
        group.add(proxy);

        group.userData = { slug: dish.slug, proxy, top, hot: !COLD.has(dish.slug), radius: Math.max(size.x, size.z) / 2 };
        return group;
    }
}
