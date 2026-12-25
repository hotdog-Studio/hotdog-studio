/*
 * The /quality page's script (§4.2): it asks for the summary of the pipeline run that shipped the
 * build, and draws what comes back. It ships to the browser, so it imports only the quality
 * modules.
 */
import { drawQuality } from '../lib/quality-draw';
import { SUMMARY_PATH, toQualityState, type SummaryAnswer } from '../lib/quality-state';

async function askForSummary(): Promise<SummaryAnswer> {
  try {
    const response = await fetch(SUMMARY_PATH);
    return { status: response.status, text: await response.text() };
  } catch {
    return undefined;
  }
}

const root = document.querySelector<HTMLElement>('[data-quality]');
if (root) {
  void askForSummary().then((answer) => drawQuality(root, toQualityState(answer)));
}
