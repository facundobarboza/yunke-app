// Safe-area insets come from a native provider; use the library's Jest mock
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
