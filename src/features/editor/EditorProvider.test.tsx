import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { useEditor } from './EditorContext';
import { EditorProvider } from './EditorProvider';

function TestConsumer() {
  const { code, insertFunctionCall, replaceCode } = useEditor();

  return (
    <>
      <button type="button" onClick={() => insertFunctionCall('Andar')}>
        Inserir
      </button>
      <button type="button" onClick={() => replaceCode('Pare();')}>
        Trocar
      </button>
      <pre data-testid="code-state">{code}</pre>
    </>
  );
}

describe('EditorProvider', () => {
  it('acrescenta a chamada ao final do código quando o editor ainda não montou', async () => {
    const user = userEvent.setup();
    render(
      <EditorProvider>
        <TestConsumer />
      </EditorProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Inserir' }));
    await user.click(screen.getByRole('button', { name: 'Inserir' }));

    expect(screen.getByTestId('code-state')).toHaveTextContent('Andar();Andar();');
  });

  it('troca todo o código mesmo quando o editor ainda não montou', async () => {
    const user = userEvent.setup();
    render(
      <EditorProvider>
        <TestConsumer />
      </EditorProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Inserir' }));
    await user.click(screen.getByRole('button', { name: 'Trocar' }));

    expect(screen.getByTestId('code-state')).toHaveTextContent('Pare();');
  });

  it('lança erro ao usar useEditor fora de um EditorProvider', () => {
    function Lonely() {
      useEditor();
      return null;
    }

    expect(() => render(<Lonely />)).toThrow(
      'useEditor deve ser usado dentro de um EditorProvider',
    );
  });
});
