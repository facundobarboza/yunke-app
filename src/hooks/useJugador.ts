import { useQuery } from '@tanstack/react-query';
import { getJugador, getJugadorFotos } from '../lib/queries/jugadores';

export function useJugador(id: string | undefined) {
  return useQuery({
    queryKey: ['jugadores', id],
    queryFn: () => getJugador(id as string),
    enabled: !!id,
  });
}

export function useJugadorFotos(id: string | undefined) {
  return useQuery({
    queryKey: ['jugadores', id, 'fotos'],
    queryFn: () => getJugadorFotos(id as string),
    enabled: !!id,
  });
}
