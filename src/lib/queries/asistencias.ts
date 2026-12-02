import { supabase } from '../../supabase';

export type CategoriaAsistencia = {
  id: number;
  nombre: string;
};

export type JugadorAsistencia = {
  id: string;
  nombre: string;
  apellido: string | null;
  posicion: string | null;
  foto_url: string | null;
};

/** jugador_id → true = presente, false = ausente, null = sin marcar */
export type AttendanceState = Record<string, boolean | null>;

export type AsistenciaRecord = {
  jugador_id: string;
  categoria_id: number;
  fecha: string;
  presente: boolean;
  created_by: string;
};

// All categories (active or not) in display order. Errors resolve to an empty
// list, matching the previous screen behavior.
export async function getCategoriasAsistencia(): Promise<CategoriaAsistencia[]> {
  const { data } = await supabase
    .from('categorias')
    .select('*')
    .order('orden', { ascending: true });

  return (data as CategoriaAsistencia[] | null) ?? [];
}

// Active players of a category. Errors resolve to an empty list.
export async function getJugadoresActivosByCategoria(categoriaId: number): Promise<JugadorAsistencia[]> {
  const { data } = await supabase
    .from('jugadores')
    .select('*')
    .eq('categoria_id', categoriaId)
    .eq('is_active', true)
    .order('nombre', { ascending: true });

  return (data as JugadorAsistencia[] | null) ?? [];
}

// Attendance map for the given players on a date. Errors resolve to an empty map.
export async function getAsistencias(jugadorIds: string[], fecha: string): Promise<AttendanceState> {
  const { data } = await supabase
    .from('asistencias')
    .select('jugador_id, presente')
    .in('jugador_id', jugadorIds)
    .eq('fecha', fecha);

  const state: AttendanceState = {};
  if (data) {
    for (const a of data) {
      state[a.jugador_id] = a.presente;
    }
  }
  return state;
}

// Throws the Supabase error so the screen can show it in its error Alert.
export async function saveAsistencias(records: AsistenciaRecord[]): Promise<void> {
  const { error } = await supabase
    .from('asistencias')
    .upsert(records, {
      onConflict: 'jugador_id,fecha',
      ignoreDuplicates: false,
    });

  if (error) throw error;
}
