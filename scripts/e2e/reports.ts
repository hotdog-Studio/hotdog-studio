// What an earlier run left behind, so that a report only ever describes this run.
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

export function isEarlierE2eReport(fileName: string): boolean {
  return fileName.startsWith('e2e') && fileName.endsWith('.xml');
}

/** Removes <reportsDir>/junit/e2e*.xml and <reportsDir>/cypress/. Missing folders are fine. */
export function clearEarlierReports(reportsDir: string): void {
  const junitDir = join(reportsDir, 'junit');
  if (existsSync(junitDir)) {
    for (const fileName of readdirSync(junitDir).filter(isEarlierE2eReport)) {
      rmSync(join(junitDir, fileName));
    }
  }
  rmSync(join(reportsDir, 'cypress'), { recursive: true, force: true });
}
