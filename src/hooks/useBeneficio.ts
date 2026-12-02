import { useQuery } from '@tanstack/react-query';
import { getBeneficio } from '../lib/queries/beneficios';

export function useBeneficio(id: string | undefined) {
  return useQuery({
    queryKey: ['beneficios', id],
    queryFn: () => getBeneficio(id as string),
    enabled: !!id,
  });
}
