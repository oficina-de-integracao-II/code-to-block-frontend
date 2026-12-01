import Editor, { type OnMount } from '@monaco-editor/react';
import { useEffect, useMemo, useState } from 'react';
import './monacoSetup';
import { useEditor, type MountedEditor } from './EditorContext';
import { EDITOR_THEME_NAME } from './editorTheme';
import { useErrorMarkers } from './useErrorMarkers';
import { useFunctionSuggestions } from './useFunctionSuggestions';
import { useLineTracing } from './useLineTracing';

const EDITOR_OPTIONS = {
  fontFamily: "'JetBrains Mono', monospace",
  fontSize: 18,
  lineHeight: 28,
  padding: { top: 20, bottom: 20 },
  placeholder: '// Digite uma função, por exemplo: Andar();',
  minimap: { enabled: false },
  folding: false,
  glyphMargin: false,
  lineNumbersMinChars: 1,
  overviewRulerLanes: 0,
  renderLineHighlight: 'none' as const,
  scrollBeyondLastLine: false,
  automaticLayout: true,
  // Sugestões só do catálogo de funções (useFunctionSuggestions), não de palavras soltas.
  wordBasedSuggestions: 'off' as const,
  // Lista de sugestões do protótipo: sem ícones, nome e descrição em duas linhas.
  suggest: { showIcons: false },
  suggestFontSize: 16,
  suggestLineHeight: 57,
  // Mensagem de erro abaixo do comando, como no protótipo.
  hover: { above: false },
  ariaLabel: 'Editor de código',
};

export function CodeEditor() {
  const { code, setCode, registerEditor } = useEditor();
  const [mounted, setMounted] = useState<MountedEditor | null>(null);

  const handleMount: OnMount = (instance, monaco) => {
    registerEditor(instance);
    setMounted({ editor: instance, monaco });
  };

  useErrorMarkers(mounted, code);
  useFunctionSuggestions(mounted);
  useLineTracing(mounted);

  useEffect(() => () => registerEditor(null), [registerEditor]);

  // Como no protótipo, o editor vazio mostra só o placeholder, sem numeração.
  const isEmpty = code === '';
  const options = useMemo(
    () => ({
      ...EDITOR_OPTIONS,
      lineNumbers: isEmpty ? ('off' as const) : ('on' as const),
      // Espaço entre número e código equivalente a "1  Andar();" no protótipo.
      lineDecorationsWidth: isEmpty ? 0 : 22,
    }),
    [isEmpty],
  );

  return (
    // Recuo de 20px à esquerda, como no protótipo (o Monaco não tem padding lateral).
    <div className="h-full pl-5">
      {/* O Monaco é a fonte do texto (defaultValue) e o estado acompanha via onChange.
          Usar `value` controlado faz o editor perder teclas em digitação rápida. */}
      <Editor
        defaultValue={code}
        onChange={(value) => setCode(value ?? '')}
        onMount={handleMount}
        language="plaintext"
        theme={EDITOR_THEME_NAME}
        options={options}
        loading={<p className="py-5 text-sm text-editor-gutter">Carregando editor...</p>}
      />
    </div>
  );
}
