import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { EditorContext, type CodeEditorInstance } from './EditorContext';
import type { SourceRange } from './parser';

function formatFunctionCall(functionName: string) {
  return `${functionName}();`;
}

/**
 * O Monaco põe o cursor no início ao montar e ao trocar o texto. No fim, as
 * chamadas inseridas pelo painel continuam na ordem dos cliques.
 */
function moveCursorToEnd(instance: CodeEditorInstance) {
  const model = instance.getModel();
  if (model) instance.setPosition(model.getFullModelRange().getEndPosition());
}

export function EditorProvider({ children }: { children: ReactNode }) {
  const [code, setCode] = useState('');
  const [cursorLine, setCursorLine] = useState<number | null>(null);
  const [tracedRange, setTracedRange] = useState<SourceRange | null>(null);
  const editorRef = useRef<CodeEditorInstance | null>(null);

  const registerEditor = useCallback((instance: CodeEditorInstance | null) => {
    editorRef.current = instance;
    if (instance) moveCursorToEnd(instance);
  }, []);

  const insertFunctionCall = useCallback((functionName: string) => {
    const text = formatFunctionCall(functionName);
    const editor = editorRef.current;
    const selection = editor?.getSelection();

    if (!editor || !selection) {
      setCode((current) => current + text);
      return;
    }

    // A edição dispara o onChange do editor, que atualiza o estado `code`.
    // Os undo stops fazem o Ctrl+Z desfazer só esta inserção.
    editor.pushUndoStop();
    editor.executeEdits('functions-panel', [
      { range: selection, text, forceMoveMarkers: true },
    ]);
    editor.pushUndoStop();
    editor.focus();
  }, []);

  const replaceCode = useCallback((text: string) => {
    const editor = editorRef.current;
    const model = editor?.getModel();

    // O Monaco é a fonte do texto: trocar o modelo dispara o onChange, que
    // atualiza `code`. Sem editor montado, o estado vira o `defaultValue`.
    if (editor && model) {
      model.setValue(text);
      moveCursorToEnd(editor);
    } else {
      setCode(text);
    }
    setTracedRange(null);
  }, []);

  const value = useMemo(
    () => ({
      code,
      setCode,
      registerEditor,
      insertFunctionCall,
      replaceCode,
      cursorLine,
      setCursorLine,
      tracedRange,
      setTracedRange,
    }),
    [code, registerEditor, insertFunctionCall, replaceCode, cursorLine, tracedRange],
  );

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}
