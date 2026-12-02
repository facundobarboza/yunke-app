import { supabase } from '../../supabase';

export type Categoria = {
  id: number;
  nombre: string;
};

// Active categories in display order. Errors resolve to an empty list,
// matching the previous admin form behavior.
export async function getCategoriasActivas(): Promise<Categoria[]> {
  const { data } = await supabase.from('categorias').select('*').eq('is_active', true).order('orden');
  return (data as Categoria[] | null) ?? [];
}
