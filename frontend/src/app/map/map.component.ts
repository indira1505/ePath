import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, output } from '@angular/core';
import esriConfig from '@arcgis/core/config';
import Graphic from '@arcgis/core/Graphic';
import ArcGISMap from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Point from '@arcgis/core/geometry/Point';
import PopupTemplate from '@arcgis/core/PopupTemplate';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import Search from '@arcgis/core/widgets/Search';
import Home from '@arcgis/core/widgets/Home';
import Locate from '@arcgis/core/widgets/Locate';
import BasemapToggle from '@arcgis/core/widgets/BasemapToggle';
import ScaleBar from '@arcgis/core/widgets/ScaleBar';
import { environment } from '../../environments/environment';
import { Station, StationsService } from '../services/stations.service';

// Center of Romania, [lon, lat].
const ROMANIA_CENTER: [number, number] = [25.0, 45.9];
const ROMANIA_ZOOM = 7;
// Radius (km) large enough to cover the whole country around the center.
const ROMANIA_RADIUS_KM = 450;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

@Component({
  selector: 'app-map',
  template: `<div #mapDiv class="map"></div>`,
  styles: `
    :host { display: block; position: relative; height: 100%; }
    .map { height: 100%; width: 100%; }
  `,
})
export class MapComponent implements OnInit, OnDestroy {
  @ViewChild('mapDiv', { static: true }) private mapDiv!: ElementRef<HTMLDivElement>;
  private readonly stationsService = inject(StationsService);
  private view?: MapView;
  /** Human-readable loading status, shown by the parent page. */
  readonly statusChange = output<string>();

  ngOnInit(): void {
    esriConfig.apiKey = environment.arcgisApiKey;
    // Static ArcGIS assets are copied to /assets by angular.json.
    esriConfig.assetsPath = '/assets';

    const layer = new GraphicsLayer({ title: 'Charging stations' });
    const view = new MapView({
      container: this.mapDiv.nativeElement,
      map: new ArcGISMap({ basemap: 'arcgis/streets', layers: [layer] }),
      center: ROMANIA_CENTER,
      zoom: ROMANIA_ZOOM,
    });
    this.view = view;
    this.addNavigationWidgets(view);

    this.statusChange.emit('Loading stations…');
    this.stationsService
      .getStations(ROMANIA_CENTER[0], ROMANIA_CENTER[1], ROMANIA_RADIUS_KM)
      .subscribe({
        next: ({ count, stations }) => {
          layer.addMany(stations.map((s) => this.toGraphic(s)));
          this.statusChange.emit(`${count} charging stations in Romania`);
        },
        error: () => this.statusChange.emit('Could not load stations (is the backend running?)'),
      });
  }

  ngOnDestroy(): void {
    this.view?.destroy();
  }

  // Interactive navigation: place search, home extent, my location,
  // basemap switch (streets / satellite) and a scale bar.
  private addNavigationWidgets(view: MapView): void {
    view.ui.add(new Search({ view, popupEnabled: false }), 'top-right');
    // Home returns to the view's initial viewpoint (Romania).
    view.ui.add(new Home({ view }), 'top-left');
    view.ui.add(new Locate({ view }), 'top-left');
    view.ui.add(new BasemapToggle({ view, nextBasemap: 'arcgis/imagery' }), 'bottom-right');
    view.ui.add(new ScaleBar({ view, unit: 'metric' }), 'bottom-left');
  }

  private toGraphic(s: Station): Graphic {
    const connectors = (s.connectors ?? [])
      .map((c) => `${escapeHtml(c.type?.trim() ?? 'Unknown')} × ${c.quantity}${c.power_kw ? ` (${c.power_kw} kW)` : ''}`)
      .join('<br>');

    return new Graphic({
      geometry: new Point({ longitude: s.lon, latitude: s.lat }),
      symbol: new SimpleMarkerSymbol({
        color: (s.max_power_kw ?? 0) >= 50 ? '#d9480f' : '#1c7ed6',
        size: 7,
        outline: { color: 'white', width: 1 },
      }),
      attributes: { name: s.name ?? 'Charging station' },
      popupTemplate: new PopupTemplate({
        title: escapeHtml(s.name ?? 'Charging station'),
        content:
          `<b>Max power:</b> ${s.max_power_kw ?? 'n/a'} kW<br>` +
          `<b>Connectors:</b><br>${connectors || 'n/a'}` +
          (s.operator ? `<br><b>Operator:</b> ${escapeHtml(s.operator)}` : '') +
          (s.address ? `<br><b>Address:</b> ${escapeHtml(s.address)}` : ''),
      }),
    });
  }
}
