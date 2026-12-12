export const toDateOnly = (v?: string | null): Date | null => (v ? new Date(`${v}T00:00:00.000Z`) : null);
export const fromDate = (d?: Date | null): string | undefined => (d ? d.toISOString().slice(0, 10) : undefined);
