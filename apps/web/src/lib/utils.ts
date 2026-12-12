export const cn = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');
export const formatBytes = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const formatDate = (d: string | Date) => new Date(d).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' });
export const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 12) : Math.random().toString(36).slice(2, 14));
export const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Ocorreu um erro. Tente novamente.');
