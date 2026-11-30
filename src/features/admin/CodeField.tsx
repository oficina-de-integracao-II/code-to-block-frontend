import { useId, type TextareaHTMLAttributes } from 'react';

const variants = {
  // "bloco-codigo-admin" do protótipo: o mesmo fundo do editor.
  codigo: 'bg-editor-bg text-[15px] text-code-text',
  // "bloco-json" do protótipo.
  json: 'border border-[#d9deeb] bg-[#f5f7fc] text-sm text-[#1f2945]',
};

type CodeFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  variant: keyof typeof variants;
  error?: string;
};

/** Área de código com rótulo, no estilo das seções do formulário do protótipo. */
export function CodeField({ label, variant, error, ...props }: CodeFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex w-full flex-col gap-5">
      <label
        htmlFor={id}
        className={`text-[13px] font-extrabold uppercase tracking-[1px]
          ${error ? 'text-danger-text' : 'text-ink-muted'}`}
      >
        {label}
      </label>
      <div className="flex flex-col gap-1.5">
        <textarea
          id={id}
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`w-full resize-y rounded-16 p-4 font-code outline-none
            ${variants[variant]} ${error ? 'ring-[3px] ring-danger-text' : ''}`}
          {...props}
        />
        {error && (
          <p id={errorId} role="alert" className="text-sm text-danger-text">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
