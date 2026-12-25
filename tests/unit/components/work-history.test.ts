import { describe, expect, it } from 'vitest';
import WorkHistory from '../../../src/components/WorkHistory.astro';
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
const text = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, ' ').trim();
const ownParagraphs = (role: Element) =>
  [...role.children].filter((child) => child.localName === 'p').map(text);

describe('WorkHistory', () => {
  it('is a section labelled by its heading, "Work history"', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [full] });
    const section = doc.querySelector('section');
    const heading = section?.querySelector('h2');
    expect(heading?.textContent).toBe('Work history');
    expect(heading?.id).toBe('work-history-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('work-history-heading');
  });

  it('lists the roles in the order given, each headed by its employer at level 3', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [full, bare] });
    expect([...doc.querySelectorAll('ol > li > h3')].map(text)).toEqual([
      'Harbour Authority',
      'Lighthouse Board',
    ]);
  });

  it('puts the job title and the period on one line', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [full, bare] });
    expect(
      [...doc.querySelectorAll('ol > li')].map((role) => text(role.querySelector('p'))),
    ).toEqual(['Principal tester, May 2021 to now', 'Tester, 2015 to 2021']);
  });

  it('orders a role: the employer, the line, the summary, then the points', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [full, bare] });
    expect(
      [...doc.querySelectorAll('ol > li')].map((role) =>
        [...role.children].map((child) => child.localName),
      ),
    ).toEqual([
      ['h3', 'p', 'p', 'ul'],
      ['h3', 'p'],
    ]);
  });

  it('shows the summary and the points of interest of a role that has them', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [full] });
    const role = doc.querySelector('ol > li');
    expect(role && ownParagraphs(role)).toEqual([
      'Principal tester, May 2021 to now',
      'Testing the tide tables.',
    ]);
    expect([...(role?.querySelectorAll('ul > li') ?? [])].map(text)).toEqual([
      'Built the buoy simulator.',
      'Cut the nightly run to ten minutes.',
    ]);
  });

  it('leaves out the summary and the points list of a role that has neither', async () => {
    const noPoints = { ...bare, employer: 'Pier Trust', points: [] };
    const doc = await renderHtml(WorkHistory, { roles: [bare, noPoints] });
    const roles = [...doc.querySelectorAll('ol > li')];
    expect(roles).toHaveLength(2);
    // The test above finds both in a role that has them, so finding neither here is an answer.
    for (const role of roles) {
      expect(ownParagraphs(role)).toHaveLength(1);
      expect(role.querySelector('ul')).toBeNull();
    }
  });

  // Safari drops the list role from a list with no bullets.
  it('keeps the list of roles a list', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [full] });
    expect(doc.querySelector('ol')?.getAttribute('role')).toBe('list');
  });

  it('renders nothing when there are no roles', async () => {
    const doc = await renderHtml(WorkHistory, { roles: [] });
    expect(doc.querySelector('section')).toBeNull();
    expect(doc.body.textContent.trim()).toBe('');
  });
});
