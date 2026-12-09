import { HttpErrorResponse } from '@angular/common/http';
import { toSaveError } from './save-error';

const http = (status: number, error: unknown) => new HttpErrorResponse({ status, error });

describe('toSaveError', () => {
  it('uses the default message for non-HTTP errors', () => {
    expect(toSaveError(new Error('boom'), ['plate'], 'Falló.')).toEqual({
      fieldErrors: {},
      message: 'Falló.',
    });
  });

  it('keeps the field errors of the form and hides the generic message', () => {
    const result = toSaveError(
      http(400, { errors: { plate: ['Obligatoria.'] } }),
      ['plate'],
      'Falló.',
    );
    expect(result).toEqual({ fieldErrors: { plate: ['Obligatoria.'] }, message: null });
  });

  it('moves errors of fields not in the form to the generic message', () => {
    const result = toSaveError(http(400, { errors: { other: ['Mal.'] } }), ['plate'], 'Falló.');
    expect(result).toEqual({ fieldErrors: {}, message: 'Mal.' });
  });

  it('prefers the ProblemDetails detail', () => {
    const result = toSaveError(http(409, { detail: 'Duplicado.' }), ['plate'], 'Falló.');
    expect(result.message).toBe('Duplicado.');
  });

  it('falls back to the default message without details', () => {
    expect(toSaveError(http(500, null), ['plate'], 'Falló.').message).toBe('Falló.');
  });
});
