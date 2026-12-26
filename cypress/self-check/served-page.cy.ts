// The readers of a served page find what they look for (cypress/pages/served-document.ts). The
// fixture build must not serve a page like this one, so it is parsed here from a string.
import * as servedDocument from '../pages/served-document';

const PAGE = `<!doctype html>
<html lang="en">
  <head>
    <script>window.ran = true;</script>
    <script type="application/ld+json">{"@type":"Person"}</script>
    <script type="module" src="/_astro/page.js"></script>
    <style>p { color: red; }</style>
  </head>
  <body><p style="color: red">Text</p></body>
</html>`;

describe('the reading of a served page', () => {
  const page = new DOMParser().parseFromString(PAGE, 'text/html');

  it('finds an inline script, and does not take a JSON-LD block or a script file for one', () => {
    expect(servedDocument.inlineScripts(page)).to.deep.equal(['<script></script>']);
  });

  it('counts every script that runs, and no JSON-LD block', () => {
    expect(servedDocument.scripts(page)).to.deep.equal([
      '<script></script>',
      '<script type="module" src="/_astro/page.js"></script>',
    ]);
    expect(servedDocument.moduleScripts(page)).to.have.length(1);
  });

  it('reads a JSON-LD block as the data it is', () => {
    expect(servedDocument.dataBlocks(page)).to.deep.equal(['{"@type":"Person"}']);
  });

  it('finds a style attribute and a style element', () => {
    expect(servedDocument.styleAttributes(page)).to.deep.equal(['<p style="color: red"></p>']);
    expect(servedDocument.styleElements(page)).to.deep.equal(['<style></style>']);
  });
});
