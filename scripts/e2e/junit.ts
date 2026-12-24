// Cypress's JUnit reporter does not say which pass a test ran in. These add it.

export function reportBelongsTo(fileName: string, pass: string): boolean {
  // The dot ends the pass name, so `chrome` does not claim the reports of `chrome-phone`.
  return fileName.startsWith(`e2e-${pass}.`) && fileName.endsWith('.xml');
}

export function withPassInClassNames(xml: string, pass: string): string {
  // The reporter escapes `>` inside attribute values, so the match cannot leave the opening tag.
  return xml.replace(/(<testcase\b[^>]*?\sclassname=")/g, `$1${pass}.`);
}
