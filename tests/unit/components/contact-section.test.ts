import { describe, expect, it } from 'vitest';
import ContactSection from '../../../src/components/ContactSection.astro';
import { renderHtml } from '../../support/render';

// Not the fixtures' values, so a component that hard-codes them can't pass.
const contact = {
  no: 4,
  of: 4,
  cv: '/cv/alex-example.pdf',
  email: 'alex@example.com',
  links: {
    github: 'https://github.com/alex-example',
    linkedin: 'https://www.linkedin.com/in/alex-example',
    reelRaffle: 'https://example.com/raffle',
    openMacroBuilder: 'https://omb.example',
    aim: 'https://aim.example',
  },
};

describe('ContactSection', () => {
  it('is a section labelled by its heading, "CV and contact"', async () => {
    const doc = await renderHtml(ContactSection, contact);
    const section = doc.querySelector('section');
    expect(section?.querySelector('h2')?.textContent).toBe('CV and contact');
    expect(section?.querySelector('h2')?.id).toBe('cv-and-contact-heading');
    expect(section?.getAttribute('aria-labelledby')).toBe('cv-and-contact-heading');
  });

  it('offers the CV as a download, in the one filled button', async () => {
    const doc = await renderHtml(ContactSection, contact);
    const buttons = [...doc.querySelectorAll('a.button')];
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(['Download CV']);
    const [cv] = buttons;
    expect(cv?.getAttribute('href')).toBe('/cv/alex-example.pdf');
    expect(cv?.hasAttribute('download')).toBe(true);
    expect(cv?.classList.contains('primary')).toBe(true);
  });

  it('keeps the button, switched off, while there is no CV, and the links beside it', async () => {
    const doc = await renderHtml(ContactSection, { ...contact, cv: undefined });
    const buttons = [...doc.querySelectorAll('a.button')];
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(['Download CV']);
    const [cv] = buttons;
    expect(cv?.hasAttribute('href')).toBe(false);
    expect(cv?.hasAttribute('download')).toBe(false);
    expect(cv?.hasAttribute('tabindex')).toBe(false);
    expect(cv?.getAttribute('role')).toBe('link');
    expect(cv?.getAttribute('aria-disabled')).toBe('true');
    expect(cv?.classList.contains('primary')).toBe(true);
    expect([...doc.querySelectorAll('ul a[href]')].map((a) => a.textContent?.trim())).toEqual([
      'Email',
      'GitHub',
      'LinkedIn',
    ]);
  });

  it('links Email, GitHub and LinkedIn after it, in that order, and nothing else', async () => {
    const doc = await renderHtml(ContactSection, contact);
    const links = [...doc.querySelectorAll('ul a')];
    expect(links.map((link) => [link.textContent?.trim(), link.getAttribute('href')])).toEqual([
      ['Email', 'mailto:alex@example.com'],
      ['GitHub', 'https://github.com/alex-example'],
      ['LinkedIn', 'https://www.linkedin.com/in/alex-example'],
    ]);
    expect([...doc.querySelectorAll('a')].map((link) => link.textContent?.trim())).toEqual([
      'Download CV',
      'Email',
      'GitHub',
      'LinkedIn',
    ]);
  });

  // Safari drops the list role from a list with no bullets.
  it('keeps the list of links a list', async () => {
    const doc = await renderHtml(ContactSection, contact);
    expect(doc.querySelector('ul')?.getAttribute('role')).toBe('list');
  });
});
