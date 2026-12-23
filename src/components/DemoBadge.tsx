import { demo } from '../data/site';

/** Small label next to the header logo (wider screens) saying this is a concept demo, not the official site. */
export default function DemoBadge() {
  if (!demo.show) return null;
  return (
    <p className="demo-badge" title={demo.note}>
      <span className="demo-badge__dot" aria-hidden="true" />
      {demo.label}
      <span className="visually-hidden">: {demo.note}</span>
    </p>
  );
}
