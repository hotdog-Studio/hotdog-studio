import { parseQualitySummary, type QualitySummary } from './quality-schema';

export const SUMMARY_PATH = '/quality/summary.json';

export type QualityState =
  { kind: 'results'; summary: QualitySummary } | { kind: 'none' } | { kind: 'unreadable' };

/** What asking for the summary came to: the answer's status and body, or `undefined` if no answer came. */
export type SummaryAnswer = { status: number; text: string } | undefined;

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Only a 200 carries a summary. A build with none answers 404, and the container answers 204
 * (§4.2), so every other status means there are no results rather than broken ones.
 */
export function toQualityState(answer: SummaryAnswer): QualityState {
  if (answer?.status !== 200) return { kind: 'none' };
  const summary = parseQualitySummary(parseJson(answer.text));
  return summary ? { kind: 'results', summary } : { kind: 'unreadable' };
}
