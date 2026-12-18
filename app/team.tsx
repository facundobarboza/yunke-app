import { EmptyState } from '@/components/EmptyState';
import { FadeInUp } from '@/components/FadeInUp';
import { ScreenHeader } from '@/components/ScreenHeader';
import { yunke } from '@/constants/Colors';
import { useTheme } from '@/src/hooks/useTheme';
import type { ThemePalette } from '@/constants/Colors';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../src/supabase';

type Categoria = {
  id: number;
  nombre: string;
};

type Jugador = {
  id: string;
  nombre: string;
  apellido: string | null;
  is_capitan: boolean | null;
  posicion: string | null;
  foto_url: string | null;
};

export default function TeamScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { categoria } = useLocalSearchParams<{ categoria?: string }>();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [selectedCategoria, setSelectedCategoria] = useState<number | null>(null);
  const [jugadores, setJugadores] = useState<Jugador[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const cargarJugadores = useCallback(async (categoriaId: number) => {
    setLoading(true);
    const { data } = await supabase
      .from('jugadores')
      .select('*')
      .eq('categoria_id', categoriaId)
      .eq('is_active', true)
      .order('nombre', { ascending: true });

    setJugadores(data || []);
    setLoading(false);
  }, []);

  const cargarCategorias = useCallback(async () => {
    const { data } = await supabase
      .from('categorias')
      .select('*')
      .order('orden', { ascending: true });

    if (data && data.length > 0) {
      setCategorias(data);
      const initialId = categoria ? Number(categoria) : data[0].id;
      const validId = data.some((c) => c.id === initialId) ? initialId : data[0].id;
      setSelectedCategoria(validId);
      cargarJugadores(validId);
    } else {
      setLoading(false);
    }
  }, [categoria, cargarJugadores]);

  useFocusEffect(
    useCallback(() => {
      cargarCategorias();
    }, [cargarCategorias])
  );

  const handleCategoriaPress = (id: number) => {
    setSelectedCategoria(id);
    cargarJugadores(id);
  };

  const renderJugador = ({ item, index }: { item: Jugador; index: number }) => (
    <FadeInUp delay={index * 60}>
      <Pressable 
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
