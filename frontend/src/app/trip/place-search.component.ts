import { Component, ElementRef, OnDestroy, OnInit, ViewChild, input, output } from '@angular/core';
import Point from '@arcgis/core/geometry/Point';
import Search from '@arcgis/core/widgets/Search';
import { TripPlace } from './trip';

/**
 * A place input with address suggestions (ArcGIS World Geocoding Service),
 * used for the trip origin and destination. Emits null when cleared.
 */
@Component({
  selector: 'app-place-search',
  template: `
    <span class="label">{{ label() }}</span>
    <div #searchDiv></div>
  `,
  styles: `
    :host { display: block; margin-bottom: 10px; }
    .label { display: block; margin-bottom: 4px; font-weight: 600; font-size: 13px; }
  `,
})
export class PlaceSearchComponent implements OnInit, OnDestroy {
  @ViewChild('searchDiv', { static: true }) private searchDiv!: ElementRef<HTMLDivElement>;
  private search?: Search;

  readonly label = input('');
  readonly placeholder = input('City or address');
  readonly placeChange = output<TripPlace | null>();

  ngOnInit(): void {
    const search = new Search({
      container: this.searchDiv.nativeElement,
      includeDefaultSources: true,
      popupEnabled: false,
      resultGraphicEnabled: false,
      locationEnabled: false,
      allPlaceholder: this.placeholder(),
    });
    search.on('select-result', ({ result }) => {
      const point = result.feature.geometry as Point | null;
      if (point?.longitude == null || point.latitude == null) return;
      this.placeChange.emit({ name: result.name, lon: point.longitude, lat: point.latitude });
    });
    search.on('search-clear', () => this.placeChange.emit(null));
    this.search = search;
  }

  ngOnDestroy(): void {
    this.search?.destroy();
  }
}
