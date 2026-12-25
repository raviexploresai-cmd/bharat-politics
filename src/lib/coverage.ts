import income from '@/data/state-economy.json';
export const incomeUnits = new Set(Object.keys((income as unknown as { units: Record<string, unknown> }).units));
