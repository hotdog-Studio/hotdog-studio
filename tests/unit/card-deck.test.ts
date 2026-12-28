import { describe, expect, it } from 'vitest';
import {
  deckPosition,
  SWIPE_MIN_PX,
  swipeTurn,
  TURN_EVERY_MS,
  turnedFront,
  turnsByItself,
  type DeckState,
} from '../../src/lib/card-deck';

const positions = (count: number, front = 0) =>
  Array.from({ length: count }, (_, index) => deckPosition(index, front, count));

describe('deckPosition', () => {
  it.each([
    [1, 0, ['0']],
    [2, 0, ['0', '1']],
    [3, 0, ['0', '1', '-1']],
    [4, 0, ['0', '1', '2', '-1']],
    [4, 1, ['-1', '0', '1', '2']],
    [5, 0, ['0', '1', '2', '-2', '-1']],
    [7, 0, ['0', '1', '2', 'out', 'out', '-2', '-1']],
  ])('places a deck of %i with card %i in front', (count, front, expected) => {
    expect(positions(count, front)).toEqual(expected);
  });

  it('wraps round both ends: the last card in front, and the first beside it', () => {
    expect(positions(7, 6)).toEqual(['1', '2', 'out', 'out', '-2', '-1', '0']);
  });
});

describe('turnedFront', () => {
  it.each([
    [0, 1, 4, 1],
    [0, -1, 4, 3],
    [3, 1, 4, 0],
    [1, 2, 5, 3],
    [1, -3, 5, 3],
    [0, -9, 4, 3],
    [0, 1, 1, 0],
  ])('from %i, a turn of %i in a deck of %i puts %i in front', (front, by, count, expected) => {
    expect(turnedFront(front, by, count)).toBe(expected);
  });
});

describe('turnsByItself', () => {
  const turning: DeckState = {
    motionAllowed: true,
    paused: false,
    hovered: false,
    focused: false,
    inView: true,
    pageVisible: true,
  };

  it('turns a deck that is in view on a visible page, left alone, where motion is welcome', () => {
    expect(turnsByItself(turning)).toBe(true);
  });

  it.each([
    ['motion is not wanted', { motionAllowed: false }],
    ['the visitor has paused it', { paused: true }],
    ['a pointer is over it', { hovered: true }],
    ['the focus is inside it', { focused: true }],
    ['it is out of view', { inView: false }],
    ['the page is hidden', { pageVisible: false }],
  ])('does not turn it while %s', (_why, change) => {
    expect(turnsByItself({ ...turning, ...change })).toBe(false);
  });
});

describe('swipeTurn', () => {
  it.each([
    [-39, 0],
    [-40, 1],
    [-41, 1],
    [39, 0],
    [40, -1],
    [41, -1],
    [0, 0],
  ])('a drag %i pixels across turns by %i', (dx, turn) => {
    expect(swipeTurn(dx, 0)).toBe(turn);
  });

  it.each([
    ['straight down', 0, 200],
    ['more down than across', -60, 80],
    ['as far down as across, to the left', -80, 80],
    ['as far down as across, to the right', 80, -80],
  ])('a drag %s turns nothing', (_way, dx, dy) => {
    expect(swipeTurn(dx, dy)).toBe(0);
  });

  it('turns for a drag that is more across than down', () => {
    expect([swipeTurn(-81, -80), swipeTurn(81, 80)]).toEqual([1, -1]);
  });
});

describe('the figures', () => {
  it('waits seven seconds between turns, and takes 40 pixels for a swipe', () => {
    expect([TURN_EVERY_MS, SWIPE_MIN_PX]).toEqual([7000, 40]);
  });
});
