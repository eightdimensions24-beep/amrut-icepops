import type { CSSProperties } from 'react';
import { brand, delivery, finale, flavours, images, mixedPack, partyPack } from '../data/site';
import OrderBuilder from './OrderBuilder';
import CountUp from './CountUp';
import Accent from './Accent';

/**
 * The closing section: the Mixed Pack (3D pouch with the five pops fanned behind it, drawn by the
 * page-wide canvas into .pack__media), a short brand line, the WhatsApp order button and contact.
 * No prices (not public yet).
 */
export default function MixedPack() {
  return (
    <section className="pack" id="mixed-pack" aria-labelledby="pack-title">
      <div className="pack__inner">
        <figure className="pack__media">
          <div className="pack__halo fallback-3d" aria-hidden="true" />
          {flavours.map((f, i) => (
            <img
              key={f.id}
              className="pack__peek fallback-3d"
              src={f.imageSmall}
              width={170}
              height={320}
              alt=""
              loading="lazy"
              decoding="async"
              style={{ '--i': i - 2 } as CSSProperties}
            />
          ))}
          <img
            className="pack__pouch fallback-3d"
            src={images.pouchLarge}
            width={1000}
            height={1372}
            loading="lazy"
            decoding="async"
            alt={`The ${mixedPack.name}: Amrut Ice-Pops pouch with ${mixedPack.pieces} chuski tubes, and the five flavours behind it`}
          />
        </figure>

        <div className="pack__info">
          <p className="eyebrow">{finale.eyebrow}</p>
          <h2 id="pack-title" className="pack__title"><Accent text={finale.title} word="Amrut" tone="mango" underline="rgba(255,255,255,.75)" /></h2>
          <p className="pack__stats" aria-label={mixedPack.tagline}>
            <span className="pack__stat" aria-hidden="true"><b><CountUp to={mixedPack.pieces} /></b><i>ice pops</i></span>
            <span className="pack__stat" aria-hidden="true"><b><CountUp to={mixedPack.flavourCount} duration={700} /></b><i>flavours</i></span>
          </p>
          <p className="pack__lede">{finale.text}</p>

          <ul className="pack__claims">
            {mixedPack.claims.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>

          <OrderBuilder />
          <p className="pack__small">Opens WhatsApp with your order written out. Nothing is sent until you tap send there.</p>

          {partyPack.available && (
            <p className="pack__party">
              Party chal rahi hai? Ask for the {partyPack.name}
              {partyPack.pieces ? ` (${partyPack.pieces} pops)` : ''} on WhatsApp.
            </p>
          )}

          <ul className="pack__contact" aria-label="Contact">
            <li><a href={brand.instagram} target="_blank" rel="noopener noreferrer">Instagram {brand.instagramHandle}</a></li>
            <li><a href={`tel:${brand.phoneTel}`}>Call {brand.phoneDisplay}</a></li>
            <li>📍 {delivery.area}</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
