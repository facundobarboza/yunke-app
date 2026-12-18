import { WEB_MAX_WIDTH, useBreakpoint } from '@/src/hooks/useBreakpoint';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

// Centered, max-width content column used by every web section.
export function WebContainer({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { gutter } = useBreakpoint();
  return (
    <View style={[{ width: '100%', maxWidth: WEB_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: gutter }, style]}>
      {children}
    </View>
  );
}
