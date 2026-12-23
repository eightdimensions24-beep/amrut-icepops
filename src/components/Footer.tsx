import { brand, delivery, demo, images } from '../data/site';
import WhatsAppIcon from './WhatsAppIcon';
import OrderButton from './OrderButton';
import { InkStar, MeltingPop } from './Doodles';
import MotionToggle from './MotionToggle';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <img src={images.logo} alt={`${brand.name} logo`} width={640} height={400} loading="lazy" />
          <p className="site-footer__tag">Bachpan vali chuski, since {brand.since}.<MeltingPop className="footer-doodle doodle--float" /><InkStar className="footer-doodle footer-doodle--star doodle--twinkle" /></p>
          <OrderButton label="Order on WhatsApp" />
        </div>
        <nav className="site-footer__nav" aria-label="Footer">
          <p className="site-footer__head">Explore</p>
          <ul>
            <li><a href="#top">Home</a></li>
            <li><a href="#story">Up close</a></li>
            <li><a href="#flavours">Flavours</a></li>
            <li><a href="#mixed-pack">Mixed Pack</a></li>
            <li><a href="#delivery">Delivery</a></li>
            <li><a href="#faq">FAQ</a></li>
          </ul>
        </nav>
        <div>
          <p className="site-footer__head">Contact</p>
          <ul className="site-footer__links">
            <li>
              <a href={`https://wa.me/${brand.whatsappNumber}`} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon size={18} /> WhatsApp {brand.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={`tel:${brand.phoneTel}`}>Call {brand.phoneDisplay}</a>
            </li>
            <li>
              <span aria-hidden="true">📍 </span>
              {delivery.area}
            </li>
            <li>
              <a href={brand.instagram} target="_blank" rel="noopener noreferrer">
                Instagram {brand.instagramHandle}
              </a>
            </li>
          </ul>
        </div>
        <div className="site-footer__motion"><MotionToggle />{demo.show && <span className="site-footer__demo">{demo.note}</span>}</div>
        <p className="site-footer__fine">
          *Free delivery within {delivery.radiusKm} km of {delivery.area}, terms apply. Confirm delivery for your address on WhatsApp. © {new Date().getFullYear()} {brand.name}
        </p>
      </div>
    </footer>
  );
}
