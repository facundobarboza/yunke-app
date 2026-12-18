// =============================================================================
// Benefits (web) — Member discounts as a grid of cards.
// Shares data with the native list through useBeneficios.
// =============================================================================

import { EmptyState } from '@/components/EmptyState';
import type { ThemePalette } from '@/constants/Colors';
import { yunke } from '@/constants/Colors';
import { WEB_NAVY, webMutedText } from '@/src/components/web/tokens';
import { WebPage } from '@/src/components/web/WebPage';
import { WebPageHeader } from '@/src/components/web/WebPageHeader';
import { columnWidth, useBreakpoint } from '@/src/hooks/useBreakpoint';
import { useBeneficios } from '@/src/hooks/useBeneficios';
import { useTheme } from '@/src/hooks/useTheme';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import type { Beneficio } from '@/src/lib/queries/beneficios';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

const GAP = 20;

export default function BenefitsWebScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { data: beneficios = [], isPending } = useBeneficios();
  const { width, contentWidth } = useBreakpoint();
  const columns = width >= 1100 ? 3 : width >= 768 ? 2 : 1;
  const cardWidth = columnWidth(contentWidth, columns, GAP);

  return (
    <WebPage
      header={
        <WebPageHeader
          eyebrow="SOCIOS"
          title="Beneficios"
          subtitle="Descuentos exclusivos en comercios adheridos. Presentá tu carnet digital de socio para usarlos."
        />
      }
    >
      {isPending ? (
        <ActivityIndicator size="large" color={colors.primaryLight} style={styles.loader} />
      ) : beneficios.length === 0 ? (
        <EmptyState title="No hay beneficios disponibles" />
      ) : (
        <View style={styles.grid}>
          {beneficios.map((b) => (
            <BenefitCard key={b.id} beneficio={b} width={cardWidth} />
          ))}
        </View>
      )}
    </WebPage>
  );
}

function BenefitCard({ beneficio: b, width }: { beneficio: Beneficio; width: number }) {
  const styles = useThemedStyles(createStyles);

  return (
    <Link href={`/benefit/${b.id}`} asChild>
      <Pressable style={StyleSheet.flatten([styles.card, { width }])}>
        <View style={styles.cardTop}>
          <View style={styles.icon}>
            <Ionicons name={b.icono as keyof typeof Ionicons.glyphMap} size={24} color={WEB_NAVY} />
          </View>
          <Text style={styles.badge}>{b.descuento}</Text>
        </View>
        <Text style={styles.store}>{b.tienda}</Text>
        <Text style={styles.detail} numberOfLines={3}>
          {b.detalle}
        </Text>
        <Text style={styles.more}>Ver beneficio →</Text>
      </Pressable>
    </Link>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
    loader: { marginVertical: 64 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
    card: {
      backgroundColor: theme.card,
      borderRadius: 20,
      padding: 24,
      gap: 10,
      borderWidth: 1,
      borderColor: theme.border,
    },
    cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
    icon: {
      width: 48,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: yunke.gold,
    },
    badge: {
      fontSize: 14,
      fontFamily: 'Montserrat_900Black',
      color: yunke.white,
      backgroundColor: theme.red,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 8,
      overflow: 'hidden',
    },
    store: { fontSize: 22, fontFamily: 'Montserrat_900Black', color: theme.isDark ? theme.text : WEB_NAVY },
    detail: { fontSize: 15, lineHeight: 23, fontFamily: 'Montserrat_400Regular', color: webMutedText(theme) },
    more: { marginTop: 6, fontSize: 14, fontFamily: 'Montserrat_700Bold', color: theme.primaryLight },
  });
