import type { ReactNode } from "react";
import { splitSentences } from "../lib/safety";
import type { Polarity, Proposal } from "../lib/types";

interface Range {
  start: number;
  end: number;
  polarity: Polarity;
}

/**
 * Renders the entry as text, with the exact phrases the reader found marked.
 * Text nodes only: journal words are never interpreted as HTML.
 */
export function MarkedText({
  text,
  proposals,
  revealed = proposals.length,
}: {
  text: string;
  proposals: Proposal[];
  revealed?: number;
}) {
  const sentences = splitSentences(text);
  const ranges: Range[] = [];

  for (let index = 0; index < proposals.length && index < revealed; index += 1) {
    const proposal = proposals[index];
    const sentence = sentences[proposal.sentenceIndex];
    if (!sentence) continue;
    const at = sentence.text.indexOf(proposal.match);
    if (at >= 0) {
      ranges.push({
        start: sentence.start + at,
        end: sentence.start + at + proposal.match.length,
        polarity: proposal.polarity,
      });
    } else {
      ranges.push({ start: sentence.start, end: sentence.end, polarity: proposal.polarity });
    }
  }

  ranges.sort((a, b) => a.start - b.start);
  const merged: Range[] = [];
  for (const range of ranges) {
    const last = merged.at(-1);
    if (last && range.start < last.end) continue;
    merged.push(range);
  }

  const parts: ReactNode[] = [];
  let cursor = 0;
  merged.forEach((range, index) => {
    if (range.start > cursor) parts.push(text.slice(cursor, range.start));
    parts.push(
      <mark key={`${range.start}-${index}`} className={`mark mark--${range.polarity}`}>
        {text.slice(range.start, range.end)}
      </mark>,
    );
    cursor = range.end;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));

  return <p className="markup__text">{parts}</p>;
}
