import { useQuery } from '@tanstack/react-query';
import { getCalendario } from '../lib/queries/calendario';

export function useCalendario() {
  return useQuery({
    queryKey: ['calendario'],
    queryFn: getCalendario,
  });
}
