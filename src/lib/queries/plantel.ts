import { supabase } from '../../supabase';
import type { Categoria } from './categorias';

export type PlantelJugador = {
  id: string;
  nombre: string;
  apellido: string | null;
  is_capitan: boolean | null;
  posicion: string | null;
  foto_url: string | null;
  dorsal: number | null;
};

// Every category in display order (the roster lists all of them, active or not).
// Errors resolve to an empty list, matching the previous screen behavior.
export async function getPlantelCategorias(): Promise<Categoria[]> {
  const { data } = await supabase.from('categorias').select('id, nombre').order('orden', { ascending: true });
  return data ?? [];
}

// Active players of one category, by first name.
export async function getPlantel(categoriaId: number): Promise<PlantelJugador[]> {
  const { data } = await supabase
    .from('jugadores')
    .select('id, nombre, apellido, is_capitan, posicion, foto_url, dorsal')
    .eq('categoria_id', categoriaId)
    .eq('is_active', true)
    .order('nombre', { ascending: true });
  return data ?? [];
}
