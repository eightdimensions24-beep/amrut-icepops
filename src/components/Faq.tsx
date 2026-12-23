import { faq } from '../data/site';
import OrderButton from './OrderButton';

/** Questions people ask before ordering. Native <details>, so it works without JavaScript. */
export default function Faq() {
  return (
    <section className="faq" id="faq" aria-labelledby="faq-title">
      <div className="faq__inner">
        <header className="section-head">
          <p className="eyebrow">Questions</p>
          <h2 id="faq-title">Order se pehle, kuch sawaal?</h2>
        </header>
        <div className="faq__list">
          {faq.map((item, i) => (
            <details key={item.q} className="faq__item" open={i === 0}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
        <div className="faq__cta">
          <OrderButton size="lg" label="Ask us on WhatsApp" message="Hi Amrut! I have a question about your ice pops." />
        </div>
      </div>
    </section>
  );
}
