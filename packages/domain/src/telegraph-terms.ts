export const TELEGRAPH_TERMS = Object.freeze({
  semaphore: 'semaphore',
  regulator: 'regulator',
  indicator: 'indicator',
  stationnaire: 'stationnaire',
  line: 'Chappe line',
});

export function semaphoreSummary(code: string): string {
  return `${TELEGRAPH_TERMS.semaphore} at ${code}`;
}
