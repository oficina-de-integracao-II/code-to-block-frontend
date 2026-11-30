import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditorContext, type EditorContextValue } from '../editor/EditorContext';
import { FunctionsContext, type FunctionsContextValue } from '../functions/FunctionsContext';
import type { FunctionSummary } from '../functions/functionsApi';
import { ExportInoButton } from './ExportInoButton';

const andar: FunctionSummary = {
  id: 1,
  nome: 'Andar',
  descricao: '',
  codigoArduino: 'void Andar() {}',
  blocoDefinicao: { type: 'andar', message0: 'Andar();' },
};

const catalog: FunctionsContextValue = {
  functions: [andar],
  functionsByName: new Map([['Andar', andar]]),
  loading: false,
  error: null,
  reload: () => {},
};

function renderButton(code: string, projectName?: string) {
  render(
    <FunctionsContext.Provider value={catalog}>
      <EditorContext.Provider value={{ code } as EditorContextValue}>
        <ExportInoButton projectName={projectName} />
      </EditorContext.Provider>
    </FunctionsContext.Provider>,
  );
  return screen.getByRole('button', { name: 'Exportar .ino' });
}

describe('ExportInoButton', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ['vazio', '', 'Escreva um comando para exportar'],
    ['com erro', 'Andar();\nCorrer();', 'Corrija os erros do código para exportar'],
  ])('fica desabilitado com código %s', (_caso, code, motivo) => {
    const button = renderButton(code);

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('title', motivo);
  });

  it('baixa o .ino com o nome do projeto e o código gerado', async () => {
    let blob: Blob | undefined;
    // O jsdom não implementa URLs de Blob.
    Object.assign(URL, {
      createObjectURL: (value: Blob) => ((blob = value), 'blob:ino'),
      revokeObjectURL: () => {},
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await userEvent.click(renderButton('Andar();', 'Meu Robô'));

    expect(click.mock.contexts[0]).toMatchObject({
      download: 'Meu_Robo.ino',
      href: 'blob:ino',
    });
    await expect(blob!.text()).resolves.toContain('void loop() {\n  Andar();\n}');
  });
});
