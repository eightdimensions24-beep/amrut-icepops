/**
 * The single source of truth for the active flavour.
 * Written by the flavour selectors and by the scroll story; read by React (HTML panels,
 * background tint) and by the 3D scene. Changing it never re-renders on scroll frames,
 * only when the flavour actually changes.
 */
import { useSyncExternalStore } from 'react';
import { flavours } from '../data/site';

type Listener = (index: number) => void;
let active = flavours.findIndex((f) => f.id === 'orange-blast');
if (active < 0) active = 0;
const listeners = new Set<Listener>();

export const flavourStore = {
  get: () => active,
  set(index: number) {
    const n = ((index % flavours.length) + flavours.length) % flavours.length;
    if (n === active) return;
    active = n;
    // Background tint follows the flavour everywhere on the page.
    document.documentElement.style.setProperty('--tint', flavours[n].tint);
    document.documentElement.style.setProperty('--flavour', flavours[n].color);
    listeners.forEach((l) => l(n));
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

if (typeof document !== 'undefined') {
  document.documentElement.style.setProperty('--tint', flavours[active].tint);
  document.documentElement.style.setProperty('--flavour', flavours[active].color);
}

export const useActiveFlavour = () =>
  useSyncExternalStore((cb) => flavourStore.subscribe(cb), flavourStore.get, flavourStore.get);
