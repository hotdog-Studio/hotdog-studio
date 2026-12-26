import { describe, expect, it } from 'vitest';
import { RELEASE_STAGE, stagePrograms } from '../../scripts/prod/stages';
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

describe('--allow-placeholders', () => {
  it('reaches the link gate, and changes nothing else about the stages', () => {
    const [without, allowed] = [false, true].map((allowPlaceholders) =>
      stagePrograms({ allowPlaceholders }),
    );
    const changed = (allowed ?? []).filter(
      (stage, index) => JSON.stringify(stage) !== JSON.stringify(without?.[index]),
    );
    expect(changed.map(({ name, args }) => [name, args.at(-1)])).toEqual([
      ['links', '--allow-placeholders'],
    ]);
  });
});

describe('the stage of test:release', () => {
  it('names a report of its own, which no stage of test:prod removes, and is no gate of the summary', () => {
    expect(RELEASE_STAGE).toMatchObject({
      name: 'release',
      reports: ['reports/junit/release.xml'],
    });
    const others = stagePrograms({ allowPlaceholders: false });
    expect(others.map(({ name }) => name)).not.toContain('release');
    expect(others.flatMap(({ reports }) => reports)).not.toContain('reports/junit/release.xml');
    expect(QUALITY_GATES.map(({ id }) => id)).not.toContain('release');
  });
});
