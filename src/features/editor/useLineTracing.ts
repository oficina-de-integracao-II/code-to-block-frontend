import type { editor } from 'monaco-editor';
import { useEffect, useRef } from 'react';
import { useEditor, type MountedEditor } from './EditorContext';

const LINE_DECORATION = { isWholeLine: true, className: 'code-to-blocks-traced-line' };

/**
 * Lado do editor da rastreabilidade bloco ↔ linha (RF15): informa a linha do
 * cursor enquanto o editor tem o foco e destaca as linhas do bloco clicado no
 * painel. Voltar ao editor encerra a seleção do bloco.
 */
export function useLineTracing(mounted: MountedEditor | null) {
  const { tracedRange, setCursorLine, setTracedRange } = useEditor();
  const decorationsRef = useRef<editor.IEditorDecorationsCollection | null>(null);

  useEffect(() => {
    if (!mounted) return;
    const instance = mounted.editor;

    function follow(line: number) {
      setTracedRange(null);
      setCursorLine(line);
    }

    const subscriptions = [
      instance.onDidChangeCursorPosition(({ position }) => {
        // O cursor também muda por código, sem o usuário estar no editor.
        if (instance.hasTextFocus()) follow(position.lineNumber);
      }),
      // Voltar ao editor na mesma posição não muda o cursor.
      instance.onDidFocusEditorText(() => follow(instance.getPosition()!.lineNumber)),
      instance.onDidBlurEditorText(() => setCursorLine(null)),
    ];
    decorationsRef.current = instance.createDecorationsCollection();

    return () => {
      subscriptions.forEach((subscription) => subscription.dispose());
      decorationsRef.current?.clear();
      decorationsRef.current = null;
      setCursorLine(null);
    };
  }, [mounted, setCursorLine, setTracedRange]);

  useEffect(() => {
    const decorations = decorationsRef.current;
    if (!mounted || !decorations) return;

    if (!tracedRange) {
      decorations.clear();
      return;
    }

    const { start, end } = tracedRange;
    decorations.set([
      {
        range: {
          startLineNumber: start.line,
          startColumn: 1,
          endLineNumber: end.line,
          endColumn: 1,
        },
        options: LINE_DECORATION,
      },
    ]);
    mounted.editor.revealLinesInCenterIfOutsideViewport(start.line, end.line);
  }, [mounted, tracedRange]);
}
