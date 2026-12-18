// =============================================================================
// Benefit detail (web) — Store, discount and terms, with a "how to use" aside.
// Shares data with the native screen through useBeneficio.
// =============================================================================

import type { ThemePalette } from '@/constants/Colors';
import { yunke } from '@/constants/Colors';
import { WEB_NAVY, webMutedText } from '@/src/components/web/tokens';
import { WebPage } from '@/src/components/web/WebPage';
import { WebPageHeader } from '@/src/components/web/WebPageHeader';
import { useBeneficio } from '@/src/hooks/useBeneficio';
import { useBreakpoint } from '@/src/hooks/useBreakpoint';
import { useTheme } from '@/src/hooks/useTheme';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import { Ionicons } from '@expo/vector-icons';
import { Link, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

const BACK = { label: 'Beneficios', href: '/benefits' as const };

export default function BenefitWebScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const { isWide } = useBreakpoint();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: beneficio, isPending } = useBeneficio(id);

  if (isPending) {
    return (
      <WebPage header={<WebPageHeader back={BACK} title="Beneficio" />}>
        <ActivityIndicator size="large" color={colors.primaryLight} style={styles.loader} />
      </WebPage>
    );
  }

  if (!beneficio) {
    return (
      <WebPage header={<WebPageHeader back={BACK} title="Beneficio no encontrado" />}>
        <Text style={styles.body}>No se encontró el beneficio.</Text>
      </WebPage>
    );
  }

  return (
    <WebPage
      header={
        <WebPageHeader back={BACK} eyebrow="BENEFICIO PARA SOCIOS" title={beneficio.tienda}>
          <Text style={styles.badge}>{beneficio.descuento}</Text>
        </WebPageHeader>
      }
    >
      <View style={[styles.columns, isWide && styles.columnsWide]}>
        <View style={styles.main}>
          {beneficio.portada ? (
            <Image source={{ uri: beneficio.portada }} style={styles.cover} resizeMode="cover" />
          ) : null}

          <View style={styles.card}>
            <Text style={styles.sectionTitle} role="heading" aria-level={2}>
              El beneficio
            </Text>
            <Text style={styles.body}>{beneficio.detalle}</Text>
          </View>

          {beneficio.terminos ? (
            <View style={styles.card}>
              <Text style={styles.termsTitle} role="heading" aria-level={2}>
                Términos y condiciones
              </Text>
              <Text style={styles.terms}>{beneficio.terminos}</Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.aside, isWide && styles.asideWide]}>
          <View style={styles.icon}>
            <Ionicons name={beneficio.icono as keyof typeof Ionicons.glyphMap} size={28} color={WEB_NAVY} />
          </View>
          <Text style={styles.asideTitle}>Cómo usarlo</Text>
          <Text style={styles.asideText}>
            Presentá tu carnet digital de socio en el comercio para acceder al beneficio.
          </Text>
          <Link href="/profile" style={styles.cta}>
            Ver mi carnet
          </Link>
        </View>
      </View>
    </WebPage>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
    loader: { marginVertical: 64 },
    badge: {
      alignSelf: 'flex-start',
      marginTop: 4,
      fontSize: 18,
      fontFamily: 'Montserrat_900Black',
      color: yunke.white,
      backgroundColor: theme.red,
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 10,
      overflow: 'hidden',
    },

    columns: { gap: 24 },
    columnsWide: { flexDirection: 'row', alignItems: 'flex-start' },
    main: { flex: 1, gap: 24 },
    cover: { width: '100%', aspectRatio: 16 / 7, borderRadius: 20 },
    card: { backgroundColor: theme.card, borderRadius: 20, padding: 28, gap: 12 },
    sectionTitle: { fontSize: 24, fontFamily: 'Montserrat_900Black', color: theme.isDark ? theme.text : WEB_NAVY },
    body: { fontSize: 17, lineHeight: 28, fontFamily: 'Montserrat_400Regular', color: theme.text },
    termsTitle: { fontSize: 15, fontFamily: 'Montserrat_700Bold', color: theme.text },
    terms: { fontSize: 14, lineHeight: 22, fontFamily: 'Montserrat_400Regular', color: webMutedText(theme) },

    aside: { backgroundColor: WEB_NAVY, borderRadius: 20, padding: 28, gap: 12 },
    asideWide: { width: 340 },
    icon: {
      width: 56,
      height: 56,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: yunke.gold,
      marginBottom: 4,
    },
    asideTitle: { fontSize: 22, fontFamily: 'Montserrat_900Black', color: yunke.white },
    asideText: { fontSize: 15, lineHeight: 23, fontFamily: 'Montserrat_400Regular', color: 'rgba(255,255,255,0.8)' },
    cta: {
      alignSelf: 'flex-start',
      marginTop: 8,
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 12,
      backgroundColor: yunke.gold,
      fontSize: 15,
      fontFamily: 'Montserrat_700Bold',
      color: WEB_NAVY,
    },
  });
