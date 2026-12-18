import { yunke } from '@/constants/Colors';
import { useTheme } from '@/src/hooks/useTheme';
import type { ThemePalette } from '@/constants/Colors';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '../components/EmptyState';
import { FadeInUp } from '../components/FadeInUp';
import { ScreenHeader } from '../components/ScreenHeader';
import {
  useAsistencias,
  useCategoriasAsistencia,
  useGuardarAsistencia,
  useJugadoresCategoria,
} from '../src/hooks/useAsistencia';
import { useAuth } from '../src/hooks/useAuth';
import { MobileOnly } from '../src/components/MobileOnly';
import { RequirePermission } from '../src/components/RequirePermission';
import type { AttendanceState, JugadorAsistencia as Jugador } from '../src/lib/queries/asistencias';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function formatISODate(date: Date): string {
  return date.toISOString().split('T')[0];
}

function formatDisplayDate(date: Date): string {
  const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const months = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
  ];
  return `${days[date.getDay()]} ${date.getDate()} de ${months[date.getMonth()]} de ${date.getFullYear()}`;
}

// ---------------------------------------------------------------------------
// Attendance list (remounted per category + date, so its editable map is
// initialized from the loaded asistencias without an effect)
// ---------------------------------------------------------------------------
type AttendanceListProps = {
  jugadores: Jugador[];
  initialAttendance: AttendanceState;
  saving: boolean;
  onSave: (attendance: AttendanceState) => void;
};

function AttendanceList({ jugadores, initialAttendance, saving, onSave }: AttendanceListProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [attendance, setAttendance] = useState<AttendanceState>(initialAttendance);

  const toggleAttendance = (jugadorId: string) => {
    setAttendance((prev) => {
      const current = prev[jugadorId];
      // Cycle: sin marcar → presente → ausente → sin marcar
      let next: boolean | null;
      // Unmarked players are missing from the map (undefined) or explicitly null
      if (current == null) next = true;
      else if (current === true) next = false;
      else next = null;
      return { ...prev, [jugadorId]: next };
    });
  };

  // -----------------------------------------------------------------------
  // Derived values
  // -----------------------------------------------------------------------
  const presentes = jugadores.filter((j) => attendance[j.id] === true).length;
  const total = jugadores.length;

  const getStatusIcon = (jugadorId: string): { name: keyof typeof Ionicons.glyphMap; color: string } => {
    const state = attendance[jugadorId];
    if (state === true) return { name: 'checkmark-circle', color: yunke.success };
    if (state === false) return { name: 'close-circle', color: yunke.red };
    return { name: 'remove-outline', color: colors.textTertiary };
  };

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------
  const renderJugador = ({ item, index }: { item: Jugador; index: number }) => {
    const status = getStatusIcon(item.id);
    return (
      <FadeInUp delay={index * 60}>
        <Pressable style={styles.playerCard} onPress={() => toggleAttendance(item.id)}>
          <View style={styles.playerPhotoContainer}>
            {item.foto_url ? (
              <Image source={{ uri: item.foto_url }} style={styles.playerPhoto} />
            ) : (
              <View style={[styles.playerPhoto, styles.placeholderPhoto]}>
                <Text style={styles.placeholderText}>{item.nombre.charAt(0)}</Text>
              </View>
            )}
          </View>

          <View style={styles.playerInfo}>
            <Text style={styles.playerName}>
              {item.nombre} {item.apellido || ''}
            </Text>
            {item.posicion && (
              <View style={styles.positionContainer}>
                <Ionicons name="football-outline" size={12} color={colors.textSecondary} />
                <Text style={styles.playerPosition}>{item.posicion}</Text>
              </View>
            )}
          </View>

          <Ionicons name={status.name} size={28} color={status.color} />
        </Pressable>
      </FadeInUp>
    );
  };

  return (
    <>
      {/* Count header */}
      <View style={styles.countContainer}>
        <Text style={styles.countText}>
          {presentes}/{total} presentes
        </Text>
      </View>

      {/* Player list */}
      <FlatList
        data={jugadores}
        keyExtractor={(item) => item.id}
        renderItem={renderJugador}
        contentContainerStyle={{ paddingBottom: 120 + insets.bottom, paddingTop: 10 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState title="No hay jugadores en esta categoría" icon="people-outline" />}
      />

      {/* Save button (fixed at bottom) */}
      {jugadores.length > 0 && (
        <View style={[styles.saveButtonContainer, { paddingBottom: insets.bottom + 16 }]}>
          <Pressable
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={() => onSave(attendance)}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={yunke.white} />
            ) : (
              <Text style={styles.saveButtonText}>Guardar Asistencia</Text>
            )}
          </Pressable>
        </View>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Content (rendered only when permission is granted)
// ---------------------------------------------------------------------------
function AttendanceContent() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const { user } = useAuth();

  const [selectedCategoria, setSelectedCategoria] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // -----------------------------------------------------------------------
  // Data loading (query keys follow the selected category and date)
  // -----------------------------------------------------------------------
  const categoriasQuery = useCategoriasAsistencia();
  const categorias = categoriasQuery.data ?? [];
  const categoriaId = selectedCategoria ?? categorias[0]?.id ?? null;
  const fechaISO = formatISODate(selectedDate);

  const jugadoresQuery = useJugadoresCategoria(categoriaId);
  const jugadores = jugadoresQuery.data;
  const asistenciasQuery = useAsistencias(categoriaId, fechaISO, jugadores);

  // Players with no rows skip the asistencias query (empty map), as before.
  const attendanceReady =
    !!jugadores && (jugadores.length === 0 || asistenciasQuery.data !== undefined);

  const guardarAsistencia = useGuardarAsistencia();

  // -----------------------------------------------------------------------
  // Handlers
  // -----------------------------------------------------------------------
  const handleCategoriaPress = (id: number) => {
    setSelectedCategoria(id);
  };

  const handleDateChange = (_event: unknown, date: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (date.getTime() !== selectedDate.getTime()) {
      setSelectedDate(date);
    }
  };

  // -----------------------------------------------------------------------
  // Save
  // -----------------------------------------------------------------------
  const handleSave = (attendance: AttendanceState) => {
    if (!categoriaId || !user || !jugadores) return;

    const records = jugadores.map((j) => ({
      jugador_id: j.id,
      categoria_id: categoriaId,
      fecha: fechaISO,
      presente: attendance[j.id] ?? false,
      created_by: user.id,
    }));

    guardarAsistencia.mutate(
      { categoriaId, fechaISO, records },
      {
        onSuccess: () => {
          Alert.alert('Guardado', 'Asistencia registrada correctamente.');
        },
        onError: (error) => {
          Alert.alert('Error', `No se pudo guardar la asistencia: ${error.message}`);
        },
      },
    );
  };

  // -- Loading state (first load) --
  if (categoriasQuery.isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primaryLight} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="Tomar Asistencia" showBack onBack={() => router.back()} />

      {/* Category pills */}
      <View>
        <FlatList
          data={categorias}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.categoriesList}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleCategoriaPress(item.id)}
              style={[
                styles.categoryPill,
                categoriaId === item.id ? styles.categoryPillActive : null,
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  categoriaId === item.id ? styles.categoryTextActive : null,
                ]}
              >
                {item.nombre}
              </Text>
            </Pressable>
          )}
        />
      </View>

      {/* Date picker row */}
      <Pressable style={styles.dateRow} onPress={() => setShowDatePicker(true)}>
        <Ionicons name="calendar-outline" size={20} color={colors.primaryLight} />
        <Text style={styles.dateText}>{formatDisplayDate(selectedDate)}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.textTertiary} />
      </Pressable>

      {showDatePicker && Platform.OS === 'ios' && (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setShowDatePicker(false)}>
            <Pressable style={styles.modalContent} onPress={(e) => e.stopPropagation()}>
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="inline"
                onValueChange={handleDateChange}
              />
              <Pressable style={styles.modalCloseButton} onPress={() => setShowDatePicker(false)}>
                <Text style={styles.modalCloseText}>Listo</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      )}
      {showDatePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onValueChange={handleDateChange}
          onDismiss={() => setShowDatePicker(false)}
        />
      )}

      {categoriaId === null ? (
        // No categories: same counter and empty state as before.
        <AttendanceList
          jugadores={[]}
          initialAttendance={{}}
          saving={false}
          onSave={handleSave}
        />
      ) : attendanceReady && jugadores ? (
        <AttendanceList
          key={`${categoriaId}-${fechaISO}`}
          jugadores={jugadores}
          initialAttendance={asistenciasQuery.data ?? {}}
          saving={guardarAsistencia.isPending}
          onSave={handleSave}
        />
      ) : (
        // Loading players/attendance: counter at zero, no empty state yet.
        <View style={styles.countContainer}>
          <Text style={styles.countText}>0/0 presentes</Text>
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Exported screen (wrapped with permission guard)
// ---------------------------------------------------------------------------
export default function AttendanceScreen() {
  return (
    <MobileOnly>
      <RequirePermission permission="tomar_asistencia">
        <AttendanceContent />
      </RequirePermission>
    </MobileOnly>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.surface,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.surface,
  },

  // -- Categories --
  categoriesList: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  categoryPill: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: theme.card,
    marginRight: 10,
    borderWidth: 1,
    borderColor: theme.border,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  categoryPillActive: {
    backgroundColor: yunke.primary,
    borderColor: yunke.primary,
    shadowColor: yunke.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  categoryText: {
    fontSize: 14,
    fontFamily: 'Montserrat_600SemiBold',
    color: theme.textSecondary,
  },
  categoryTextActive: {
    color: yunke.white,
  },

  // -- Date row --
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.card,
    marginHorizontal: 24,
    marginBottom: 4,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 10,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  dateText: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Montserrat_500Medium',
    color: theme.text,
    textTransform: 'capitalize',
  },

  // -- Count --
  countContainer: {
    paddingHorizontal: 28,
    paddingVertical: 12,
  },
  countText: {
    fontSize: 13,
    fontFamily: 'Montserrat_600SemiBold',
    color: theme.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // -- Player card --
  playerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.card,
    marginHorizontal: 24,
    marginBottom: 12,
    borderRadius: 16,
    padding: 14,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  playerPhotoContainer: {
    marginRight: 14,
  },
  playerPhoto: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  placeholderPhoto: {
    backgroundColor: theme.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 22,
    fontFamily: 'Montserrat_700Bold',
    color: theme.textSecondary,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: 17,
    fontFamily: 'Montserrat_700Bold',
    color: theme.text,
  },
  positionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  playerPosition: {
    fontSize: 13,
    fontFamily: 'Montserrat_400Regular',
    color: theme.textSecondary,
    textTransform: 'capitalize',
  },

  // -- Save button --
  saveButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 16,
    backgroundColor: theme.surface,
  },
  saveButton: {
    backgroundColor: yunke.primary,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: yunke.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: yunke.white,
    fontSize: 16,
    fontFamily: 'Montserrat_600SemiBold',
  },

  // -- Modal (iOS date picker) --
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: theme.card,
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 24,
    shadowColor: theme.dark,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalCloseButton: {
    marginTop: 16,
    backgroundColor: yunke.primary,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCloseText: {
    color: yunke.white,
    fontSize: 15,
    fontFamily: 'Montserrat_600SemiBold',
  },
});
