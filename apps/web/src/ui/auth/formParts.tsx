import { useId, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";

type Submission = { readonly status: "idle" | "loading" } | { readonly status: "error" | "success"; readonly message: string };

/**
 * The state of one form submission. `handle(work)` gives the form's submit handler: it shows the
 * loading state, then the error thrown by `work`, or the success message it returns.
 */
export function useSubmission() {
  const [state, setState] = useState<Submission>({ status: "idle" });
  const handle = (work: () => Promise<string | void>) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState({ status: "loading" });
    work()
      .then((message) => setState(message ? { status: "success", message } : { status: "idle" }))
      .catch((err: unknown) => setState({ status: "error", message: err instanceof Error ? err.message : "Errore sconosciuto" }));
  };
  return { state, loading: state.status === "loading", handle };
}

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "onChange"> {
  /** Read by screen readers; the placeholder is the visible label. */
  readonly label: string;
  readonly onValue: (value: string) => void;
  /** Shown above the input, for example the security question being answered. */
  readonly hint?: ReactNode;
}

export function Field({ label, onValue, hint, ...input }: FieldProps) {
  const id = useId();
  return (
    <div className="input-group active">
      {hint}
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <input id={id} {...input} onChange={(e) => onValue(e.target.value)} />
    </div>
  );
}

/** The error or success line under the fields. */
export function Feedback({ state }: { readonly state: Submission }) {
  if (state.status === "error")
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
