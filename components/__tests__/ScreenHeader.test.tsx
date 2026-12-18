import { fireEvent, render, screen } from '@testing-library/react-native';

import { ScreenHeader } from '../ScreenHeader';

describe('ScreenHeader', () => {
  it('renders the title and subtitle', async () => {
    await render(<ScreenHeader title="Calendario" subtitle="Próximos partidos y resultados" />);

    expect(screen.getByText('Calendario')).toBeTruthy();
    expect(screen.getByText('Próximos partidos y resultados')).toBeTruthy();
  });

  it('shows the back button only when asked and calls onBack', async () => {
    const onBack = jest.fn();
    await render(<ScreenHeader title="Plantel" showBack onBack={onBack} />);

    fireEvent.press(screen.getByText('Volver'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('hides the back button by default', async () => {
    await render(<ScreenHeader title="Calendario" />);

    expect(screen.queryByText('Volver')).toBeNull();
  });
});
