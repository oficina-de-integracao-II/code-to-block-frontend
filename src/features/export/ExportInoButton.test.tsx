import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditorContext, type EditorContextValue } from '../editor/EditorContext';
import { FunctionsContext, type FunctionsContextValue } from '../functions/FunctionsContext';
import type { FunctionSummary } from '../functions/functionsApi';
import {
  ProjectContext,
  type CurrentProject,
  type ProjectContextValue,
} from '../projects/ProjectContext';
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

function renderButton(code: string, project: CurrentProject | null = null) {
  render(
    <FunctionsContext.Provider value={catalog}>
      <EditorContext.Provider value={{ code } as EditorContextValue}>
        <ProjectContext.Provider value={{ project } as ProjectContextValue}>
          <ExportInoButton />
        </ProjectContext.Provider>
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

  it.each([
    ['com o nome do projeto aberto', { id: 7, nome: 'Meu Robô' }, 'Meu_Robo.ino'],
    ['como projeto.ino sem projeto guardado', null, 'projeto.ino'],
  ])('baixa o código gerado %s', async (_caso, project, fileName) => {
    let blob: Blob | undefined;
    // O jsdom não implementa URLs de Blob.
    Object.assign(URL, {
      createObjectURL: (value: Blob) => ((blob = value), 'blob:ino'),
      revokeObjectURL: () => {},
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await userEvent.click(renderButton('Andar();', project));

    expect(click.mock.contexts[0]).toMatchObject({
      download: fileName,
      href: 'blob:ino',
    });
    await expect(blob!.text()).resolves.toContain('void loop() {\n  Andar();\n}');
  });
});
