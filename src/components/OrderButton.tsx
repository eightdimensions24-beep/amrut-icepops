import WhatsAppIcon from './WhatsAppIcon';
import { whatsappLink } from '../data/site';

type Props = {
  label?: string;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

/** Opens a prefilled WhatsApp draft. Plain link, so it works without JavaScript or 3D. */
export default function OrderButton({ label = 'Order on WhatsApp', message, size = 'md', className = '' }: Props) {
  return (
    <a
      className={`btn btn--wa btn--${size} ${className}`}
      href={whatsappLink(message)}
      target="_blank"
      rel="noopener noreferrer"
    >
      <WhatsAppIcon size={size === 'sm' ? 18 : 22} />
      <span>{label}</span>
      <span className="visually-hidden"> (opens WhatsApp)</span>
    </a>
  );
}
