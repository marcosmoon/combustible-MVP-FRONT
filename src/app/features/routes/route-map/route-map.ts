import {
  Component,
  ElementRef,
  effect,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { GoogleMapsLoader } from './google-maps-loader';

export interface MapPoint {
  readonly lat: number;
  readonly lng: number;
  readonly label: string;
  readonly title: string;
}

export type MapStation = Omit<MapPoint, 'label'>;

const DRIVE_MS = 12_000;
const MEXICO = { lat: 23.6, lng: -102.5 };
const COUNTRY_ZOOM = 5;
const POINT_ZOOM = 13;
/** Test map id of Google; advanced markers need one. */
const MAP_ID = 'DEMO_MAP_ID';

/** Map with the numbered places of a route and its line. */
@Component({
  selector: 'app-route-map',
  styleUrl: './route-map.scss',
  templateUrl: './route-map.html',
})
export class RouteMap {
  private readonly loader = inject(GoogleMapsLoader);
  private readonly canvas = viewChild<ElementRef<HTMLElement>>('canvas');

  /** Undefined while it is being read; null when it is not configured. */
  readonly browserKey = input<string | null | undefined>(undefined);
  readonly points = input<readonly MapPoint[]>([]);
  readonly stations = input<readonly MapStation[]>([]);
  /** Encoded lines, one per leg. */
  readonly lines = input<readonly string[]>([]);

  /** Encoded lines of other ways, drawn in gray and clickable. */
  readonly alternatives = input<readonly string[]>([]);
  readonly alternativeChosen = output<number>();

  protected readonly failed = signal(false);
  private readonly map = signal<google.maps.Map | null>(null);
  private starting = false;
  private readonly path = signal<google.maps.LatLng[]>([]);
  private car: google.maps.marker.AdvancedMarkerElement | null = null;
  private frame = 0;
  protected readonly canDrive = computed(() => this.path().length > 1);

  constructor() {
    effect(() => {
      const key = this.browserKey();
      const canvas = this.canvas();
      if (key && canvas && !this.starting) {
        this.starting = true;
        void this.start(key, canvas.nativeElement);
      }
    });
    effect((onCleanup) => {
      const map = this.map();
      if (!map) {
        return;
      }
      const drawn = this.draw(map, this.points(), this.lines());
      onCleanup(drawn);
    });
  }

  /** Moves the little car along the whole route. */
  protected drive(): void {
    const path = this.path();
    const car = this.car;
    if (!car || path.length < 2) {
      return;
    }
    cancelAnimationFrame(this.frame);
    let started: number | null = null;
    const step = (now: number) => {
      started ??= now;
      const progress = Math.min((now - started) / DRIVE_MS, 1) * (path.length - 1);
      const index = Math.min(Math.floor(progress), path.length - 2);
      car.position = google.maps.geometry.spherical.interpolate(
        path[index],
        path[index + 1],
        progress - index,
      );
      if (progress < path.length - 1) {
        this.frame = requestAnimationFrame(step);
      }
    };
    this.frame = requestAnimationFrame(step);
  }

  private icon(text: string, size: string): HTMLElement {
    const element = document.createElement('span');
    element.textContent = text;
    element.style.fontSize = size;
    return element;
  }

  private async start(key: string, element: HTMLElement): Promise<void> {
    try {
      await this.loader.load(key);
      this.map.set(
        new google.maps.Map(element, {
          center: MEXICO,
          zoom: COUNTRY_ZOOM,
          mapId: MAP_ID,
          mapTypeControl: true,
          streetViewControl: false,
        }),
      );
    } catch {
      this.failed.set(true);
    }
  }

  /** Draws and returns how to erase what was drawn. */
  private draw(
    map: google.maps.Map,
    points: readonly MapPoint[],
    lines: readonly string[],
  ): () => void {
    const bounds = new google.maps.LatLngBounds();
    const markers = points.map((point) => {
      bounds.extend(point);
      return new google.maps.marker.AdvancedMarkerElement({
        map,
        position: point,
        title: point.title,
        content: new google.maps.marker.PinElement({ glyphText: point.label }),
      });
    });
    const stationMarkers = this.stations().map(
      (station) =>
        new google.maps.marker.AdvancedMarkerElement({
          map,
          position: station,
          title: station.title,
          content: this.icon('⛽', '1.1rem'),
        }),
    );
    const route: google.maps.LatLng[] = [];
    const others = this.alternatives().flatMap((line, index) => {
      if (!line) {
        return [];
      }
      const polyline = new google.maps.Polyline({
        map,
        path: google.maps.geometry.encoding.decodePath(line),
        strokeColor: 'gray',
        strokeOpacity: 0.7,
        strokeWeight: 6,
      });
      polyline.addListener('click', () => this.alternativeChosen.emit(index));
      return [polyline];
    });
    const color = getComputedStyle(document.documentElement).getPropertyValue('--color-primary');
    const polylines = lines.map((line) => {
      const path = google.maps.geometry.encoding.decodePath(line);
      path.forEach((position) => bounds.extend(position));
      route.push(...path);
      return new google.maps.Polyline({
        map,
        path,
        strokeColor: color.trim(),
        strokeWeight: 5,
        zIndex: 2,
      });
    });

    this.path.set(route);
    this.car = route.length
      ? new google.maps.marker.AdvancedMarkerElement({
          map,
          position: route[0],
          title: 'Vehículo',
          zIndex: 1000,
          content: this.icon('🚗', '2rem'),
        })
      : null;
    const car = this.car;

    if (points.length === 1 && lines.length === 0) {
      map.setCenter(points[0]);
      map.setZoom(POINT_ZOOM);
    } else if (!bounds.isEmpty()) {
      map.fitBounds(bounds);
    }

    return () => {
      markers.forEach((marker) => (marker.map = null));
      polylines.forEach((polyline) => polyline.setMap(null));
      others.forEach((polyline) => polyline.setMap(null));
      stationMarkers.forEach((marker) => (marker.map = null));
      cancelAnimationFrame(this.frame);
      if (car) {
        car.map = null;
      }
    };
  }
}
