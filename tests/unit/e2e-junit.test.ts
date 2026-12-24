import { describe, expect, it } from 'vitest';
import { reportBelongsTo, withPassInClassNames } from '../../scripts/e2e/junit';

const xml = [
  '<testsuites name="e2e chrome">',
  '  <testsuite name="e2e chrome.Work" tests="2">',
  '    <testcase name="has one h1, &quot;Work&quot;" time="0.1" classname="Work">',
  '    </testcase>',
  '    <testcase name="a &gt; b" time="0.1" classname="Album.without JavaScript">',
  '      <failure message="x" type="AssertionError"><![CDATA[expected classname="Work" to equal 1]]></failure>',
  '    </testcase>',
  '  </testsuite>',
  '</testsuites>',
].join('\n');

describe('withPassInClassNames', () => {
  it('puts the pass in front of every test case class name, and nowhere else', () => {
    const tagged = withPassInClassNames(xml, 'chrome-phone');
    expect(tagged).toContain('classname="chrome-phone.Work">');
    expect(tagged).toContain('classname="chrome-phone.Album.without JavaScript">');
    expect(tagged).toContain('<![CDATA[expected classname="Work" to equal 1]]>');
    expect(tagged.match(/chrome-phone\./g)).toHaveLength(2);
  });
});

describe('reportBelongsTo', () => {
  it("knows a pass's own report files", () => {
    expect(reportBelongsTo('e2e-chrome.0f3a.xml', 'chrome')).toBe(true);
    expect(reportBelongsTo('e2e-chrome-phone.0f3a.xml', 'chrome')).toBe(false);
    expect(reportBelongsTo('e2e-chrome-phone.0f3a.xml', 'chrome-phone')).toBe(true);
    expect(reportBelongsTo('unit.xml', 'chrome')).toBe(false);
  });
});
