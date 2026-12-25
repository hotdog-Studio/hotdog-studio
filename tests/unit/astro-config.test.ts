import { afterEach, describe, expect, it, vi } from 'vitest';

// The config reads SITE_MODE as it loads, so each call loads it afresh. An empty SITE_MODE is the real build.
async function integrations(mode: '' | 'fixtures'): Promise<string[]> {
  vi.resetModules();
  vi.stubEnv('SITE_MODE', mode);
  const { default: config } = await import('../../astro.config');
  return (config.integrations ?? [])
    .flat()
    .map((integration) => (integration ? integration.name : ''));
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('astro.config', () => {
  it('a fixture build copies the made-up summary in, and a real build ships none', async () => {
    expect(await integrations('fixtures')).toContain('fixture-quality-summary');
    expect(await integrations('')).not.toContain('fixture-quality-summary');
  });

  it('both builds write a sitemap', async () => {
    expect(
      [await integrations(''), await integrations('fixtures')].map((names) =>
        names.includes('@astrojs/sitemap'),
      ),
    ).toEqual([true, true]);
  });
});
