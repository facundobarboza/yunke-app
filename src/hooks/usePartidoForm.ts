import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getPartidoForm, getRivales, savePartido } from '../lib/queries/partidos';

export function usePartidoForm(id: string | undefined) {
  return useQuery({
    queryKey: ['partidos', id],
    queryFn: () => getPartidoForm(id as string),
    enabled: !!id,
  });
}

export function useRivales() {
  return useQuery({
    queryKey: ['rivales'],
    queryFn: getRivales,
  });
}

export function useSavePartido() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: savePartido,
    onSuccess: ({ rivalCreated }) => {
      queryClient.invalidateQueries({ queryKey: ['partidos'] });
      if (rivalCreated) queryClient.invalidateQueries({ queryKey: ['rivales'] });
    },
  });
}
