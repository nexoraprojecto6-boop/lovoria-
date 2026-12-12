'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { errMsg } from '@/lib/utils';

export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null); const [error, setError] = useState('');
  const load = useCallback(() => { setError(''); return api<T>(path).then(setData).catch((e) => setError(errMsg(e))); }, [path]);
  useEffect(() => { void load(); }, [load]);
  return { data, error, reload: load };
}
