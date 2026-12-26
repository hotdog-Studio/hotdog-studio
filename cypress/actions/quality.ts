// What a visitor does on the quality page, and what the request for the pipeline's summary can
// come to.
import * as siteActions from './site';

const SUMMARY = '/quality/summary.json';

// Lets the held request go. Set once the page has asked.
let release: (() => void) | undefined;

export function visit(): void {
  siteActions.visit('/quality');
}

// The page is given this answer in place of the server's.
export function visitWithSummary(statusCode: number, body?: string): void {
  if (statusCode >= 400) siteActions.expectFailedResponse(statusCode, SUMMARY);
  cy.intercept(SUMMARY, body === undefined ? { statusCode } : { statusCode, body });
  visit();
}

export function visitWithSummaryUnreachable(): void {
  cy.intercept(SUMMARY, { forceNetworkError: true });
  visit();
}

// The request waits for letSummaryThrough(). It is then answered with the 204 of a build with no
// summary, or with a 200 that holds nothing to read, or goes on to the server, which has the
// fixture's.
export function visitWithSummaryHeld(answer: 'fixture' | 'nothing' | 'unreadable'): void {
  release = undefined;
  cy.intercept(SUMMARY, (request) => {
    return new Promise<void>((resolve) => {
      release = resolve;
    }).then(() => {
      if (answer === 'nothing') request.reply({ statusCode: 204 });
      if (answer === 'unreadable') request.reply({ statusCode: 200, body: '' });
    });
  }).as('summary');
  visit();
}

export function letSummaryThrough(): void {
  // The page may not have asked yet.
  cy.wait('@summary.request');
  cy.then(() => {
    if (release === undefined) throw new Error('no request for the summary is being held');
    release();
  });
}
