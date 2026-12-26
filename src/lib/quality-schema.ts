/**
 * The shape of `/quality/summary.json` (§4.2), checked by hand: the page's script ships this to the
 * browser, so it imports nothing.
 */

export type GateStatus = 'passed' | 'failed' | 'missing';

export interface Figure {
  label: string;
  value: string;
}

export interface Gate {
  id: string;
  label: string;
  status: GateStatus;
  figures: Figure[];
  detail: Record<string, unknown>;
}

export interface QualitySummary {
  schemaVersion: 1;
  build: { number: string; commit: string; commitUrl: string; builtAt: string; ci: string };
  gates: Gate[];
  content: {
    products: number;
    caseStudies: number;
    sideProjects: number;
    albums: number;
    photos: number;
    photosWithAlt: number;
  };
}

/**
 * A date and a time with a zone, its fields captured. `Date.parse` alone takes forms in one browser
 * that another refuses, and reads a time with no zone as the visitor's own. The fields are checked
 * too, because one engine rolls 30 February over into March and another refuses it.
 */
const BUILT_AT =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(?:Z|[+-](\d{2}):(\d{2}))$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isText = (value: unknown): value is string => typeof value === 'string' && value !== '';

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

const isStatus = (value: unknown): value is GateStatus =>
  value === 'passed' || value === 'failed' || value === 'missing';

// Not `URL.canParse`, which browsers from before 2023 do not have.
function isWebAddress(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function lastDayOf(year: number, month: number): number {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** A date and a time that a calendar has, written so that every browser reads it. */
function isTime(value: string): boolean {
  const fields = BUILT_AT.exec(value);
  if (!fields) return false;
  // Seconds or an offset that are left out read as zero.
  const field = (group: number) => Number(fields[group] ?? 0);
  const month = field(2);
  const day = field(3);
  if (month < 1 || month > 12 || day < 1 || day > lastDayOf(field(1), month)) return false;
  const [hour, minute, second] = [field(4), field(5), field(6)];
  if (hour > 23 || minute > 59 || second > 59) return false;
  const [offsetHours, offsetMinutes] = [field(7), field(8)];
  if (offsetHours > 23 || offsetMinutes > 59) return false;
  return !Number.isNaN(Date.parse(value));
}

/** Every item parsed, or `undefined` if this is not a list or any item is refused. */
function parseList<T>(value: unknown, parse: (item: unknown) => T | undefined): T[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value.map(parse);
  return items.every((item) => item !== undefined) ? items : undefined;
}

function parseBuild(value: unknown): QualitySummary['build'] | undefined {
  if (!isRecord(value)) return undefined;
  const { number, commit, commitUrl, builtAt, ci } = value;
  if (!isText(number) || !isText(commit) || !isText(ci)) return undefined;
  if (!isText(commitUrl) || !isWebAddress(commitUrl)) return undefined;
  if (!isText(builtAt) || !isTime(builtAt)) return undefined;
  return { number, commit, commitUrl, builtAt, ci };
}

function parseFigure(value: unknown): Figure | undefined {
  if (!isRecord(value)) return undefined;
  const { label, value: figure } = value;
  return isText(label) && isText(figure) ? { label, value: figure } : undefined;
}

function parseGate(value: unknown): Gate | undefined {
  if (!isRecord(value)) return undefined;
  const { id, label, status, detail } = value;
  const figures = parseList(value['figures'], parseFigure);
  if (!isText(id) || !isText(label) || !isStatus(status)) return undefined;
  if (!figures || !isRecord(detail)) return undefined;
  return { id, label, status, figures, detail };
}

function parseContent(value: unknown): QualitySummary['content'] | undefined {
  if (!isRecord(value)) return undefined;
  const { products, caseStudies, sideProjects, albums, photos, photosWithAlt } = value;
  if (!isCount(products) || !isCount(caseStudies) || !isCount(sideProjects)) return undefined;
  if (!isCount(albums) || !isCount(photos) || !isCount(photosWithAlt)) return undefined;
  return { products, caseStudies, sideProjects, albums, photos, photosWithAlt };
}

/** The summary, rebuilt with only the keys above, or `undefined` for anything that is not one. */
export function parseQualitySummary(value: unknown): QualitySummary | undefined {
  if (!isRecord(value)) return undefined;
  const { schemaVersion } = value;
  const build = parseBuild(value['build']);
  const gates = parseList(value['gates'], parseGate);
  const content = parseContent(value['content']);
  if (schemaVersion !== 1 || !build || !gates || !content) return undefined;
  // A gate named twice would be drawn from one row while the other was never read.
  if (new Set(gates.map((gate) => gate.id)).size !== gates.length) return undefined;
  return { schemaVersion, build, gates, content };
}
