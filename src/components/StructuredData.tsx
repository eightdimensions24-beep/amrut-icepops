import { brand, faq, flavours, images, mixedPack } from '../data/site';

/**
 * Search-engine structured data (JSON-LD), built from the same data as the page so it never
 * drifts from what visitors see. Only confirmed facts; no prices (not public yet). Add "url" once the domain is final.
 */
export default function StructuredData() {
  const business = {
    '@type': 'LocalBusiness',
    '@id': '#business',
    name: brand.name,
    description: 'Ice pops (chuski) made with RO water and sugar. Mixed Pack of 20 pops in 5 flavours.',
    telephone: brand.phoneTel,
    image: '/og-image.jpg',
    logo: images.logoPng,
    foundingDate: String(brand.since),
    sameAs: [brand.instagram],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Drive In Cinema Rd.',
      addressLocality: 'Ahmedabad',
      addressRegion: 'Gujarat',
      addressCountry: 'IN',
    },
    areaServed: ['Ahmedabad', 'Vadodara', 'Surat'].map((name) => ({ '@type': 'City', name })),
  };
  const product = {
    '@type': 'Product',
    name: mixedPack.name,
    description: `${mixedPack.tagline} Flavours: ${flavours.map((f) => f.name).join(', ')}. ${mixedPack.claims.join(', ')}.`,
    image: images.pouchLarge,
    brand: { '@type': 'Brand', name: brand.name },
  };
  const faqPage = {
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': [business, product, faqPage] });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json.replace(/</g, '\u003c') }} />;
}
