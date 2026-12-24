import { expect, it } from 'vitest';
import { requestKind } from '../../cypress/support/request-kind';

const SITE = 'http://localhost:4321';

it.each([
  ['http://localhost:4321/', 'local'],
  ['http://localhost:4321/_astro/site.css?v=1', 'local'],
  ['http://localhost:4322/', 'unexpected'], // another port is another origin
  ['https://localhost:4321/', 'unexpected'], // so is another scheme
  ['http://127.0.0.1:4321/', 'unexpected'],
  ['http://localhost.evil.example:4321/', 'unexpected'],
  ['https://img.shields.io/badge/tests-passing-brightgreen', 'badge'],
  ['http://img.shields.io/badge/tests-passing-brightgreen', 'unexpected'], // the CSP allows https only
  ['https://img.shields.io.evil.example/badge/x', 'unexpected'],
  ['https://img.shields.io@evil.example/badge/x', 'unexpected'], // the host is evil.example
  ['https://evil.example/img.shields.io/badge.svg', 'unexpected'],
  ['https://other.shields.io/badge/x', 'unexpected'],
  ['https://github.com/example/repo/actions/workflows/ci.yml/badge.svg', 'badge'],
  ['https://github.com/example/repo/actions/workflows/ci.yml/badge.svg?branch=main', 'badge'],
  ['https://github.com/example/repo', 'unexpected'], // only an .svg is a badge
  ['https://github.com/example/repo?file=badge.svg', 'unexpected'],
  ['https://github.com.evil.example/badge.svg', 'unexpected'],
  ['http://github.com/example/repo/badge.svg', 'unexpected'], // the CSP allows https only
  ['https://raw.githubusercontent.com/example/repo/badge.svg', 'unexpected'],
  ['https://fonts.googleapis.com/css2?family=Inter', 'unexpected'],
  ['not a url', 'unexpected'],
])('requestKind(%j) is %s', (url, expected) => {
  expect(requestKind(url, SITE)).toBe(expected);
});
