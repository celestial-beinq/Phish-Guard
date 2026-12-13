import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { ApiErrorResponse } from '../models/prediction.model';

/**
 * Normalizes HTTP and network errors into actionable user messages (FR7, NFR reliability).
 */
export const apiErrorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const body = error.error as Partial<ApiErrorResponse> | null;

        const hasServerMessage =
          !!body && typeof body.error === 'string' && body.error.trim().length > 0;

        // Status 0: the browser could not connect. A 5xx with no JSON error body comes from the
        // dev-server proxy (or a gateway) when Flask is not running: Flask's own errors always
        // carry an `error` field.
        if (error.status === 0 || (error.status >= 500 && !hasServerMessage)) {
          return throwError(
            () =>
              new Error(
                'Unable to reach the PhishGuard API. Make sure the backend server is running on port 5000, then try again.',
              ),
          );
        }

        const serverMessage = hasServerMessage
          ? body!.error!
          : `Request failed with status ${error.status}.`;

        return throwError(() => new Error(serverMessage));
      }

      return throwError(
        () => new Error('An unexpected error occurred while processing your request.'),
      );
    }),
  );
