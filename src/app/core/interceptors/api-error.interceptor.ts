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

        if (error.status === 0) {
          return throwError(
            () =>
              new Error(
                'Unable to reach the Flask prediction API. Ensure the backend server is running on port 5000.',
              ),
          );
        }

        const serverMessage =
          body && typeof body.error === 'string' && body.error.trim().length > 0
            ? body.error
            : `Request failed with status ${error.status}.`;

        return throwError(() => new Error(serverMessage));
      }

      return throwError(
        () => new Error('An unexpected error occurred while processing your request.'),
      );
    }),
  );
