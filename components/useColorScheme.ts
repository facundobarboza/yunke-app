import { useColorScheme as useColorSchemeCore } from 'react-native';

// React Native returns null when the system scheme is unknown.
export const useColorScheme = () => useColorSchemeCore() ?? 'light';
