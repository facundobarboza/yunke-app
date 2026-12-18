// Cross-platform alert. React Native Web implements Alert.alert as a no-op, so
// on web this falls back to the browser's alert/confirm dialogs.
import { Alert, Platform, type AlertButton } from 'react-native';

export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }

  const text = message ? `${title}\n\n${message}` : title;
  const cancel = buttons?.find((b) => b.style === 'cancel');
  const actions = buttons?.filter((b) => b.style !== 'cancel') ?? [];

  if (cancel && actions.length > 0) {
    // Two-choice dialog: OK runs the (last) action, Cancel runs the cancel button
    if (window.confirm(text)) actions[actions.length - 1].onPress?.();
    else cancel.onPress?.();
    return;
  }

  window.alert(text);
  (actions[0] ?? cancel)?.onPress?.();
}
