import { lazy, Suspense } from 'react';
import { AdminLink } from '../../features/admin/AdminLink';
import { SyncedBlocksPanel } from '../../features/blocks/SyncedBlocksPanel';
import { useEditor } from '../../features/editor/EditorContext';
import { EditorErrorBoundary } from '../../features/editor/EditorErrorBoundary';
import { ExportInoButton } from '../../features/export/ExportInoButton';
import { FunctionsPanel } from '../../features/functions/FunctionsPanel';
import { LogoutButton } from '../../features/auth/LogoutButton';
import { useProject } from '../../features/projects/ProjectContext';
import { ProjectName } from '../../features/projects/ProjectName';
import { ProjectsButton } from '../../features/projects/ProjectsButton';
import { SaveProjectButton } from '../../features/projects/SaveProjectButton';
import { UnsavedChangesNotice } from '../../features/projects/UnsavedChangesNotice';

// O Monaco é pesado: carregado só quando a área de trabalho abre.
const CodeEditor = lazy(() =>
  import('../../features/editor/CodeEditor').then((module) => ({ default: module.CodeEditor })),
);

export function AppLayout() {
  const { insertFunctionCall } = useEditor();
  const { hasUnsavedChanges } = useProject();

  return (
    <main className="min-h-screen bg-gray-50 p-6 text-gray-900">
      {/* Uma linha só quando cabe (o nome do projeto termina em reticências);
          em telas estreitas os botões descem para a linha de baixo. */}
      <header
        className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200
                   pb-4"
      >
        <div className="flex min-w-0 flex-[1_1_12rem] items-center gap-4">
          <h1 className="shrink-0 text-2xl font-bold">Code to Blocks</h1>
          <ProjectName />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <SaveProjectButton />
          <ProjectsButton />
          <ExportInoButton />
          <AdminLink />
          <LogoutButton hasUnsavedChanges={hasUnsavedChanges} />
        </div>
      </header>
      <UnsavedChangesNotice />

      {/* Três colunas a partir de 1280px, com o editor sempre a mais larga: as
          medidas do protótipo (340 | editor | 480) a partir de 1536px e laterais
          mais estreitas entre 1280 e 1535px. Abaixo de 1280px os blocos descem
          para o editor não ficar estreito demais. */}
      <div
        className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]
                   xl:grid-cols-[280px_minmax(0,1fr)_360px]
                   2xl:grid-cols-[340px_minmax(0,1fr)_480px]"
      >
        <FunctionsPanel onSelectFunction={insertFunctionCall} />

        <section aria-label="Editor" className="bg-editor-bg">
          <div data-testid="editor-area" className="h-[70vh] min-h-96">
            <EditorErrorBoundary>
              <Suspense
                fallback={<p className="p-5 text-sm text-editor-gutter">Carregando editor...</p>}
              >
                <CodeEditor />
              </Suspense>
            </EditorErrorBoundary>
          </div>
        </section>

        {/* Mesma altura do editor: os blocos rolam dentro do painel. */}
        <div className="h-[70vh] min-h-96 lg:col-span-2 xl:col-span-1">
          <SyncedBlocksPanel />
        </div>
      </div>
    </main>
  );
}
