import { useEffect, useState } from 'react';
import { motionOff, setMotionOff } from '../lib/env';

/**
 * "Motion: on / off" switch for visitors who feel unwell with moving pages. Remembered in this
 * browser. Off stops everything that moves by itself; scrolling still drives the story.
 */
export default function MotionToggle({ className = '' }: { className?: string }) {
  const [off, setOff] = useState(motionOff);
  useEffect(() => {
    const sync = () => setOff(motionOff());
    window.addEventListener('amrut-motion', sync);
    return () => window.removeEventListener('amrut-motion', sync);
  }, []);
  return (
    <button
      type="button"
      className={`motion-toggle ${className}`}
      aria-pressed={off}
      onClick={() => setMotionOff(!off)}
    >
      <span className="motion-toggle__dot" aria-hidden="true" />
      {off ? 'Motion: off' : 'Motion: on'}
      <span className="visually-hidden"> (turn {off ? 'on' : 'off'} floating and drifting animations)</span>
    </button>
  );
}
