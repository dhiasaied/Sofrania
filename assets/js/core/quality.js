/**
 * Picks a rendering tier once at boot so every part of the scene can scale its cost.
 * `?quality=low|medium|high` overrides the guess (handy for testing).
 */
const coarse = window.matchMedia('(pointer: coarse)').matches;
const small = Math.min(window.innerWidth, window.innerHeight) < 700;
const cores = navigator.hardwareConcurrency || 4;
const memory = navigator.deviceMemory || 8;
const forced = new URLSearchParams(window.location.search).get('quality');

let tier = (coarse && (cores <= 4 || memory <= 4)) ? 'low' : (coarse || small) ? 'medium' : 'high';
if (['low', 'medium', 'high'].includes(forced)) tier = forced;

const low = tier === 'low';
const high = tier === 'high';

export const quality = {
    tier,
    mobile: coarse || small,
    dpr: Math.min(window.devicePixelRatio || 1, low ? 1.25 : high ? 2 : 1.6),
    antialias: !low,
    shadows: !low,
    shadowMapSize: high ? 2048 : 1024,
    transmission: high,
    segments: low ? 40 : high ? 96 : 64,
    rings: low ? 22 : high ? 56 : 36,
    particles: low ? 0.4 : high ? 1 : 0.7,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
};
