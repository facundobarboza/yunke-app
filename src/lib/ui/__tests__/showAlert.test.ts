import { Alert, Platform } from 'react-native';

import { showAlert } from '../showAlert';

const realOS = Platform.OS;

function setOS(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

afterEach(() => {
  setOS(realOS);
  jest.restoreAllMocks();
});

describe('showAlert on native', () => {
  it('delegates to Alert.alert with the same arguments', () => {
    setOS('ios');
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const buttons = [{ text: 'OK' }];

    showAlert('Guardado', 'Tus datos se actualizaron', buttons);

    expect(alert).toHaveBeenCalledWith('Guardado', 'Tus datos se actualizaron', buttons);
  });
});

describe('showAlert on web', () => {
  // The native Jest preset has no browser dialogs, so the test provides them
  let alert: jest.Mock;
  let confirm: jest.Mock;

  beforeEach(() => {
    setOS('web');
    alert = jest.fn();
    confirm = jest.fn();
    Object.assign(window, { alert, confirm });
  });

  it('shows title and message in a browser alert, then runs the button', () => {
    const onPress = jest.fn();

    showAlert('Error', 'Revisá tu conexión', [{ text: 'OK', onPress }]);

    expect(alert).toHaveBeenCalledWith('Error\n\nRevisá tu conexión');
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows only the title when there is no message', () => {

    showAlert('Guardado');

    expect(alert).toHaveBeenCalledWith('Guardado');
  });

  it('runs the action when a cancel/action dialog is confirmed', () => {
    confirm.mockReturnValue(true);
    const onCancel = jest.fn();
    const onConfirm = jest.fn();

    showAlert('Cerrar sesión', '¿Seguro?', [
      { text: 'Cancelar', style: 'cancel', onPress: onCancel },
      { text: 'Salir', style: 'destructive', onPress: onConfirm },
    ]);

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('runs the cancel button when the dialog is dismissed', () => {
    confirm.mockReturnValue(false);
    const onCancel = jest.fn();
    const onConfirm = jest.fn();

    showAlert('Cerrar sesión', '¿Seguro?', [
      { text: 'Cancelar', style: 'cancel', onPress: onCancel },
      { text: 'Salir', style: 'destructive', onPress: onConfirm },
    ]);

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
