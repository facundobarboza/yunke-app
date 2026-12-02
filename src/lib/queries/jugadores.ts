import { supabase } from '../../supabase';

export type JugadorDetalle = {
  id: string;
  nombre: string;
  apellido: string | null;
  dorsal: number | null;
  dni: string | null;
  is_capitan: boolean | null;
  posicion: string | null;
  foto_url: string | null;
  fecha_nacimiento: string | null;
  nacionalidad: string | null;
  instagram: string | null;
  descripcion: string | null;
  categoria: { nombre: string } | null;
};

export type JugadorFoto = {
  id: string;
  url: string;
};

// Errors (including "no rows" from .single()) resolve to null so the screen
// shows its not-found state immediately.
export async function getJugador(id: string): Promise<JugadorDetalle | null> {
  const { data } = await supabase
    .from('jugadores')
    .select('*, categorias(nombre)')
    .eq('id', id)
    .single();

  return (data as JugadorDetalle | null) ?? null;
}

// Errors resolve to an empty gallery, matching the previous screen behavior.
export async function getJugadorFotos(id: string): Promise<JugadorFoto[]> {
  const { data } = await supabase
    .from('jugador_fotos')
    .select('id, url')
    .eq('jugador_id', id)
    .order('created_at', { ascending: false });

  return data ?? [];
}
