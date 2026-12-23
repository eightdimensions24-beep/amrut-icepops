/**
 * Sets one word (or short phrase) of a heading in a brand accent colour. The rest of the heading
 * keeps its normal colour, so colour is used for emphasis, not decoration.
 * tone: mango · orange · rose · keri · jeera (see the --tone-* colours in styles.css)
 */
import { WavyLine } from './Doodles';

export type Tone = 'mango' | 'orange' | 'rose' | 'keri' | 'jeera';

/** underline: a hand-drawn wavy line under the word, drawn as it scrolls into view (colour given). */
export default function Accent({ text, word, tone, underline }: { text: string; word?: string; tone: Tone; underline?: string }) {
  const at = word ? text.indexOf(word) : -1;
  if (!word || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <span className={`accent accent--${tone}${underline ? ' accent--drawn' : ''}`}>{word}{underline && <WavyLine className="accent__wave" color={underline} />}</span>
      {text.slice(at + word.length)}
    </>
  );
}
