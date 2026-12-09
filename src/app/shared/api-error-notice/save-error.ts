import { HttpErrorResponse } from '@angular/common/http';
import { ApiValidationProblem } from './api-validation-problem';

export interface SaveError {
  /** Validation messages of the form fields in `fields`, keyed by field name. */
  readonly fieldErrors: Record<string, string[]>;
  /** Message for the notice at the top of the form, or null when the fields explain everything. */
  readonly message: string | null;
}

/** Maps a failed save to field errors plus a generic message (ProblemDetails `detail` first). */
export function toSaveError(
  error: unknown,
  fields: readonly string[],
  defaultMessage: string,
): SaveError {
  if (!(error instanceof HttpErrorResponse)) {
    return { fieldErrors: {}, message: defaultMessage };
  }
  const problem = (error.error ?? {}) as ApiValidationProblem;
  const all = error.status === 400 ? (problem.errors ?? {}) : {};
  const fieldErrors = Object.fromEntries(
    Object.entries(all).filter(([key]) => fields.includes(key)),
  );
  const unmapped = Object.entries(all)
    .filter(([key]) => !fields.includes(key))
    .flatMap(([, messages]) => messages);
  const generic = problem.detail ?? (unmapped.length > 0 ? unmapped.join(' ') : null);
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;
  return { fieldErrors, message: generic ?? (hasFieldErrors ? null : defaultMessage) };
}
