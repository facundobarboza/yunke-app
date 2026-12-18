// =============================================================================
// WebPage — Scrollable web page: header band, content column and footer
// =============================================================================

import { useTheme } from '@/src/hooks/useTheme';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { WebContainer } from './WebContainer';
import { WebFooter } from './WebFooter';

type WebPageProps = {
  /** Usually a <WebPageHeader /> */
  header?: ReactNode;
  children: ReactNode;
  /** Narrow column for forms and settings (profile) */
  narrow?: boolean;
};

export function WebPage({ header, children, narrow }: WebPageProps) {
  const { colors } = useTheme();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.surface }} contentContainerStyle={styles.content}>
      {header}
      <WebContainer style={styles.body}>
        {/* Narrow pages keep the header's left edge instead of centering a thin column */}
        {narrow ? <View style={styles.narrow}>{children}</View> : children}
      </WebContainer>
      <View style={styles.spacer} />
      <WebFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  body: { paddingTop: 40, paddingBottom: 96, gap: 32 },
  narrow: { width: '100%', maxWidth: 720, gap: 32 },
  // Pushes the footer to the bottom on short pages
  spacer: { flexGrow: 1 },
});
