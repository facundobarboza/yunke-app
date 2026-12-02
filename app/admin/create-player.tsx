import { yunke } from '@/constants/Colors';
import { useTheme } from '@/src/hooks/useTheme';
import type { ThemePalette } from '@/constants/Colors';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AdminGuard } from '../../src/components/AdminGuard';
import { useCategoriasActivas } from '../../src/hooks/useCategorias';
import { useJugadorForm, useSaveJugador } from '../../src/hooks/useJugadorForm';
import type { Categoria } from '../../src/lib/queries/categorias';
import type { JugadorForm } from '../../src/lib/queries/jugadores';

export default function CreatePlayerScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { id } = useLocalSearchParams();
  const jugadorId = id ? (id as string) : undefined;
  const { data: jugador, isLoading: jugadorLoading } = useJugadorForm(jugadorId);
  const { data: categorias, isPending: categoriasPending } = useCategoriasActivas();

  return (
    <AdminGuard permission="gestionar_jugadores">
      <Stack.Screen options={{ headerShown: false }} />
      {jugadorLoading || categoriasPending ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.primaryLight} /></View>
      ) : (
        <CreatePlayerForm jugadorId={jugadorId} initial={jugador ?? null} categorias={categorias ?? []} />
      )}
    </AdminGuard>
  );
}

type CreatePlayerFormProps = {
  jugadorId: string | undefined;
  initial: JugadorForm | null;
  categorias: Categoria[];
};

function CreatePlayerForm({ jugadorId, initial, categorias }: CreatePlayerFormProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const isEditing = !!jugadorId;

  const [nombre, setNombre] = useState(initial?.nombre ?? '');
  const [apellido, setApellido] = useState(initial?.apellido || '');
  const [posicion, setPosicion] = useState(initial?.posicion || '');
  const [dorsal, setDorsal] = useState(initial?.dorsal?.toString() || '');
  const [dni, setDni] = useState(initial?.dni || '');
  const [nacionalidad, setNacionalidad] = useState(initial?.nacionalidad || '');
  const [fechaNacimiento, setFechaNacimiento] = useState(initial?.fecha_nacimiento || '');
  const [instagram, setInstagram] = useState(initial?.instagram || '');
  const [descripcion, setDescripcion] = useState(initial?.descripcion || '');
  const [isCapitan, setIsCapitan] = useState(initial?.is_capitan || false);
  const [selectedCategoria, setSelectedCategoria] = useState<number | null>(
    initial ? initial.categoria_id : (categorias[0]?.id ?? null),
  );
  const [showCategoriaModal, setShowCategoriaModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(initial?.foto_url ?? null);
  const { mutate: guardarJugador, isPending: saving } = useSaveJugador();

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permiso denegado'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const handleGuardar = () => {
    if (!nombre || !selectedCategoria) { Alert.alert('Error', 'El nombre y la categoría son obligatorios.'); return; }
    guardarJugador(
      { id: jugadorId, nombre, apellido, posicion, dorsal, dni, nacionalidad, fechaNacimiento, instagram, descripcion, isCapitan, categoriaId: selectedCategoria, imageUri },
      {
        onSuccess: () => {
          Alert.alert('Éxito', isEditing ? 'Jugador actualizado.' : 'Jugador creado.');
          router.back();
        },
        onError: (error) => { Alert.alert('Error', error.message); },
      },
    );
  };

  const getCategoriaNombre = () => {
    const cat = categorias.find(c => c.id === selectedCategoria);
    return cat ? cat.nombre : 'Seleccionar categoría';
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
        <LinearGradient colors={yunke.gradientHeader} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color={yunke.white} />
            <Text style={styles.backText}>Volver</Text>
          </Pressable>
          <Text style={styles.headerTitle}>{isEditing ? 'Editar Jugador' : 'Nuevo Jugador'}</Text>
        </LinearGradient>

        <Pressable style={styles.photoContainer} onPress={pickImage}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.profilePhoto} />
          ) : (
            <View style={[styles.profilePhoto, styles.placeholderPhoto]}>
              <Ionicons name="camera-outline" size={36} color={colors.textSecondary} />
              <Text style={styles.photoText}>Agregar Foto</Text>
            </View>
          )}
        </Pressable>

        {/* Campos de texto */}
        <Text style={styles.sectionTitle}>DATOS PERSONALES</Text>
        <View style={styles.inputGroup}>
          <View style={styles.inputRow}>
            <Ionicons name="person-outline" size={18} color={colors.textSecondary} />
            <TextInput style={styles.input} placeholder="Nombre" placeholderTextColor={colors.textSecondary} value={nombre} onChangeText={setNombre} />
          </View>
          <View style={styles.inputDivider} />
          <View style={styles.inputRow}>
            <Ionicons name="person-outline" size={18} color={colors.textSecondary} />
            <TextInput style={styles.input} placeholder="Apellido" placeholderTextColor={colors.textSecondary} value={apellido} onChangeText={setApellido} />
          </View>
          <View style={styles.inputDivider} />
          <View style={styles.inputRow}>
            <Ionicons name="card-outline" size={18} color={colors.textSecondary} />
            <TextInput style={styles.input} placeholder="DNI" placeholderTextColor={colors.textSecondary} value={dni} onChangeText={setDni} keyboardType="numeric" />
          </View>
          <View style={styles.inputDivider} />
          <View style={styles.inputRow}>
            <Ionicons name="globe-outline" size={18} color={colors.textSecondary} />
            <TextInput style={styles.input} placeholder="Nacionalidad" placeholderTextColor={colors.textSecondary} value={nacionalidad} onChangeText={setNacionalidad} />
          </View>
          <View style={styles.inputDivider} />
          <Pressable style={styles.inputRow} onPress={() => setShowDatePicker(true)}>
            <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
            <Text style={[styles.input, !fechaNacimiento && { color: colors.textSecondary }]}>
              {fechaNacimiento ? fechaNacimiento.split('-').reverse().join('-') : 'Fecha de nacimiento'}
            </Text>
            <Ionicons name="chevron-down" size={16} color={colors.textSecondary} />
          </Pressable>
        </View>

        {showDatePicker && Platform.OS === 'ios' && (
          <Modal visible={showDatePicker} transparent animationType="slide">
            <Pressable style={styles.dateModalOverlay} onPress={() => setShowDatePicker(false)}>
              <View style={styles.dateModalContent}>
                <View style={styles.dateModalHeader}>
                  <Pressable onPress={() => setShowDatePicker(false)}>
                    <Text style={styles.dateModalCancel}>Cancelar</Text>
                  </Pressable>
                  <Text style={styles.dateModalTitle}>Fecha de nacimiento</Text>
                  <Pressable onPress={() => setShowDatePicker(false)}>
                    <Text style={styles.dateModalDone}>Listo</Text>
                  </Pressable>
                </View>
                <DateTimePicker
                  value={fechaNacimiento ? new Date(fechaNacimiento + 'T00:00:00') : new Date(2000, 0, 1)}
                  mode="date"
                  display="spinner"
                  maximumDate={new Date()}
                  minimumDate={new Date(1950, 0, 1)}
                  onValueChange={(_, date) => {
                    const iso = date.toISOString().split('T')[0];
                    setFechaNacimiento(iso);
                  }}
                />
              </View>
            </Pressable>
          </Modal>
        )}

        {showDatePicker && Platform.OS === 'android' && (
          <DateTimePicker
            value={fechaNacimiento ? new Date(fechaNacimiento + 'T00:00:00') : new Date(2000, 0, 1)}
            mode="date"
            display="default"
            maximumDate={new Date()}
            minimumDate={new Date(1950, 0, 1)}
            onValueChange={(_, date) => {
              setShowDatePicker(false);
              const iso = date.toISOString().split('T')[0];
              setFechaNacimiento(iso);
            }}
            onDismiss={() => setShowDatePicker(false)}
          />
        )}

        {/* Datos deportivos */}
        <Text style={styles.sectionTitle}>DATOS DEPORTIVOS</Text>
        <View style={styles.inputGroup}>
          <View style={styles.inputRow}>
            <Ionicons name="football-outline" size={18} color={colors.textSecondary} />
            <TextInput style={styles.input} placeholder="Posición" placeholderTextColor={colors.textSecondary} value={posicion} onChangeText={setPosicion} />
          </View>
          <View style={styles.inputDivider} />
          <View style={styles.inputRow}>
            <Ionicons name="keypad-outline" size={18} color={colors.textSecondary} />
            <TextInput style={styles.input} placeholder="Dorsal" placeholderTextColor={colors.textSecondary} value={dorsal} onChangeText={setDorsal} keyboardType="numeric" />
          </View>
        </View>

        {/* Instagram */}
        <Text style={styles.sectionTitle}>REDES SOCIALES</Text>
        <View style={styles.inputGroup}>
          <View style={styles.inputRow}>
            <Ionicons name="logo-instagram" size={18} color={colors.textSecondary} />
            <TextInput style={styles.input} placeholder="Instagram (usuario)" placeholderTextColor={colors.textSecondary} value={instagram} onChangeText={setInstagram} autoCapitalize="none" />
          </View>
        </View>

        {/* Descripción */}
        <Text style={styles.sectionTitle}>DESCRIPCIÓN</Text>
        <View style={styles.inputGroup}>
          <View style={[styles.inputRow, { alignItems: 'flex-start', minHeight: 80, paddingTop: 12 }]}>
            <Ionicons name="document-text-outline" size={18} color={colors.textSecondary} style={{ marginTop: 12 }} />
            <TextInput
              style={[styles.input, { minHeight: 60, textAlignVertical: 'top' }]}
              placeholder="Breve descripción del jugador..."
              placeholderTextColor={colors.textSecondary}
              value={descripcion}
              onChangeText={setDescripcion}
              multiline
              numberOfLines={3}
            />
          </View>
        </View>

        {/* Categoría - desplegable */}
        <Text style={styles.sectionTitle}>CATEGORÍA</Text>
        <Pressable style={styles.dropdown} onPress={() => setShowCategoriaModal(true)}>
          <Ionicons name="grid-outline" size={18} color={colors.textSecondary} />
          <Text style={[styles.dropdownText, !selectedCategoria && styles.dropdownPlaceholder]}>
            {getCategoriaNombre()}
          </Text>
          <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
        </Pressable>

        {/* Capitán - toggle */}
        <Text style={styles.sectionTitle}>CAPITÁN</Text>
        <Pressable style={styles.toggleRow} onPress={() => setIsCapitan(!isCapitan)}>
          <View style={styles.toggleLeft}>
            <Ionicons name="ribbon-outline" size={20} color={isCapitan ? yunke.gold : colors.textSecondary} />
            <Text style={styles.toggleLabel}>Es capitán del equipo</Text>
          </View>
          <View style={[styles.toggleSwitch, isCapitan && styles.toggleSwitchActive]}>
            <View style={[styles.toggleKnob, isCapitan && styles.toggleKnobActive]} />
          </View>
        </Pressable>

        {/* Modal de categorías */}
        <Modal visible={showCategoriaModal} transparent animationType="slide">
          <Pressable style={styles.modalOverlay} onPress={() => setShowCategoriaModal(false)}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Seleccionar Categoría</Text>
              <FlatList
                data={categorias}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                  <Pressable
                    style={[styles.modalItem, selectedCategoria === item.id && styles.modalItemActive]}
                    onPress={() => { setSelectedCategoria(item.id); setShowCategoriaModal(false); }}
                  >
                    <Text style={[styles.modalItemText, selectedCategoria === item.id && styles.modalItemTextActive]}>
                      {item.nombre}
                    </Text>
                    {selectedCategoria === item.id && <Ionicons name="checkmark" size={20} color={colors.primaryLight} />}
                  </Pressable>
                )}
              />
            </View>
          </Pressable>
        </Modal>

        <Pressable style={styles.saveButton} onPress={handleGuardar} disabled={saving}>
          {saving ? <ActivityIndicator color={yunke.white} /> : (
            <><Ionicons name="checkmark-circle-outline" size={18} color={yunke.white} /><Text style={styles.saveButtonText}>{isEditing ? 'Guardar Cambios' : 'Crear Jugador'}</Text></>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.surface },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.surface },
  header: { paddingTop: 60, paddingBottom: 24, paddingHorizontal: 24, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  backButton: { flexDirection: 'row', alignItems: 'center', paddingBottom: 16, gap: 4 },
  backText: { fontSize: 16, fontFamily: 'Montserrat_500Medium', color: yunke.white },
  headerTitle: { fontSize: 26, fontFamily: 'Montserrat_900Black', color: yunke.white, letterSpacing: -0.5 },
  photoContainer: { alignItems: 'center', marginTop: 24, marginBottom: 24 },
  profilePhoto: { width: 120, height: 120, borderRadius: 60, backgroundColor: theme.card, justifyContent: 'center', alignItems: 'center' },
  placeholderPhoto: { borderWidth: 2, borderColor: theme.border, borderStyle: 'dashed' },
  photoText: { fontSize: 13, fontFamily: 'Montserrat_500Medium', color: theme.textSecondary, marginTop: 6 },
  inputGroup: { backgroundColor: theme.card, borderRadius: 16, paddingHorizontal: 16, marginHorizontal: 24, shadowColor: theme.dark, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50 },
  input: { flex: 1, fontSize: 16, fontFamily: 'Montserrat_400Regular', color: theme.text, paddingVertical: 12 },
  inputDivider: { height: 1, backgroundColor: theme.border },
  sectionTitle: { fontSize: 12, fontFamily: 'Montserrat_600SemiBold', color: theme.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12, marginLeft: 28, marginTop: 24 },

  // Dropdown
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.card,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginHorizontal: 24,
    gap: 10,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  dropdownText: { flex: 1, fontSize: 16, fontFamily: 'Montserrat_500Medium', color: theme.text },
  dropdownPlaceholder: { color: theme.textTertiary },

  // Toggle
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.card,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginHorizontal: 24,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  toggleLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleLabel: { fontSize: 16, fontFamily: 'Montserrat_500Medium', color: theme.text },
  toggleSwitch: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.border,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  toggleSwitchActive: { backgroundColor: yunke.primary },
  toggleKnob: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: yunke.white,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleKnobActive: { alignSelf: 'flex-end' },

  // Modal
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: theme.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 20, paddingBottom: 40, maxHeight: '60%' },
  modalTitle: { fontSize: 18, fontFamily: 'Montserrat_700Bold', color: theme.text, textAlign: 'center', marginBottom: 16, paddingHorizontal: 24 },
  modalItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: theme.border },
  modalItemActive: { backgroundColor: yunke.primary + '10' },
  modalItemText: { fontSize: 16, fontFamily: 'Montserrat_500Medium', color: theme.text },
  modalItemTextActive: { color: yunke.primary, fontFamily: 'Montserrat_600SemiBold' },

  // Date picker modal
  dateModalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  dateModalContent: { backgroundColor: theme.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 20 },
  dateModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border },
  dateModalTitle: { fontSize: 16, fontFamily: 'Montserrat_600SemiBold', color: theme.text },
  dateModalCancel: { fontSize: 16, fontFamily: 'Montserrat_400Regular', color: theme.textSecondary },
  dateModalDone: { fontSize: 16, fontFamily: 'Montserrat_600SemiBold', color: yunke.primary },

  // Save
  saveButton: { backgroundColor: yunke.primary, marginHorizontal: 24, height: 52, borderRadius: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 32, shadowColor: yunke.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  saveButtonText: { color: yunke.white, fontSize: 16, fontFamily: 'Montserrat_600SemiBold' },
});
