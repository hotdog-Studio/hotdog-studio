import { describe, expect, it } from 'vitest';
import { lighthouseEnv } from '../../scripts/prod/lighthouse-env';

describe('lighthouseEnv', () => {
  const inherited = {
    PATH: '/usr/bin',
    CHROME_PATH: '/opt/chrome',
    lhci_assert__preset: 'lighthouse:recommended',
    LHCI_UPLOAD__TARGET: 'temporary-public-storage',
    Lhci_Token: 'a-token',
    LHCITEST: 'no underscore after LHCI',
    MY_LHCI_NOTE: 'LHCI_ is not where the name begins',
  };

  it('leaves out every variable whose name begins LHCI_, whatever the case of its letters, and keeps every other as it was', () => {
    expect(lighthouseEnv(inherited).env).toEqual({
      PATH: '/usr/bin',
      CHROME_PATH: '/opt/chrome',
      LHCITEST: 'no underscore after LHCI',
      MY_LHCI_NOTE: 'LHCI_ is not where the name begins',
    });
    expect(inherited.LHCI_UPLOAD__TARGET).toBe('temporary-public-storage');
  });

  it('gives the names it left out, in order, and no values', () => {
    expect(lighthouseEnv(inherited).leftOut).toEqual([
      'LHCI_UPLOAD__TARGET',
      'Lhci_Token',
      'lhci_assert__preset',
    ]);
    expect(lighthouseEnv({ PATH: '/usr/bin' }).leftOut).toEqual([]);
  });
});
