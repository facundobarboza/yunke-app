import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getAsistencias,
  getCategoriasAsistencia,
  getJugadoresActivosByCategoria,
  saveAsistencias,
  type AsistenciaRecord,
  type JugadorAsistencia,
} from '../lib/queries/asistencias';

export function useCategoriasAsistencia() {
  return useQuery({
    queryKey: ['asistencia', 'categorias'],
    queryFn: getCategoriasAsistencia,
  });
}

export function useJugadoresCategoria(categoriaId: number | null) {
  return useQuery({
    queryKey: ['jugadores', 'categoria', categoriaId],
    queryFn: () => getJugadoresActivosByCategoria(categoriaId as number),
    enabled: categoriaId !== null,
  });
}

// gcTime 0: the screen copies the map into editable local state when it
// mounts, so it must never start from a cached (possibly stale) copy.
export function useAsistencias(
  categoriaId: number | null,
  fechaISO: string,
  jugadores: JugadorAsistencia[] | undefined,
) {
  return useQuery({
    queryKey: ['asistencias', categoriaId, fechaISO],
    queryFn: () => getAsistencias((jugadores ?? []).map((j) => j.id), fechaISO),
    enabled: categoriaId !== null && !!jugadores && jugadores.length > 0,
    gcTime: 0,
  });
}

type SaveAsistenciasInput = {
  categoriaId: number;
  fechaISO: string;
  records: AsistenciaRecord[];
};

export function useGuardarAsistencia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ records }: SaveAsistenciasInput) => saveAsistencias(records),
    onSuccess: (_data, { categoriaId, fechaISO }) => {
      queryClient.invalidateQueries({ queryKey: ['asistencias', categoriaId, fechaISO] });
    },
  });
}
