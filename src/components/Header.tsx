import { useEffect, useState } from 'react';
import { brand, images, whatsappLink } from '../data/site';
import WhatsAppIcon from './WhatsAppIcon';
import OrderButton from './OrderButton';
import MotionToggle from './MotionToggle';
import DemoBadge from './DemoBadge';

/** Header links, and which page sections count as each one (the showcase belongs to Flavours). */
const LINKS = [
  { href: '#flavours', label: 'Flavours', sections: ['story', 'flavours'] },
  { href: '#delivery', label: 'Delivery', sections: ['delivery'] },
  { href: '#mixed-pack', label: 'Pack', short: 'Mixed ', sections: ['mixed-pack'] },
  { href: '#faq', label: 'FAQ', sections: ['faq'], wideOnly: true },
];

export default function Header() {
  const [current, setCurrent] = useState('');
  const [open, setOpen] = useState(false);

  // phone menu: closes on Escape, on a wider screen, and after a link is chosen
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const mq = window.matchMedia('(min-width: 768px)');
    const onMq = () => mq.matches && setOpen(false);
    window.addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => { window.removeEventListener('keydown', onKey); mq.removeEventListener('change', onMq); };
  }, [open]);

  // Highlight the link for the section in the middle of the screen.
  useEffect(() => {
    const ids = LINKS.flatMap((l) => l.sections);
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!els.length || !('IntersectionObserver' in window)) return;
    const inView = new Set<string>();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? inView.add(e.target.id) : inView.delete(e.target.id)));
      setCurrent(LINKS.find((l) => l.sections.some((id) => inView.has(id)))?.href ?? '');
    }, { rootMargin: '-50% 0px -50% 0px' });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <header className={`site-header${open ? ' is-menu-open' : ''}`}>
      <div className="site-header__inner">
        <a href="#top" className="site-header__logo" aria-label={`${brand.name}, back to top`}>
          <img src={images.logo} alt={`${brand.name} logo`} width={640} height={400} />
        </a>
        <DemoBadge />
        <nav aria-label="Main" className="site-nav" id="site-nav">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className={current === l.href ? 'is-current' : undefined}
              aria-current={current === l.href ? 'location' : undefined} onClick={() => setOpen(false)}>
              {l.short}{l.label}
            </a>
          ))}
          <OrderButton size="md" className="site-nav__order" label="Order on WhatsApp" />
          <MotionToggle className="site-nav__motion" />
        </nav>
        <OrderButton size="sm" className="site-header__cta" label="Order on WhatsApp" />
        {/* phones: a WhatsApp shortcut and the menu button (the links fold into a panel) */}
        <a className="site-header__wa" href={whatsappLink()} target="_blank" rel="noopener noreferrer" aria-label="Order on WhatsApp (opens WhatsApp)">
          <WhatsAppIcon size={20} />
        </a>
        <button type="button" className="site-header__menu" aria-expanded={open} aria-controls="site-nav"
          aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((v) => !v)}>
          <span className="site-header__bars" aria-hidden="true"><span /><span /><span /></span>
        </button>
      </div>
    </header>
  );
}
