// =============================================================================
// MobileOnly — Renders its children on iOS/Android only
// =============================================================================
// Admin and staff tools are not supported on the web version yet. On web this
// renders a notice with a way back to the profile instead of the screen.
// =============================================================================

import type { ThemePalette } from '@/constants/Colors';
import { useTheme } from '@/src/hooks/useTheme';
import { useThemedStyles } from '@/src/hooks/useThemedStyles';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

export function MobileOnly({ children }: { children: ReactNode }) {
  if (Platform.OS !== 'web') {
    return <>{children}</>;
  }
  return <MobileOnlyNotice />;
}

function MobileOnlyNotice() {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Ionicons name="phone-portrait-outline" size={48} color={colors.primaryLight} />
      <Text style={styles.title}>Disponible solo en la app</Text>
      <Text style={styles.message}>
        Esta sección se gestiona desde la app móvil de Yunke FC.
      </Text>
      <Pressable style={styles.button} onPress={() => router.replace('/(tabs)/profile')}>
        <Text style={styles.buttonText}>Volver al perfil</Text>
      </Pressable>
    </View>
  );
}

const createStyles = (theme: ThemePalette) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 12,
      padding: 24,
      backgroundColor: theme.surface,
    },
    title: {
      fontSize: 20,
      fontFamily: 'Montserrat_700Bold',
      color: theme.text,
      textAlign: 'center',
    },
    message: {
      fontSize: 15,
      fontFamily: 'Montserrat_500Medium',
      color: theme.textSecondary,
      textAlign: 'center',
      maxWidth: 360,
    },
    button: {
      marginTop: 12,
      paddingVertical: 12,
      paddingHorizontal: 24,
      borderRadius: 12,
      backgroundColor: theme.primary,
    },
    buttonText: {
      fontSize: 15,
      fontFamily: 'Montserrat_600SemiBold',
      color: '#FFFFFF',
    },
  });
