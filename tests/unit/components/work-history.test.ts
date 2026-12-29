import { describe, expect, it } from 'vitest';
import WorkHistory from '../../../src/components/WorkHistory.astro';
import { textOf } from '../../support/product-shots';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const full = {
  employer: 'Harbour Authority',
  title: 'Principal tester',
  period: 'May 2021 to now',
  summary: 'Testing the tide tables.',
  points: ['Built the buoy simulator.', 'Cut the nightly run to ten minutes.'],
};
const bare = { employer: 'Lighthouse Board', title: 'Tester', period: '2015 to 2021' };
const render = (roles: readonly object[]) => renderHtml(WorkHistory, { roles, no: 2, of: 3 });
const jobs = (doc: Document) => [...doc.querySelectorAll('ol > li')];
const children = (element: Element | null | undefined) =>
  [...(element?.children ?? [])].map((child) => child.localName);

describe('WorkHistory', () => {
  it('is a section labelled by its heading, "Work history"', async () => {
    const doc = await render([full]);
    const section = doc.querySelector('section');
    const heading = section?.querySelector('h2');
    expect(heading?.textContent).toBe('Work history');
    expect(heading?.id).toBe('work-history-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('work-history-heading');
  });

  it('lists the roles in the order given, each headed by its employer at level 3', async () => {
    const doc = await render([full, bare]);
    expect(jobs(doc).map((job) => textOf(job.querySelector('h3')))).toEqual([
      'Harbour Authority',
      'Lighthouse Board',
    ]);
  });

  // The heading first, so that a reader going from heading to heading hears the employer and then
  // the rest; the stylesheet lifts the period above it.
  it('heads a role with its employer, then the period in a tag, then the job title', async () => {
    const doc = await render([full, bare]);
    expect(
      jobs(doc).map((job) => {
        const head = job.firstElementChild;
        return [...(head?.children ?? [])].map((child) => [child.localName, textOf(child)]);
      }),
    ).toEqual([
      [
        ['h3', 'Harbour Authority'],
        ['p', 'May 2021 to now'],
        ['p', 'Principal tester'],
      ],
      [
        ['h3', 'Lighthouse Board'],
        ['p', '2015 to 2021'],
        ['p', 'Tester'],
      ],
    ]);
    for (const job of jobs(doc)) {
      expect(job.querySelectorAll('.shelf-tag')).toHaveLength(1);
      expect(job.querySelector('.shelf-tag')?.nextElementSibling?.classList.contains('meta')).toBe(
        true,
      );
    }
  });

  it('lights the tag of the role they have now, and of no other', async () => {
    const doc = await render([full, bare]);
    expect(
      jobs(doc).map((job) => {
        const lights = [...job.querySelectorAll('.shelf-tag > .shelf-led')];
        return lights.map((light) => light.classList.contains('shelf-led--on'));
      }),
    ).toEqual([[true], [false]]);
  });

  it('puts the summary and then the points of interest on the other side', async () => {
    const doc = await render([full]);
    const body = doc.querySelector('ol > li > .job-body');
    expect(children(body)).toEqual(['p', 'ul']);
    expect(textOf(body?.querySelector('p'))).toBe('Testing the tide tables.');
    expect([...(body?.querySelectorAll('ul > li') ?? [])].map(textOf)).toEqual([
      'Built the buoy simulator.',
      'Cut the nightly run to ten minutes.',
    ]);
  });

  it('shows the one of the two that a role has', async () => {
    const doc = await render([
      { ...bare, summary: 'Lamps.' },
      { ...bare, points: ['Trimmed the wicks.'] },
    ]);
    expect(jobs(doc).map((job) => children(job.querySelector('.job-body')))).toEqual([
      ['p'],
      ['ul'],
    ]);
  });

  it('gives a role with neither no other side and no empty element', async () => {
    const doc = await render([bare, { ...bare, employer: 'Pier Trust', points: [] }]);
    expect(jobs(doc)).toHaveLength(2);
    for (const job of jobs(doc)) {
      expect(children(job)).toEqual(['div']);
      const empty = [...job.querySelectorAll('*')].filter(
        (element) => element.textContent.trim() === '',
      );
      // The light is the one element with nothing in it: it is drawn, not written.
      expect(empty.map((element) => element.classList.contains('shelf-led'))).toEqual([true]);
    }
  });

  // Safari drops the list role from a list with no bullets.
  it('keeps the list of roles a list', async () => {
    const doc = await render([full]);
    expect(doc.querySelector('ol')?.getAttribute('role')).toBe('list');
  });

  it('renders nothing when there are no roles', async () => {
    const doc = await render([]);
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });
});
