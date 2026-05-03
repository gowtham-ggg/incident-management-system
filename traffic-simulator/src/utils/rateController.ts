export const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

interface RunPacedOptions {
  total: number;
  durationMs: number;
  maxInFlight: number;
  send: (index: number) => Promise<void>;
}

export const runPaced = async ({
  total,
  durationMs,
  maxInFlight,
  send
}: RunPacedOptions): Promise<void> => {
  const startedAt = Date.now();
  const intervalMs = total > 0 ? durationMs / total : 0;
  const inFlight = new Set<Promise<void>>();

  for (let index = 0; index < total; index += 1) {
    const targetTime = startedAt + index * intervalMs;
    const waitMs = targetTime - Date.now();
    if (waitMs > 0) {
      await sleep(waitMs);
    }

    while (inFlight.size >= maxInFlight) {
      await Promise.race(inFlight);
    }

    const task = send(index).finally(() => {
      inFlight.delete(task);
    });
    inFlight.add(task);
  }

  await Promise.allSettled(inFlight);
};
