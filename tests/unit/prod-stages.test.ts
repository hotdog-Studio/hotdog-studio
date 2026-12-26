import { describe, expect, it } from 'vitest';
import { stagePrograms } from '../../scripts/prod/stages';
import { QUALITY_GATES } from '../../src/lib/quality-gates';

describe('the stages of test:prod', () => {
  const programs = stagePrograms({ allowPlaceholders: false });

  it('each names reports of its own and no others: its JUnit file, or a file or a folder called after it', () => {
    for (const { name, reports } of programs) {
      expect(reports.length, name).toBeGreaterThan(0);
      for (const report of reports) {
        expect(
          [`reports/junit/${name}.xml`, `reports/${name}.json`, `reports/${name}`],
          name,
        ).toContain(report);
      }
    }
  });

  it('no stage is listed twice, so no report is removed for two', () => {
    const names = programs.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('every stage is a gate of the quality summary, so none runs that the summary does not read', () => {
    const gates = QUALITY_GATES.map(({ id }) => id);
    for (const { name } of programs) expect(gates, name).toContain(name);
  });
});
