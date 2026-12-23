import { useId, useState } from 'react';
import { mascotSay } from '../lib/mascot';
import { delivery, mascot, mixedPack, whatsappLink } from '../data/site';
import WhatsAppIcon from './WhatsAppIcon';

const CITIES = [
  { id: 'ahmedabad', name: 'Ahmedabad' },
  { id: 'vadodara', name: 'Vadodara' },
  { id: 'surat', name: 'Surat' },
] as const;

const MAX_PACKS = 20;

/** The WhatsApp draft for the choices made (no prices: the brand confirms the order on WhatsApp). */
export function orderDraft(packs: number, city: string, area: string) {
  const what = packs === 1
    ? `1 Mixed Pack (${mixedPack.pieces} ice pops)`
    : `${packs} Mixed Packs (${packs * mixedPack.pieces} ice pops)`;
  const lines = [
    `Hi Amrut! I'd like to order ${what}.`,
    `City: ${city}`,
  ];
  if (area.trim()) lines.push(`Area: ${area.trim()}`);
  lines.push('Please confirm delivery for my address.');
  return lines.join('\n');
}

/**
 * Small order form in the closing section: how many packs, which city and (optionally) the area.
 * The button is a plain WhatsApp link whose message follows the choices, so it still opens a
 * ready draft with nothing filled in, and nothing is sent until the visitor taps send in WhatsApp.
 * Nothing typed here is stored or sent anywhere else.
 */
export default function OrderBuilder() {
  const [packs, setPacks] = useState(1);
  const [city, setCity] = useState<(typeof CITIES)[number]['id']>('ahmedabad');
  const [area, setArea] = useState('');
  const id = useId();
  const cityName = CITIES.find((c) => c.id === city)!.name;
  const note = delivery.cities[city]?.note;
  const change = (d: number) => {
    setPacks((p) => Math.min(MAX_PACKS, Math.max(1, p + d)));
    if (d > 0) mascotSay({ pose: 'jump', line: mascot.morePacks, hold: 2200 });
  };

  return (
    <form className="order" aria-labelledby={`${id}-t`} onSubmit={(e) => e.preventDefault()}>
      <p className="order__title" id={`${id}-t`}>Apna order banao</p>

      <div className="order__row">
        <span className="order__label" id={`${id}-p`}>Packs</span>
        <div className="order__stepper" role="group" aria-labelledby={`${id}-p`}>
          <button type="button" onClick={() => change(-1)} disabled={packs <= 1} aria-label="One pack less">−</button>
          <output aria-live="polite" aria-label={`${packs} ${packs === 1 ? 'pack' : 'packs'}`}>{packs}</output>
          <button type="button" onClick={() => change(1)} disabled={packs >= MAX_PACKS} aria-label="One pack more">+</button>
        </div>
        <span className="order__count">= {packs * mixedPack.pieces} ice pops</span>
      </div>

      <fieldset className="order__row order__cities">
        <legend className="order__label">City</legend>
        {CITIES.map((c) => (
          <label key={c.id} className="order__chip">
            <input type="radio" name={`${id}-city`} value={c.id} checked={city === c.id} onChange={() => setCity(c.id)} />
            <span>{c.name}</span>
          </label>
        ))}
      </fieldset>
      {note && <p className="order__note">{note}</p>}

      <label className="order__area">
        <span className="order__label">Area <i>(optional)</i></span>
        <input
          type="text"
          value={area}
          maxLength={80}
          autoComplete="address-level3"
          placeholder="e.g. Satellite, Alkapuri, Adajan"
          onChange={(e) => setArea(e.target.value)}
        />
      </label>

      <a
        className="btn btn--wa btn--lg order__send pack__cta"
        onClick={() => mascotSay({ pose: 'cheer', line: mascot.sent })}
        href={whatsappLink(orderDraft(packs, cityName, area))}
        target="_blank"
        rel="noopener noreferrer"
      >
        <WhatsAppIcon size={22} />
        <span>Send order on WhatsApp</span>
        <span className="visually-hidden"> (opens WhatsApp)</span>
      </a>
    </form>
  );
}
