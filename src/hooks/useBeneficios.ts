import { useQuery } from '@tanstack/react-query';
import { getBeneficiosActivos } from '../lib/queries/beneficios';

export function useBeneficios() {
  return useQuery({
    queryKey: ['beneficios'],
    queryFn: getBeneficiosActivos,
  });
}
