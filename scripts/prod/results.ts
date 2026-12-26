// What a browser gate found, page by page, kept as one JSON file that grows with the run.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/** A Cypress task that adds one entry to the list in `file` and writes the whole list again. */
export function resultsIn(file: string): (entry: unknown) => null {
  const entries: unknown[] = [];
  return (entry) => {
    entries.push(entry);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(entries, null, 2)}\n`);
    // A task has to return something, and null is its "nothing".
    return null;
  };
}
