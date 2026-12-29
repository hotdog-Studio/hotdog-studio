/** Whether a period such as "January 2025 to now" is still running: it ends in the word "now". */
export function isPresent(period: string): boolean {
  return /\bnow$/.test(period);
}
