import { Injectable } from '@angular/core';

const CALLBACK = '__combustibleMapsReady';

/** Adds the Google Maps script once, the first time a map is shown. */
@Injectable({ providedIn: 'root' })
export class GoogleMapsLoader {
  private loading: Promise<void> | null = null;

  load(key: string): Promise<void> {
    this.loading ??= new Promise<void>((resolve, reject) => {
      const host = window as unknown as Record<string, () => void>;
      host[CALLBACK] = () => resolve();
      const script = document.createElement('script');
      const params = new URLSearchParams({
        key,
        loading: 'async',
        callback: CALLBACK,
        libraries: 'marker,geometry',
        language: 'es',
        region: 'MX',
      });
      script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
      script.onerror = () => {
        this.loading = null;
        script.remove();
        reject(new Error('Google Maps could not load.'));
      };
      document.head.append(script);
    });
    return this.loading;
  }
}
