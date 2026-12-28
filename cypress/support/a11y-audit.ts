// What the accessibility gate makes of what axe found on a page (README, "The container"). No Cypress
// global here: a unit test and the gate's configuration import this file.

interface Node {
  /** The element itself, which axe gives when it is asked for element references. */
  readonly element?: Element | undefined;
}

interface Rule {
  readonly id: string;
  readonly nodes: Node[];
}

interface Found<R extends Rule> {
  readonly violations: readonly R[];
  readonly incomplete: readonly R[];
}

const onADecksCard = ({ element }: Node): boolean => !!element?.closest('[data-deck-card]');

// Both layouts' findings, with one entry for each rule and each element once, so that the numbers
// stay those of rules broken on a page, however many of its layouts show one.
function together<R extends Rule>(one: readonly R[], other: readonly R[]): R[] {
  const rules = new Map(one.map((rule) => [rule.id, rule]));
  for (const rule of other) {
    const held = rules.get(rule.id);
    if (held === undefined) {
      rules.set(rule.id, rule);
      continue;
    }
    const added = rule.nodes.filter(
      (node) => !held.nodes.some((known) => known.element === node.element),
    );
    rules.set(rule.id, { ...held, nodes: [...held.nodes, ...added] });
  }
  return [...rules.values()];
}

/**
 * What counts against a page. `screen` is the audit of the page as it loads, and `grid` the audit of
 * the same page told that it is printed, where each deck is the plain card grid with nothing over any
 * card. A card that is partly covered has text whose contrast axe cannot decide, so with a grid audit,
 * and only with one, those checks are set aside in the screen audit: the grid judges every card's
 * text. Nothing else is set aside, and nothing at all in the grid.
 */
export function judge<R extends Rule>(
  screen: Found<R>,
  grid?: Found<R>,
): { violations: R[]; undecided: R[]; setAside: number } {
  if (grid === undefined) {
    return { violations: [...screen.violations], undecided: [...screen.incomplete], setAside: 0 };
  }
  let setAside = 0;
  const left = screen.incomplete.flatMap((rule) => {
    if (rule.id !== 'color-contrast') return [rule];
    const kept = rule.nodes.filter((node) => !onADecksCard(node));
    setAside += rule.nodes.length - kept.length;
    return kept.length === 0 ? [] : [{ ...rule, nodes: kept }];
  });
  return {
    violations: together(screen.violations, grid.violations),
    undecided: together(left, grid.incomplete),
    setAside,
  };
}

/** What the gate says of a page whose decks it judged in both layouts, and nothing for any other. */
export function setAsideLine(entry: {
  route: string;
  scheme: string;
  state: string;
  grid: boolean;
  setAside: number;
}): string | undefined {
  const { route, scheme, state, grid, setAside } = entry;
  // A control audits a fault that it put into the page, which is not the site's.
  if (!grid || state === 'control') return undefined;
  return `a11y: SET ASIDE, not judged: ${setAside} checks of colour contrast on the cards of a deck, on ${route} (${scheme})`;
}
