// The environment Lighthouse CI is started with. It reads an option from every variable whose name
// begins LHCI, with or without an underscore after it, and that wins over its configuration file: it
// can move the reports, send them away or change what a page is held to. Its testing hooks begin
// LHCITEST, and one of them puts a given result in the place of a run. So the gate hands none on.

const isSetting = (name: string): boolean => name.toUpperCase().startsWith('LHCI');

export function lighthouseEnv(inherited: NodeJS.ProcessEnv): {
  env: NodeJS.ProcessEnv;
  leftOut: string[]; // the names alone: a value may be a token
} {
  const kept = Object.entries(inherited).filter(([name]) => !isSetting(name));
  return {
    env: Object.fromEntries(kept),
    leftOut: Object.keys(inherited).filter(isSetting).sort(),
  };
}
