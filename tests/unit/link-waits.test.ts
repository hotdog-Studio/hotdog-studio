import { describe, expect, it } from 'vitest';
import {
  givenUp,
  LONGEST_WAIT_S,
  MORE_TRIES,
  STAGE_LIMIT_S,
  type Wait,
} from '../../scripts/prod/link-waits';

const SLOW = 'https://slow.example/';
const wait = (seconds = 1, status = 429, url = SLOW): Wait => ({ url, status, seconds });
const times = (count: number, one = wait()): Wait[] => Array.from({ length: count }, () => one);
const none = new Set<string>();

describe('which addresses the link gate gives up on', () => {
  it('the bounds are 2 more tries, a wait of 60 seconds and a stage of 5 minutes', () => {
    expect([MORE_TRIES, LONGEST_WAIT_S, STAGE_LIMIT_S]).toEqual([2, 60, 300]);
  });

  it('one that answers 429 a third time, and not before', () => {
    expect(givenUp(times(2), none, false)).toEqual(new Map());
    expect(givenUp(times(3), none, false)).toEqual(
      new Map([[SLOW, 'still answered 429 at try 3 of 3']]),
    );
  });

  it('one that asks for a longer wait than the gate waits, at once', () => {
    expect(givenUp([wait(LONGEST_WAIT_S)], none, false)).toEqual(new Map());
    expect(givenUp([wait(3600)], none, false)).toEqual(
      new Map([
        [SLOW, 'answered 429 and asked for a wait of 3600 s, and the gate waits 60 s at most'],
      ]),
    );
  });

  it('one that is still waited for when the time is up, whatever it answered', () => {
    expect(givenUp([wait(), wait(4, 0, 'https://down.example/')], none, true)).toEqual(
      new Map([
        [SLOW, "answered 429, and was still waited for when the gate's 5 minutes were up"],
        [
          'https://down.example/',
          "did not answer, and was still waited for when the gate's 5 minutes were up",
        ],
      ]),
    );
  });

  it('never one that answered in time, and each address by its own count', () => {
    expect(givenUp(times(2), new Set([SLOW]), true)).toEqual(new Map());
    const other = 'https://slow.example/other';
    expect(
      givenUp([...times(2), ...times(2, wait(1, 429, other))], new Set([SLOW, other]), true),
    ).toEqual(new Map());
    expect([
      ...givenUp([...times(3), ...times(2, wait(1, 429, other))], none, false).keys(),
    ]).toEqual([SLOW]);
  });
});
