import type { editor, Position } from 'monaco-editor';
import { useEffect } from 'react';
import { useFunctions } from '../functions/FunctionsContext';
import type { MountedEditor } from './EditorContext';
import { findSuggestionTarget, suggestFunctions } from './suggestFunctions';

/**
 * Sugere as funções do catálogo enquanto o usuário digita, fora de comentários.
 * Aceitar uma sugestão troca o nome inteiro sob o cursor por `Nome();`, sem
 * repetir os parênteses que já estiverem no código nem apagar o comando seguinte.
 */
export function useFunctionSuggestions(mounted: MountedEditor | null) {
  const { functions, functionsByName } = useFunctions();

  useEffect(() => {
    if (!mounted) return;

    const { monaco } = mounted;
    const provider = monaco.languages.registerCompletionItemProvider('plaintext', {
      provideCompletionItems(model: editor.ITextModel, { lineNumber, column }: Position) {
        // Desde o início do código: um comentário `/* */` pode começar em outra linha.
        const textBeforeCursor = model.getValueInRange({
          startLineNumber: 1,
          startColumn: 1,
          endLineNumber: lineNumber,
          endColumn: column,
        });
        const restOfLine = model.getLineContent(lineNumber).slice(column - 1);
        const target = findSuggestionTarget(textBeforeCursor, restOfLine, (name) =>
          functionsByName.has(name),
        );

        if (!target) return { suggestions: [] };

        const range = {
          startLineNumber: lineNumber,
          endLineNumber: lineNumber,
          startColumn: column - target.before.length,
          endColumn: column + target.after.length,
        };

        const suggestions = suggestFunctions(functions, target.before, target).map(
          (fn, index) => ({
            // A descrição vai no rótulo para aparecer sempre, como no protótipo.
            label: { label: fn.name, description: fn.description },
            kind: monaco.languages.CompletionItemKind.Function,
            insertText: fn.insertText,
            range,
            // Mantém a ordem do catálogo; sem isso o Monaco ordena pelo nome.
            sortText: String(index).padStart(4, '0'),
          }),
        );

        // `incomplete` faz o Monaco pedir a lista de novo a cada tecla. Sem isso,
        // ele refiltra sozinho por aproximação: `VD` mostraria `VireDireita`.
        return { suggestions, incomplete: true };
      },
    });

    // Com o catálogo atualizado, o provedor antigo sai e entra um novo.
    return () => provider.dispose();
  }, [mounted, functions, functionsByName]);
}
