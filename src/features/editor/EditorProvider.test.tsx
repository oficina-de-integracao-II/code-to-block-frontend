import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { FunctionsContext, type FunctionsContextValue } from '../functions/FunctionsContext';
import { CodeEditor } from './CodeEditor';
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

const emptyCatalog: FunctionsContextValue = {
  functions: [],
  functionsByName: new Map(),
  loading: false,
  error: null,
  reload: () => {},
};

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

  it('depois de trocar o código, a chamada inserida entra no fim', async () => {
    const user = userEvent.setup();
    render(
      <FunctionsContext.Provider value={emptyCatalog}>
        <EditorProvider>
          <TestConsumer />
          <CodeEditor />
        </EditorProvider>
      </FunctionsContext.Provider>,
    );
    await screen.findByLabelText('Editor de código');

    await user.click(screen.getByRole('button', { name: 'Trocar' }));
    await user.click(screen.getByRole('button', { name: 'Inserir' }));

    expect(screen.getByTestId('code-state')).toHaveTextContent('Pare();Andar();');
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
