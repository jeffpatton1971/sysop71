export interface RunState { status: string; conclusion: string | null }

export async function waitForCollection(
  readState: () => Promise<RunState>,
  pause: () => Promise<void> = () => new Promise(resolve => setTimeout(resolve, 10_000)),
  now: () => number = Date.now,
  timeoutMs = 25 * 60_000,
): Promise<void> {
  const deadline = now() + timeoutMs;
  let failures = 0;
  while (now() < deadline) {
    let state: RunState;
    try { state = await readState(); failures = 0; }
    catch {
      if (++failures >= 5) throw new Error('Could not read the collection status after five attempts. Check GitHub access and rerun collection.');
      await pause(); continue;
    }
    if (state.status === 'completed') {
      if (state.conclusion !== 'success') throw new Error(`Collection workflow ended with ${state.conclusion || 'unknown result'}. Check the run and rerun collection.`);
      return;
    }
    await pause();
  }
  throw new Error('Collection workflow timed out. Check the run and rerun collection.');
}
