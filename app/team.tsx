import { EmptyState } from '@/components/EmptyState';
import { FadeInUp } from '@/components/FadeInUp';
import { ScreenHeader } from '@/components/ScreenHeader';
import { yunke } from '@/constants/Colors';
import { useTheme } from '@/src/hooks/useTheme';
import type { ThemePalette } from '@/constants/Colors';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { resolvePlantelCategoria, usePlantel, usePlantelCategorias } from '../src/hooks/usePlantel';
import type { Categoria } from '../src/lib/queries/categorias';
import type { PlantelJugador } from '../src/lib/queries/plantel';

type Jugador = PlantelJugador;

const NO_CATEGORIAS: Categoria[] = [];
const NO_JUGADORES: Jugador[] = [];

export default function TeamScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { categoria } = useLocalSearchParams<{ categoria?: string }>();
  // null = follow the URL (or the first category) until the user picks one
  const [pickedCategoria, setPickedCategoria] = useState<number | null>(null);
  const router = useRouter();
  const categoriasQuery = usePlantelCategorias();
  const categorias = categoriasQuery.data ?? NO_CATEGORIAS;
  const selectedCategoria = pickedCategoria ?? resolvePlantelCategoria(categorias, categoria);
  const plantelQuery = usePlantel(selectedCategoria);
  const jugadores = plantelQuery.data ?? NO_JUGADORES;
  const loading = categoriasQuery.isLoading || plantelQuery.isLoading;
  const { refetch: refetchCategorias } = categoriasQuery;
  const { refetch: refetchPlantel } = plantelQuery;
  const selectedRef = useRef(selectedCategoria);
  useEffect(() => {
    selectedRef.current = selectedCategoria;
  }, [selectedCategoria]);

  // Refresh when the screen regains focus, as it did before React Query
  useFocusEffect(
    useCallback(() => {
      refetchCategorias();
      // refetch() ignores `enabled`: skip it until a category is known.
      // Read through a ref so picking a category doesn't count as a new focus.
      if (selectedRef.current != null) refetchPlantel();
    }, [refetchCategorias, refetchPlantel])
  );

  const handleCategoriaPress = (id: number) => {
    setPickedCategoria(id);
  };

  const renderJugador = ({ item, index }: { item: Jugador; index: number }) => (
    <FadeInUp delay={index * 60}>
      <Pressable
        testID="player-card"
        style={styles.playerCard}
        onPress={() => router.push(`/player/${item.id}`)}
      >
        <View style={styles.playerPhotoContainer}>
          {item.foto_url ? (
            <Image source={{ uri: item.foto_url }} style={styles.playerPhoto} />
          ) : (
            <View style={[styles.playerPhoto, styles.placeholderPhoto]}>
              <Text style={styles.placeholderText}>{item.nombre.charAt(0)}</Text>
            </View>
          )}
          {item.is_capitan === true && (
            <View style={styles.capitanBadge}>
              <Text style={styles.capitanBadgeText}>C</Text>
            </View>
          )}
        </View>
        
        <View style={styles.playerInfo}>
          <Text style={styles.playerName}>{item.nombre} {item.apellido || ''}</Text>
          {!!item.posicion && (
            <View style={styles.positionContainer}>
              <Ionicons name="football-outline" size={12} color={colors.textSecondary} />
              <Text style={styles.playerPosition}>{item.posicion}</Text>
            </View>
          )}
        </View>
        
        <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
      </Pressable>
    </FadeInUp>
  );

  if (loading && categorias.length === 0) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primaryLight} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Plantel"
        subtitle="Conocé a nuestros jugadores"
        showBack
        // On web the page can be opened directly, with no history to go back to
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      {/* Selector de Categorías */}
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
                selectedCategoria === item.id ? styles.categoryPillActive : null,
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  selectedCategoria === item.id ? styles.categoryTextActive : null,
                ]}
              >
                {item.nombre}
              </Text>
            </Pressable>
          )}
        />
      </View>

      <FlatList
        data={jugadores}
        keyExtractor={(item) => item.id}
        renderItem={renderJugador}
        contentContainerStyle={{ paddingBottom: 24 + insets.bottom, paddingTop: 10 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          !loading ? (
            <EmptyState title="No hay jugadores en esta categoría" />
          ) : undefined
        }
      />
    </View>
  );
}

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
    position: 'relative',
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
  capitanBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: yunke.red,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.card,
  },
  capitanBadgeText: {
    fontSize: 10,
    fontFamily: 'Montserrat_700Bold',
    fontWeight: 'bold',
    color: yunke.white,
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
});
