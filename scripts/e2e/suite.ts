// The order of a run: one server, then the passes one after another.
import { toOutcome, type PassOutcome } from './outcome';
import type { Pass } from './passes';

export interface SuiteDeps {
  startServer(): Promise<{ stop(): Promise<void> }>;
  runPass(pass: Pass): Promise<PassOutcome>;
}

export async function runSuite(passes: readonly Pass[], deps: SuiteDeps): Promise<PassOutcome[]> {
  const server = await deps.startServer();
  try {
    const outcomes: PassOutcome[] = [];
    for (const pass of passes) {
      try {
        outcomes.push(await deps.runPass(pass));
      } catch (error) {
        // A browser that would not start must not cost the other passes their results.
        const message = error instanceof Error ? error.message : String(error);
        outcomes.push(toOutcome(pass, { status: 'failed', message }));
      }
    }
    return outcomes;
  } finally {
    await server.stop();
  }
}
