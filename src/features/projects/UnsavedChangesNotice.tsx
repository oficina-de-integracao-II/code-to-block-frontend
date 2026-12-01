import { useProject } from './ProjectContext';

/** Faixa abaixo da barra superior, como no protótipo (frame "S03 Nao salvo"). */
export function UnsavedChangesNotice() {
  const { hasUnsavedChanges } = useProject();

  return (
    // Sempre presente, para o leitor de tela anunciar quando o aviso aparece.
    <div role="status">
      {hasUnsavedChanges && (
        <p className="mt-4 bg-soft-warn px-6 py-2 text-sm text-warn-text">
          Você mudou coisas e ainda não guardou.
        </p>
      )}
    </div>
  );
}
