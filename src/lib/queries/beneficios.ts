import { supabase } from '../../supabase';

export type Beneficio = {
  id: string;
  tienda: string;
  descuento: string;
  detalle: string;
  icono: string;
  terminos: string | null;
};

export type BeneficioDetalle = Beneficio & {
  portada: string | null;
};

// Errors resolve to an empty list (no throw) so the screen shows its empty
// state immediately instead of waiting for React Query retries.
export async function getBeneficiosActivos(): Promise<Beneficio[]> {
  const { data, error } = await supabase
    .from('beneficios')
    .select('id, tienda, descuento, detalle, icono, terminos')
    .eq('is_active', true)
    .order('orden', { ascending: true });

  if (error || !data) return [];
  return data;
}

// Errors (including "no rows" from .single()) resolve to null so the screen
// shows its not-found state immediately.
export async function getBeneficio(id: string): Promise<BeneficioDetalle | null> {
  const { data } = await supabase
    .from('beneficios')
    .select('id, tienda, descuento, detalle, icono, terminos, portada')
    .eq('id', id)
    .single();

  return data ?? null;
}

// Same select the admin form used before the migration. Errors resolve to
// null so the form opens with empty fields, as it did before.
export async function getBeneficioForm(id: string): Promise<BeneficioDetalle | null> {
  const { data } = await supabase.from('beneficios').select('*').eq('id', id).single();
  return data ?? null;
}
