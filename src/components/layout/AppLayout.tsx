import { lazy, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { SyncedBlocksPanel } from '../../features/blocks/SyncedBlocksPanel';
import { useEditor } from '../../features/editor/EditorContext';
import { EditorErrorBoundary } from '../../features/editor/EditorErrorBoundary';
import { ExportInoButton } from '../../features/export/ExportInoButton';
import { FunctionsPanel } from '../../features/functions/FunctionsPanel';
import { LogoutButton } from '../../features/auth/LogoutButton';

// O Monaco é pesado: carregado só quando a área de trabalho abre.
const CodeEditor = lazy(() =>
  import('../../features/editor/CodeEditor').then((module) => ({ default: module.CodeEditor })),
);

export function AppLayout() {
  const { insertFunctionCall } = useEditor();

  return (
    <main className="min-h-screen bg-gray-50 p-6 text-gray-900">
      <header className="flex items-center justify-between border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold">Code to Blocks</h1>
        <div className="flex gap-3">
          <ExportInoButton />
          <LogoutButton />
        </div>
      </header>

      {/* Colunas do protótipo (340 | editor | 480) só a partir de 1280px; abaixo
          disso os blocos descem para o editor não ficar estreito demais. */}
      <div
        className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]
                   xl:grid-cols-[340px_minmax(0,1fr)_480px]"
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

      <Outlet />
    </main>
  );
}
