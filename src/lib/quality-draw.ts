/**
 * Draws a state into the component's markup (`QualityReport.astro`). The page's script ships this
 * to the browser. All text goes in as text nodes, and nothing sets `style`: the content policy
 * allows neither markup from data nor style attributes.
 */
import type { Gate, GateStatus, QualitySummary } from './quality-schema';
import {
  SUMMARY_PATH,
  toQualityState,
  type QualityState,
  type SummaryAnswer,
} from './quality-state';

const STATUS_WORDS: Record<GateStatus, string> = {
  passed: 'Passed',
  failed: 'Failed',
  missing: 'Not run',
};

/** '2026-12-20 14:03 UTC', the same text in every browser. */
export function formatBuiltAt(builtAt: string): string {
  const iso = new Date(builtAt).toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

function createLink(document: Document, href: string, text: string): HTMLAnchorElement {
  const link = document.createElement('a');
  link.setAttribute('href', href);
  link.textContent = text;
  return link;
}

/** The status line's words and links for a state. */
function statusLine(root: HTMLElement, state: QualityState): (Node | string)[] {
  const document = root.ownerDocument;
  if (state.kind === 'none') {
    const repository = root.dataset['repository'] ?? '';
    return [
      'No pipeline results were published with this build. ',
      createLink(document, repository, 'View the repository'),
    ];
  }
  if (state.kind === 'unreadable') {
    return [
      'The pipeline results published with this build could not be read. ',
      createLink(document, SUMMARY_PATH, 'Open the raw file'),
    ];
  }
  const { number, commit, commitUrl, builtAt, ci } = state.summary.build;
  const time = document.createElement('time');
  time.setAttribute('datetime', builtAt);
  time.textContent = formatBuiltAt(builtAt);
  return [
    `Build ${number}, commit `,
    createLink(document, commitUrl, commit.slice(0, 7)),
    ', built ',
    time,
    ` by ${ci}.`,
  ];
}

/** Writes a gate's status and figures into its item: "Not run" and nothing if there is no gate. */
function drawResult(item: Element, gate: Gate | undefined): void {
  const status = item.querySelector('[data-gate-status]');
  if (status) status.textContent = STATUS_WORDS[gate?.status ?? 'missing'];
  const figures = (gate?.figures ?? []).flatMap(({ label, value }, index) => {
    const figure = item.ownerDocument.createElement('span');
    figure.textContent = `${label} ${value}`;
    return index === 0 ? [figure] : [', ', figure];
  });
  item.querySelector('[data-gate-figures]')?.replaceChildren(...figures);
}

/** A new item for a gate the page does not list: a copy of a listed one keeps its styles' scope. */
function copyItem(listed: Element, gate: Gate): Element {
  const item = listed.cloneNode(true) as Element;
  item.setAttribute('data-gate', gate.id);
  item.querySelector('[data-gate-description]')?.remove();
  const heading = item.querySelector('h2');
  if (heading) heading.textContent = gate.label;
  return item;
}

function drawGates(root: HTMLElement, gates: Gate[]): void {
  const items = [...root.querySelectorAll('[data-gate]')];
  const listed = new Set(items.map((item) => item.getAttribute('data-gate')));
  for (const item of items) {
    const id = item.getAttribute('data-gate');
    drawResult(
      item,
      gates.find((gate) => gate.id === id),
    );
  }
  const last = items.at(-1);
  if (!last) return;
  for (const gate of gates.filter(({ id }) => !listed.has(id))) {
    const item = copyItem(last, gate);
    drawResult(item, gate);
    last.parentElement?.append(item);
  }
}

function drawContent(root: HTMLElement, content: QualitySummary['content']): void {
  for (const [key, count] of Object.entries(content)) {
    const place = root.querySelector(`[data-count="${key}"]`);
    if (place) place.textContent = String(count);
  }
  root.querySelector('[data-quality-content]')?.removeAttribute('hidden');
}

/** Fills the component's `[data-quality]` with a state. Only results fill the gates and counts. */
export function drawQuality(root: HTMLElement, state: QualityState): void {
  root.querySelector('[data-quality-status]')?.replaceChildren(...statusLine(root, state));
  if (state.kind !== 'results') return;
  drawGates(root, state.summary.gates);
  drawContent(root, state.summary.content);
}

/**
 * Draws what asking for the summary came to. The page never goes quiet: whatever is thrown while
 * the answer is read or drawn, the results are shown as ones that could not be read.
 */
export function drawAnswer(root: HTMLElement, answer: SummaryAnswer): void {
  try {
    drawQuality(root, toQualityState(answer));
  } catch {
    drawQuality(root, { kind: 'unreadable' });
  }
}
