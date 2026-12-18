// =============================================================================
// WebPageHeader — Navy title band shared by every web page except the home
// =============================================================================

import { yunke } from '@/constants/Colors';
import { useBreakpoint } from '@/src/hooks/useBreakpoint';
import { Link, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WEB_NAVY } from './tokens';
import { WebContainer } from './WebContainer';

type WebPageHeaderProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  /** Breadcrumb-style link back to the parent page, e.g. { label: 'Beneficios', href: '/benefits' } */
  back?: { label: string; href: Href };
  /** Extra content under the title (filters, badges, actions) */
  children?: ReactNode;
};

export function WebPageHeader({ eyebrow, title, subtitle, back, children }: WebPageHeaderProps) {
  const { isCompact } = useBreakpoint();

  return (
    <View style={styles.band}>
      <WebContainer style={[styles.content, isCompact && styles.contentCompact]}>
        {back ? (
          <Link href={back.href} style={styles.back}>
            ← {back.label}
          </Link>
        ) : null}
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={[styles.title, isCompact && styles.titleCompact]} role="heading" aria-level={1}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        {children}
      </WebContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { backgroundColor: WEB_NAVY },
  content: { paddingTop: 56, paddingBottom: 56, gap: 14 },
  contentCompact: { paddingTop: 32, paddingBottom: 36 },
  back: {
    alignSelf: 'flex-start',
    fontSize: 14,
    fontFamily: 'Montserrat_600SemiBold',
    color: 'rgba(255,255,255,0.75)',
    paddingVertical: 6,
  },
  eyebrow: { fontSize: 13, fontFamily: 'Montserrat_700Bold', letterSpacing: 2, color: yunke.gold },
  title: {
    fontSize: 56,
    lineHeight: 60,
    fontFamily: 'Montserrat_900Black',
    color: yunke.white,
    letterSpacing: -1.5,
  },
  titleCompact: { fontSize: 36, lineHeight: 40, letterSpacing: -1 },
  subtitle: {
    fontSize: 18,
    lineHeight: 28,
    fontFamily: 'Montserrat_400Regular',
    color: 'rgba(255,255,255,0.8)',
    maxWidth: 640,
  },
});
