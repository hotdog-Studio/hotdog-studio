import { describe, expect, it } from 'vitest';
import { lighthouseEnv } from '../../scripts/prod/lighthouse-env';

describe('lighthouseEnv', () => {
  const inherited = {
    PATH: '/usr/bin',
    CHROME_PATH: '/opt/chrome',
    lhci_assert__preset: 'lighthouse:recommended',
    LHCI_UPLOAD__TARGET: 'temporary-public-storage',
    Lhci_Token: 'a-token',
    // Lighthouse CI asks for no underscore after the four letters. It looks for them in capitals,
    // and every letter case is left out all the same: on Windows a name answers to any.
    lhciassert__preset: 'lighthouse:no-pwa',
    LHCIUPLOAD__TARGET: 'temporary-public-storage',
    LhciTest_Mock_Lhr: '{}',
    MY_LHCI_NOTE: 'LHCI is not where the name begins',
  };

  it('leaves out every variable whose name begins LHCI, with or without an underscore and whatever the case of its letters, and keeps every other as it was', () => {
    expect(lighthouseEnv(inherited).env).toEqual({
      PATH: '/usr/bin',
      CHROME_PATH: '/opt/chrome',
      MY_LHCI_NOTE: 'LHCI is not where the name begins',
    });
    expect(inherited.LHCI_UPLOAD__TARGET).toBe('temporary-public-storage');
  });

  it('gives the names it left out, in order, and no values', () => {
    expect(lighthouseEnv(inherited).leftOut).toEqual([
      'LHCIUPLOAD__TARGET',
      'LHCI_UPLOAD__TARGET',
      'LhciTest_Mock_Lhr',
      'Lhci_Token',
      'lhci_assert__preset',
      'lhciassert__preset',
    ]);
    expect(lighthouseEnv({ PATH: '/usr/bin' }).leftOut).toEqual([]);
  });
});
