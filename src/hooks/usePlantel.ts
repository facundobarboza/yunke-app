import { useQuery } from '@tanstack/react-query';
import { getPlantel, getPlantelCategorias } from '../lib/queries/plantel';

export function usePlantelCategorias() {
  return useQuery({
    queryKey: ['plantel', 'categorias'],
    queryFn: getPlantelCategorias,
  });
}

export function usePlantel(categoriaId: number | null) {
  return useQuery({
    queryKey: ['plantel', categoriaId],
    queryFn: () => getPlantel(categoriaId as number),
    enabled: categoriaId != null,
  });
}

// The category to show: the one in the URL when it exists, else the first one.
export function resolvePlantelCategoria(categorias: { id: number }[], requested: string | undefined) {
  if (categorias.length === 0) return null;
  const id = requested ? Number(requested) : NaN;
  return categorias.some((c) => c.id === id) ? id : categorias[0].id;
}
