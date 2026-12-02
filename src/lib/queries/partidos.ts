import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';
import { supabase } from '../../supabase';

export type Rival = {
  id: string;
  nombre: string;
  escudo_url: string | null;
};

export type PartidoForm = {
  id: string;
  rival: string;
  competicion: string | null;
  ubicacion: string | null;
  es_local: boolean;
  fecha: string;
  categoria_id: number | null;
  escudo_url: string | null;
};

// Errors resolve to an empty list, matching the previous screen behavior.
export async function getRivales(): Promise<Rival[]> {
  const { data } = await supabase.from('rivales').select('id, nombre, escudo_url').order('nombre');
  return (data as Rival[] | null) ?? [];
}

// Errors resolve to null so the form opens empty, matching the previous screen.
export async function getPartidoForm(id: string): Promise<PartidoForm | null> {
  const { data } = await supabase.from('partidos').select('*').eq('id', id).single();
  return (data as PartidoForm | null) ?? null;
}

// Thrown when the escudo upload step fails, so the screen can keep its
// dedicated "Error al subir escudo" alert.
export class EscudoUploadError extends Error {}

export type PartidoFormValues = {
  id?: string;
  categoriaId: number;
  rival: string;
  competicion: string;
  ubicacion: string;
  esLocal: boolean;
  fecha: Date;
  escudoUri: string | null;
  rivales: Rival[];
};

// Uploads a local escudo (registering a new rival when the name is unknown),
// then updates (id present) or inserts the match. Resolves whether a rival
// was inserted.
export async function savePartido(values: PartidoFormValues): Promise<{ rivalCreated: boolean }> {
  const { id, escudoUri, rival, rivales } = values;
  let rivalCreated = false;

  let finalEscudoUrl = escudoUri;
  if (escudoUri && !escudoUri.startsWith('http')) {
    try {
      const fileName = `${Date.now()}.jpg`;
      const base64 = await FileSystem.readAsStringAsync(escudoUri, { encoding: FileSystem.EncodingType.Base64 });
      const arrayBuffer = decode(base64);
      const { error: uploadError } = await supabase.storage.from('escudos').upload(fileName, arrayBuffer, { contentType: 'image/jpeg' });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('escudos').getPublicUrl(fileName);
      finalEscudoUrl = data.publicUrl;
      const rivalExistente = rivales.find(r => r.nombre.toLowerCase() === rival.toLowerCase());
      if (!rivalExistente) {
        await supabase.from('rivales').insert({ nombre: rival, escudo_url: finalEscudoUrl });
        rivalCreated = true;
      }
    } catch (uploadError: any) {
      throw new EscudoUploadError(uploadError.message);
    }
  }

  const fields = {
    categoria_id: values.categoriaId,
    rival,
    competicion: values.competicion || null,
    ubicacion: values.ubicacion || null,
    es_local: values.esLocal,
    fecha: values.fecha.toISOString(),
  };

  if (id) {
    const { error } = await supabase.from('partidos').update({ ...fields, escudo_url: finalEscudoUrl }).eq('id', id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('partidos').insert({ ...fields, jugado: false, is_active: true, escudo_url: finalEscudoUrl });
    if (error) throw error;
  }

  return { rivalCreated };
}
