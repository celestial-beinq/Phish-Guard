import { inject, Injectable, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { PhishingApiService } from './phishing-api.service';

export type ApiConnectionStatus = 'checking' | 'online' | 'offline';

@Injectable({ providedIn: 'root' })
export class BackendStatusService {
  private readonly api = inject(PhishingApiService);

  readonly status = signal<ApiConnectionStatus>('checking');
  readonly modelLoaded = signal<boolean>(false);

  refresh(): void {
    this.status.set('checking');
    this.api
      .getHealth()
      .pipe(catchError(() => of(null)))
      .subscribe((res) => {
        if (res && res.status === 'ok') {
          this.status.set('online');
          this.modelLoaded.set(res.modelLoaded);
        } else {
          this.status.set('offline');
          this.modelLoaded.set(false);
        }
      });
  }
}
