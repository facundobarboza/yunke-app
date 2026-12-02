import { useQuery } from '@tanstack/react-query';
import { getBeneficioForm } from '../lib/queries/beneficios';

// gcTime 0: the form copies the record into local state once on mount, so it
// must never start from a cached (possibly stale) copy.
export function useBeneficioForm(id: string | undefined) {
  return useQuery({
    queryKey: ['beneficios', id, 'form'],
    queryFn: () => getBeneficioForm(id as string),
    enabled: !!id,
    gcTime: 0,
  });
}
