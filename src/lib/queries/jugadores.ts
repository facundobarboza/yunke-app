import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';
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
  categoria_id: number | null;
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
    // Alias the relation so it matches JugadorDetalle.categoria
    .select('*, categoria:categorias(nombre)')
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

// Raw row used to prefill the admin create/edit form.
export type JugadorForm = {
  id: string;
  nombre: string;
  apellido: string | null;
  posicion: string | null;
  dorsal: number | null;
  dni: string | null;
  nacionalidad: string | null;
  fecha_nacimiento: string | null;
  instagram: string | null;
  descripcion: string | null;
  is_capitan: boolean | null;
  categoria_id: number | null;
  foto_url: string | null;
};

// Errors resolve to null so the form opens empty, matching the previous screen.
export async function getJugadorForm(id: string): Promise<JugadorForm | null> {
  const { data } = await supabase.from('jugadores').select('*').eq('id', id).single();
  return (data as JugadorForm | null) ?? null;
}

export type JugadorFormValues = {
  id?: string;
  nombre: string;
  apellido: string;
  posicion: string;
  dorsal: string;
  dni: string;
  nacionalidad: string;
  fechaNacimiento: string;
  instagram: string;
  descripcion: string;
  isCapitan: boolean;
  categoriaId: number;
  imageUri: string | null;
};

// Uploads the photo when it is a local file, keeps a single captain per
// category, then updates (id present) or inserts the player.
export async function saveJugador(values: JugadorFormValues): Promise<void> {
  const { id, imageUri, isCapitan, categoriaId } = values;
  let fotoUrl = null;

  if (imageUri && !imageUri.startsWith('http')) {
    const fileName = `${Date.now()}.jpg`;
    const base64 = await FileSystem.readAsStringAsync(imageUri, { encoding: FileSystem.EncodingType.Base64 });
    const arrayBuffer = decode(base64);
    const { error: uploadError } = await supabase.storage.from('jugadores').upload(fileName, arrayBuffer, { contentType: 'image/jpeg' });
    if (uploadError) throw uploadError;
    const { data: publicUrlData } = supabase.storage.from('jugadores').getPublicUrl(fileName);
    fotoUrl = publicUrlData.publicUrl;
  } else if (imageUri) {
    fotoUrl = imageUri;
  }

  // Lógica de capitán: solo uno por categoría
  if (isCapitan) {
    // Buscar el capitán actual de esta categoría
    const { data: capitanActual } = await supabase
      .from('jugadores')
      .select('id')
      .eq('categoria_id', categoriaId)
      .eq('is_capitan', true)
      .eq('is_active', true)
      .maybeSingle();

    // Si hay un capitán distinto al jugador actual, quitarle la capitanía
    if (capitanActual && capitanActual.id !== id) {
      await supabase.from('jugadores').update({ is_capitan: false }).eq('id', capitanActual.id);
    }
  }

  const payload = {
    nombre: values.nombre,
    apellido: values.apellido || null,
    posicion: values.posicion || null,
    dorsal: values.dorsal ? parseInt(values.dorsal, 10) : null,
    dni: values.dni || null,
    nacionalidad: values.nacionalidad || null,
    fecha_nacimiento: values.fechaNacimiento || null,
    instagram: values.instagram || null,
    descripcion: values.descripcion || null,
    is_capitan: isCapitan,
    categoria_id: categoriaId,
    foto_url: fotoUrl,
  };

  if (id) {
    const { error } = await supabase.from('jugadores').update(payload).eq('id', id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('jugadores').insert({ ...payload, is_active: true });
    if (error) throw error;
  }
}
