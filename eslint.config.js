import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import cypress from 'eslint-plugin-cypress';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// The Cypress suite is three layers that never mix: pages say what is there, actions do what a
// visitor does, and specs say what should happen. tests/unit/cypress-layers.test.ts proves that
// each rule below can fail.
const ACTS = [
  'blur',
  'check',
  'clear',
  'click',
  'dblclick',
  'focus',
  'go',
  'press',
  'reload',
  'rightclick',
  'scrollIntoView',
  'scrollTo',
  'select',
  'selectFile',
  'submit',
  'trigger',
  'type',
  'uncheck',
  'viewport',
  'visit',
];
const QUERIES = [
  'children',
  'closest',
  'contains',
  'filter',
  'find',
  'findOne',
  'get',
  'getByLabelText',
  'getByRole',
  'getByText',
  'getOne',
  'not',
  'oneByRole',
  'oneByText',
  'parents',
  'siblings',
  'within',
];
// Each takes one element out of several, or steps from one to another. `children` belongs here only
// without a selector: with one it is a query, above.
const PICKS = ['eq', 'first', 'last', 'next', 'parent', 'prev'];
// The words between an expect() and Chai's own eq().
const CHAI_CHAIN = [
  'also',
  'and',
  'at',
  'be',
  'been',
  'but',
  'deep',
  'does',
  'has',
  'have',
  'is',
  'not',
  'of',
  'same',
  'still',
  'that',
  'to',
  'which',
  'with',
];
const named = (names) => `/^(${names.join('|')})$/`;
const method = (names) =>
  `CallExpression[callee.type="MemberExpression"][callee.property.name=${named(names)}]`;
// `siteActions.visit('/')` calls an action; it is not an act. Anything imported as …Actions is exempt.
const acts = (message) => ({
  selector: `${method(ACTS)}:not([callee.object.name=/Actions$/])`,
  message,
});
const asserts = (message) => ({ selector: method(['should', 'and']), message });
// A query takes a selector, a role or a text. An array's own find() or filter() takes a function,
// so it is left alone.
const queries = (message) => [
  { selector: `${method(QUERIES)}[arguments.0.type=/^(Literal|TemplateLiteral)$/]`, message },
  {
    selector: `CallExpression[callee.object.name="cy"][callee.property.name=${named(QUERIES)}]`,
    message,
  },
];
// Which element is meant is for a page to say. Left alone: a function of the suite's own, such as
// `lightboxActions.next()`, and Chai's `expect(count).to.eq(1)`.
const picks = (message) =>
  [method(PICKS), `${method(['children'])}[arguments.length=0]`].map((picking) => ({
    selector: `${picking}:not([callee.object.name=/(Actions|Page)$/]):not([callee.object.callee.name="expect"]):not([callee.object.property.name=${named(CHAI_CHAIN)}])`,
    message,
  }));
const noChaining = {
  selector: `CallExpression[callee.object.type="CallExpression"][callee.object.callee.property.name=${named(ACTS)}]`,
  message:
    'Do not chain off a command that acts: the page may have changed. Start again from the page.',
};
const noForce = {
  selector: 'Property[key.name="force"][value.value=true]',
  message: 'No forced actions: a visitor cannot click what is covered or hidden.',
};
// A size, an attribute or a property is a fact for a page to yield. `.invoke()` is neither an act
// nor a query, so without this a spec could read one for itself.
const noInvoke = {
  selector: method(['invoke']),
  message: 'A spec never reads from the page itself: make it a fact that a page yields.',
};
const NO_EXCLUSIVE =
  'No .only, .skip or x-prefixed test in a committed spec: it drops coverage without a failure.';
const noExclusive = [
  {
    selector:
      'CallExpression[callee.type="MemberExpression"][callee.object.name=/^(describe|context|it|specify)$/][callee.property.name=/^(only|skip)$/]',
    message: NO_EXCLUSIVE,
  },
  {
    selector: 'CallExpression[callee.name=/^x(describe|context|it|specify)$/]',
    message: NO_EXCLUSIVE,
  },
  {
    selector: 'CallExpression[callee.object.type="ThisExpression"][callee.property.name="skip"]',
    message: NO_EXCLUSIVE,
  },
];
const noOwnSettings = {
  selector:
    'CallExpression[callee.name=/^(describe|context|it|specify)$/] > ObjectExpression > Property[key.name=/^(retries|testIsolation)$/]',
  message:
    "A test never sets its own retries or test isolation: the suite's settings live in cypress.config.ts.",
};
const banGlobals = (names, message) => ['error', ...names.map((name) => ({ name, message }))];
const banImports = (folder, message) => [
  'error',
  { patterns: [{ group: [`**/${folder}/**`, `**/${folder}`], message }] },
];

export default defineConfig(
  {
    ignores: [
      'dist/',
      'dist-fixtures/',
      '.astro/',
      'reports/',
      'src/generated/',
      'public/photos/',
      '.cache/',
      // Scratch workspace, kept out of git by its own nested .gitignore.
      '.superpowers/',
    ],
  },
  js.configs.recommended,
  tseslint.configs.strict,
  astro.configs.recommended,
  { languageOptions: { globals: globals.node } },
  // Client scripts run in the browser, bundled by Astro.
  { files: ['src/scripts/**'], languageOptions: { globals: globals.browser } },
  { files: ['cypress/**'], ...cypress.configs.recommended },
  {
    files: ['cypress/**'],
    rules: {
      'cypress/no-pause': 'error',
      'cypress/no-debug': 'error',
      'cypress/no-async-before': 'error',
      'no-restricted-syntax': ['error', noForce],
    },
  },
  {
    files: ['cypress/e2e/**', 'cypress/visual/**', 'cypress/candidate/**'],
    rules: {
      'no-restricted-globals': banGlobals(
        ['cy', 'Cypress'],
        'A spec never uses cy or Cypress. Call an action, then assert on what a page returns.',
      ),
      'no-restricted-syntax': [
        'error',
        noForce,
        acts('A spec never acts. Put this in an action.'),
        ...queries('A spec never queries. Put this in a page.'),
        ...picks('A spec never picks from what a page yields. Put this in a page.'),
        noInvoke,
        noOwnSettings,
        ...noExclusive,
      ],
      'no-restricted-imports': banImports(
        'support',
        'A spec never imports from support/. Call an action or ask a page.',
      ),
    },
  },
  {
    // The self-check proves what `cy` itself still refuses, so it may use `cy`. It still may
    // not drop a test or set its own retries.
    files: ['cypress/self-check/**'],
    rules: {
      'no-restricted-syntax': ['error', noForce, noOwnSettings, ...noExclusive],
    },
  },
  {
    files: ['cypress/actions/**'],
    rules: {
      'no-restricted-globals': banGlobals(
        ['expect', 'assert'],
        'An action never asserts. Assert in the spec.',
      ),
      'no-restricted-syntax': [
        'error',
        noForce,
        asserts('An action never asserts. Assert in the spec.'),
        ...queries('An action never queries. Ask a page for the element.'),
        ...picks('An action never picks an element. Ask a page for it.'),
        noChaining,
      ],
    },
  },
  {
    files: ['cypress/pages/**'],
    rules: {
      'no-restricted-globals': banGlobals(
        ['expect', 'assert'],
        'A page never asserts. Assert in the spec.',
      ),
      'no-restricted-syntax': [
        'error',
        noForce,
        acts('A page never acts. Put this in an action.'),
        asserts('A page never asserts. Assert in the spec.'),
      ],
      'no-restricted-imports': banImports('actions', 'A page never imports an action.'),
    },
  },
);
