import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getJugadorForm, saveJugador } from '../lib/queries/jugadores';

export function useJugadorForm(id: string | undefined) {
  return useQuery({
    queryKey: ['jugadores', id, 'form'],
    queryFn: () => getJugadorForm(id as string),
    enabled: !!id,
  });
}

export function useSaveJugador() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveJugador,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jugadores'] });
    },
  });
}
