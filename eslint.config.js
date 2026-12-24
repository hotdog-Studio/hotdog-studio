import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import cypress from 'eslint-plugin-cypress';
import playwright from 'eslint-plugin-playwright';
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
];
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
      'test-results/',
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
  // The full preset is for specs only. Page objects get just the blocking rules below, and the
  // shared fixtures file under tests/support is deliberately out of scope.
  { files: ['tests/e2e/**'], ...playwright.configs['flat/recommended'] },
  {
    // The recommended preset only warns on the first two and leaves the third off. Make all three
    // errors, so a bare `eslint` run fails on them as well as `npm run lint` with --max-warnings 0.
    // (no-networkidle is already an error in the preset.)
    files: ['tests/e2e/**'],
    rules: {
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-force-option': 'error',
      'playwright/prefer-native-locators': 'error',
    },
  },
  {
    // A page object isn't a spec, so it skips the preset's rules about how a test is structured.
    // It still gets the four rules that keep a suite deterministic and its locators role-based,
    // because a helper can break those as easily as a spec can.
    files: ['tests/support/pages/**'],
    plugins: { playwright },
    rules: {
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/prefer-native-locators': 'error',
    },
  },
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
    files: ['cypress/e2e/**'],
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
        noInvoke,
        ...noExclusive,
      ],
      'no-restricted-imports': banImports('support', 'A spec imports only actions and pages.'),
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
