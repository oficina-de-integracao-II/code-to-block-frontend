import { lazy, Suspense, useMemo, useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { useToast } from '../../components/ui/ToastContext';
import { BlocksErrorBoundary } from '../blocks/BlocksErrorBoundary';
import { FUNCTION_NAME_MAX_LENGTH, type FunctionInput } from '../functions/functionsApi';
import { CodeField } from './CodeField';
import {
  apiFieldErrors,
  isApiRejection,
  parseBlockDefinition,
  toFunctionInput,
  type FieldErrors,
  type FunctionField,
  type FunctionFormValues,
} from './functionFormValues';

// A prévia usa o Blockly, que é pesado: carregado só quando o formulário aparece.
const BlockPreview = lazy(() =>
  import('../blocks/BlockPreview').then((module) => ({ default: module.BlockPreview })),
);

type FunctionFormProps = {
  title: string;
  initialValues: FunctionFormValues;
  onSave: (input: FunctionInput) => Promise<void>;
  onCancel: () => void;
};

/** Formulário de criar ou editar uma função (frame "S07 Admin funcoes"). */
export function FunctionForm({ title, initialValues, onSave, onCancel }: FunctionFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();
  const definition = useMemo(
    () => parseBlockDefinition(values.blocoDefinicao),
    [values.blocoDefinicao],
  );

  function change(field: FunctionField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    // O erro do campo some quando ele é corrigido.
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGeneralError(null);

    const { input, errors: jsonErrors } = toFunctionInput(values);
    if (!input) {
      setErrors(jsonErrors);
      return;
    }

    setIsSaving(true);
    try {
      await onSave(input);
    } catch (error) {
      // Erros de um campo ficam nele, e a recusa sem campo fica no formulário;
      // os de rede e de servidor viram um toast.
      const { fields, general } = apiFieldErrors(error);
      setErrors(fields);
      if (general && isApiRejection(error)) setGeneralError(general);
      else if (general) showToast('erro', general);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section aria-label={title} className="flex min-w-0 flex-col bg-surface px-10 py-8">
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        <h2 className="font-heading text-[22px] font-bold break-words text-ink">{title}</h2>

        <TextField
          label="Nome"
          value={values.nome}
          maxLength={FUNCTION_NAME_MAX_LENGTH}
          error={errors.nome}
          onChange={(event) => change('nome', event.target.value)}
        />
        <TextField
          label="Descrição"
          value={values.descricao}
          error={errors.descricao}
          onChange={(event) => change('descricao', event.target.value)}
        />
        <TextField
          label="Parâmetros (JSON, opcional)"
          value={values.parametros}
          error={errors.parametros}
          onChange={(event) => change('parametros', event.target.value)}
        />

        <CodeField
          label="Código Arduino"
          variant="codigo"
          rows={5}
          value={values.codigoArduino}
          error={errors.codigoArduino}
          onChange={(event) => change('codigoArduino', event.target.value)}
        />
        <CodeField
          label="Definição do bloco (JSON Blockly)"
          variant="json"
          rows={8}
          value={values.blocoDefinicao}
          error={errors.blocoDefinicao}
          onChange={(event) => change('blocoDefinicao', event.target.value)}
        />

        <section aria-label="Pré-visualização do bloco" className="flex flex-col gap-5">
          <h3 className="text-[13px] font-extrabold uppercase tracking-[1px] text-ink-muted">
            Pré-visualização do bloco
          </h3>
          <div className="rounded-16 bg-[#f0f5ff] p-5">
            {definition ? (
              <BlocksErrorBoundary>
                <Suspense fallback={<p className="text-sm text-ink-muted">Carregando bloco...</p>}>
                  <BlockPreview definition={definition} />
                </Suspense>
              </BlocksErrorBoundary>
            ) : (
              <p className="text-sm text-ink-muted">
                Corrija o JSON da definição para ver o bloco.
              </p>
            )}
          </div>
        </section>

        {generalError && (
          <p role="alert" className="text-sm text-danger-text">
            {generalError}
          </p>
        )}

        {/* Os botões têm a largura do texto, como no protótipo. */}
        <div className="flex justify-end gap-3">
          <div>
            <Button type="button" styleVariant="secundario" disabled={isSaving} onClick={onCancel}>
              Cancelar
            </Button>
          </div>
          <div>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Salvando…' : 'Salvar função'}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}
