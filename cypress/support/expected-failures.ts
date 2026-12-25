// The failed responses a test has said it expects. The guard in guards.ts lets each one through
// once, and fails the test for one that never came. No Cypress global here: a unit test imports it.

export interface ExpectedFailures {
  /** Expects one response with this status from this path, query included. */
  expect(status: number, path: string): void;
  /** Whether this response was expected. It takes the expectation, so the next one is not. */
  take(status: number, url: string): boolean;
  /** One line for each expectation that nothing took, and then forgets them all. */
  unmet(): string[];
}

export function createExpectedFailures(): ExpectedFailures {
  let waiting: { status: number; path: string }[] = [];
  return {
    expect(status, path) {
      waiting.push({ status, path });
    },
    take(status, url) {
      if (!URL.canParse(url)) return false;
      const { pathname, search } = new URL(url);
      const found = waiting.findIndex(
        (failure) => failure.status === status && failure.path === `${pathname}${search}`,
      );
      if (found === -1) return false;
      waiting.splice(found, 1);
      return true;
    },
    unmet() {
      const lines = waiting.map(
        ({ status, path }) => `the ${status} expected from ${path} never came`,
      );
      waiting = [];
      return lines;
    },
  };
}
