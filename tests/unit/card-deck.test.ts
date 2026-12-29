import { describe, expect, it } from 'vitest';
import {
  arrowTurn,
  cardJumps,
  cardSpins,
  deckPosition,
  makesItsTurn,
  oneTurnOnShelf,
  SWIPE_MIN_PX,
  swipeTurn,
  turnedFront,
  type DeckPosition,
  type OneTurn,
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

// The stylesheet counts a cartridge left of the front as a whole turn round, the one in front as
// half, and one to the right, or out of sight, as none. So a card that crosses from one side to the
// other is the one that would turn right round.
describe('cardSpins', () => {
  const ALL: DeckPosition[] = ['0', '1', '-1', '2', '-2', 'out'];
  const LEFT: DeckPosition[] = ['-1', '-2'];
  const RIGHT: DeckPosition[] = ['1', '2', 'out'];
  const crossing: [DeckPosition, DeckPosition][] = LEFT.flatMap((left) =>
    RIGHT.flatMap((right): [DeckPosition, DeckPosition][] => [
      [left, right],
      [right, left],
    ]),
  );

  it.each(crossing)('is true from %s to %s', (before, after) => {
    expect(cardSpins(before, after)).toBe(true);
  });

  const rest = ALL.flatMap((before) =>
    ALL.map((after): [DeckPosition, DeckPosition] => [before, after]),
  ).filter(([before, after]) => !crossing.some(([b, a]) => b === before && a === after));

  it.each(rest)('is false from %s to %s', (before, after) => {
    expect(cardSpins(before, after)).toBe(false);
  });

  it('covers every pair of positions', () => {
    expect([crossing.length, rest.length]).toEqual([12, 24]);
  });
});

// A cartridge that is still turning over when its card is given another side is put on that side at
// once: turned on from where it is, it could go nearly the whole way round, or change its faces at a
// time that is no longer when it passes the quarter.
describe('cardJumps', () => {
  const ALL: DeckPosition[] = ['0', '1', '-1', '2', '-2', 'out'];
  // Positions of one angle: a turn to one of these goes on to the same end as before.
  const ONE_ANGLE: DeckPosition[][] = [['0'], ['-1', '-2'], ['1', '2', 'out']];
  const pairs = ALL.flatMap((before) =>
    ALL.map((after): [DeckPosition, DeckPosition] => [before, after]),
  );
  const sameAngle = ([before, after]: [DeckPosition, DeckPosition]): boolean =>
    ONE_ANGLE.some((angle) => angle.includes(before) && angle.includes(after));
  const another = pairs.filter((pair) => !sameAngle(pair));
  const same = pairs.filter(sameAngle);

  it.each(another)('is true from %s to %s of a cartridge still turning', (before, after) => {
    expect(cardJumps(before, after, true)).toBe(true);
  });

  it.each(same)('is false from %s to %s, which leaves the turn to go on', (before, after) => {
    expect(cardJumps(before, after, true)).toBe(false);
  });

  it.each(pairs)(
    'says of a cartridge at rest what cardSpins says, from %s to %s',
    (before, after) => {
      expect(cardJumps(before, after, false)).toBe(cardSpins(before, after));
    },
  );

  it('covers every pair of positions', () => {
    expect([another.length, same.length]).toEqual([22, 14]);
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

describe('arrowTurn', () => {
  const press = (key: string, held: Record<string, boolean> = {}) =>
    arrowTurn({ key, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, ...held });

  it('goes on for the right arrow and back for the left', () => {
    expect([press('ArrowRight'), press('ArrowLeft')]).toEqual([1, -1]);
  });

  it.each(['ArrowUp', 'ArrowDown', 'Tab', 'Enter', 'a'])('leaves %s alone', (key) => {
    expect(press(key)).toBe(0);
  });

  it.each(['ctrlKey', 'altKey', 'metaKey', 'shiftKey'])(
    'leaves both arrows alone while %s is held',
    (modifier) => {
      const held = { [modifier]: true };
      expect([press('ArrowRight', held), press('ArrowLeft', held)]).toEqual([0, 0]);
    },
  );
});

describe('the one turn a deck makes by itself', () => {
  const HERE = { own: true, whole: true };
  const PART = { own: true, whole: false };
  const ELSEWHERE = { own: false, whole: true };

  it.each<[OneTurn, string, typeof HERE, OneTurn]>([
    ['ready', 'its shelf is the one and whole', HERE, 'waiting'],
    ['waiting', 'its shelf is still the one and whole', HERE, 'waiting'],
    ['ready', 'its shelf is the one but not whole', PART, 'ready'],
    ['waiting', 'its shelf is no longer whole', PART, 'ready'],
    ['waiting', 'the page is on another shelf', ELSEWHERE, 'ready'],
    ['spent', 'its shelf is the one and whole', HERE, 'spent'],
    ['spent', 'its shelf is the one but not whole', PART, 'spent'],
    ['spent', 'the page is on another shelf', ELSEWHERE, 'ready'],
  ])('from %s, when %s', (turn, _when, page, next) => {
    expect(oneTurnOnShelf(turn, page)).toBe(next);
  });

  const free = { hovered: false, holdsFocus: false, reducedMotion: false };

  it('makes it when nobody is at the deck and motion is welcome', () => {
    expect(makesItsTurn(free)).toBe(true);
  });

  it.each(['hovered', 'holdsFocus', 'reducedMotion'])('does not make it while %s', (state) => {
    expect(makesItsTurn({ ...free, [state]: true })).toBe(false);
  });
});

describe('the figures', () => {
  it('takes 40 pixels for a swipe', () => {
    expect(SWIPE_MIN_PX).toBe(40);
  });
});
