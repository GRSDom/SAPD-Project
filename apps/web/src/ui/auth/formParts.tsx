import { useId, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";

/** A problem with one field, shown under that field instead of under the form. */
export class FieldError extends Error {
  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
  }
}

type Submission =
  | { readonly status: "idle" | "loading" }
  | { readonly status: "error"; readonly message: string; readonly field?: string }
  | { readonly status: "success"; readonly message: string };

/**
 * The state of one form submission. `handle(work)` gives the form's submit handler: it shows the
 * loading state, then the error thrown by `work` (under a field when it is a FieldError), or the
 * success message it returns.
 */
export function useSubmission() {
  const [state, setState] = useState<Submission>({ status: "idle" });
  const handle = (work: () => Promise<string | void>) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState({ status: "loading" });
    work()
      .then((message) => setState(message ? { status: "success", message } : { status: "idle" }))
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "Si è verificato un errore. Riprova.";
        setState(err instanceof FieldError ? { status: "error", message, field: err.field } : { status: "error", message });
      });
  };
  /** The error to show under `field`, if the last submission failed there. */
  const errorFor = (field: string) => (state.status === "error" && state.field === field ? state.message : undefined);
  return { state, loading: state.status === "loading", handle, errorFor };
}

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "onChange"> {
  /** The visible label of the field. */
  readonly label: string;
  readonly onValue: (value: string) => void;
  /** Shown between the label and the input, for example a note about the field. */
  readonly hint?: ReactNode;
  /** Shown under the input all the time, for example the password rule (a placeholder would vanish while typing). */
  readonly help?: string;
  /** The problem with this field, from the last submission. */
  readonly error?: string | undefined;
}

export function Field({ label, onValue, hint, help, error, ...input }: FieldProps) {
  const id = useId();
  const described = [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="input-group active">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {hint}
      <input id={id} {...input} aria-invalid={error ? true : undefined} aria-describedby={described} onChange={(e) => onValue(e.target.value)} />
      {help && (
        <p className="field-help" id={`${id}-help`}>
          {help}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** The error or success line under the fields, for what is not about one field. */
export function Feedback({ state }: { readonly state: Submission }) {
  if (state.status === "error" && !state.field)
    return (
      <p className="auth-error" role="alert">
        {state.message}
      </p>
    );
  if (state.status === "success")
    return (
      <p className="auth-success" role="status">
        {state.message}
      </p>
    );
  return null;
}

export function SubmitButton({ loading, children }: { readonly loading: boolean; readonly children: ReactNode }) {
  return (
    <button type="submit" className="btn-submit" disabled={loading}>
      {loading ? "Attendere…" : children}
    </button>
  );
}
