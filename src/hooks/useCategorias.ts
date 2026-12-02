import { useQuery } from '@tanstack/react-query';
import { getCategoriasActivas } from '../lib/queries/categorias';

export function useCategoriasActivas() {
  return useQuery({
    queryKey: ['categorias', 'activas'],
    queryFn: getCategoriasActivas,
  });
}
