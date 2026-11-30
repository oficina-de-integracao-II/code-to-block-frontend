import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Toast, type ToastType } from '../../components/ui/Toast';
import { ToolbarLink } from '../../components/ui/ToolbarButton';
import { LogoutButton } from '../auth/LogoutButton';
import { useFunctions } from '../functions/FunctionsContext';
import {
  createFunction,
  deleteFunction,
  getFunction,
  updateFunction,
  type FunctionInput,
  type FunctionSummary,
} from '../functions/functionsApi';
import { FunctionForm } from './FunctionForm';
import { EMPTY_FUNCTION_FORM, toFormValues, type FunctionFormValues } from './functionForm';
import { FunctionList } from './FunctionList';

/**
 * Função aberta no formulário, ligada à busca que a trouxe (`id` e versão), e os
 * valores vindos do backend (`null` se a busca falhou).
 */
type Loaded = { key: string; id: number; values: FunctionFormValues | null };

type Feedback = { id: number; type: ToastType; message: string };

const DELETE_MESSAGE =
  'Isso não pode ser desfeito. Os projetos que usam essa função deixam de mostrar o bloco.';

/** Administração do catálogo de funções, só para o perfil ADMIN (RF19). */
export function AdminFunctionsPage() {
  const { reload } = useFunctions();
  // `null`: formulário de função nova.
  const [editingId, setEditingId] = useState<number | null>(null);
  // Muda para o formulário recomeçar com os valores salvos (depois de salvar ou cancelar).
  const [formVersion, setFormVersion] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [toDelete, setToDelete] = useState<FunctionSummary | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const feedbackId = useRef(0);
  const dismissFeedback = useCallback(() => setFeedback(null), []);
  const cancelDelete = useCallback(() => setToDelete(null), []);

  const requestKey = `${editingId}:${formVersion}`;

  // Os parâmetros só vêm nos detalhes da função (`GET /functions/{id}`). Busca de
  // novo depois de salvar ou cancelar, para o formulário recomeçar do que foi salvo.
  useEffect(() => {
    if (editingId === null) return;
    let active = true;

    getFunction(editingId)
      .then(({ data }) => {
        if (active) setLoaded({ key: requestKey, id: editingId, values: toFormValues(data) });
      })
      .catch(() => {
        if (active) setLoaded({ key: requestKey, id: editingId, values: null });
      });

    return () => {
      active = false;
    };
  }, [editingId, requestKey]);

  const current = loaded?.key === requestKey ? loaded : null;

  function showFeedback(type: ToastType, message: string) {
    feedbackId.current += 1;
    setFeedback({ id: feedbackId.current, type, message });
  }

  function edit(id: number | null) {
    setEditingId(id);
    setFormVersion((version) => version + 1);
  }

  async function save(input: FunctionInput) {
    // Os erros sobem para o formulário, que os mostra nos campos.
    const { data } =
      editingId === null ? await createFunction(input) : await updateFunction(editingId, input);

    reload();
    edit(data.id);
    showFeedback('sucesso', 'Pronto! Função salva.');
  }

  async function confirmDelete(fn: FunctionSummary) {
    setIsDeleting(true);

    try {
      await deleteFunction(fn.id);
      reload();
      if (fn.id === editingId) edit(null);
      showFeedback('sucesso', 'Função apagada.');
    } catch {
      showFeedback('erro', 'Não deu para apagar a função. Tente de novo.');
    } finally {
      setIsDeleting(false);
      setToDelete(null);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6 text-gray-900">
      <header
        className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200
                   pb-4"
      >
        <div className="flex min-w-0 flex-[1_1_12rem] items-center gap-4">
          <h1 className="shrink-0 text-2xl font-bold">Code to Blocks</h1>
          <p className="truncate font-heading text-lg font-bold text-ink">
            Administração de funções
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <ToolbarLink to="/app">Área de trabalho</ToolbarLink>
          <LogoutButton />
        </div>
      </header>

      <div className="mt-6 grid grid-cols-1 items-start gap-4 lg:grid-cols-[560px_minmax(0,1fr)]">
        <FunctionList
          selectedId={editingId}
          onNew={() => edit(null)}
          onEdit={(fn) => edit(fn.id)}
          onDelete={setToDelete}
        />

        {editingId === null && (
          <FunctionForm
            key={`nova-${formVersion}`}
            title="Nova função"
            initialValues={EMPTY_FUNCTION_FORM}
            onSave={save}
            onCancel={() => edit(null)}
          />
        )}

        {editingId !== null && !current && (
          <p className="bg-surface px-10 py-8 text-ink-muted">Carregando função...</p>
        )}

        {current && !current.values && (
          <p role="alert" className="bg-surface px-10 py-8 text-danger-text">
            Não deu para carregar a função. Escolha outra ou tente de novo.
          </p>
        )}

        {current?.values && (
          <FunctionForm
            key={`${current.id}-${formVersion}`}
            title={`Editar função: ${current.values.nome}`}
            initialValues={current.values}
            onSave={save}
            onCancel={() => edit(current.id)}
          />
        )}
      </div>

      {toDelete && (
        <ConfirmDialog
          title={`Apagar "${toDelete.nome}"?`}
          message={DELETE_MESSAGE}
          cancelLabel="Voltar"
          confirmLabel="Apagar"
          isBusy={isDeleting}
          onCancel={cancelDelete}
          onConfirm={() => confirmDelete(toDelete)}
        />
      )}

      {feedback && (
        <Toast
          key={feedback.id}
          type={feedback.type}
          message={feedback.message}
          onDismiss={dismissFeedback}
        />
      )}
    </main>
  );
}
