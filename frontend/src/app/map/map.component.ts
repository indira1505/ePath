import { Component, ElementRef, OnDestroy, OnInit, ViewChild, effect, input, output } from '@angular/core';
import ArcGISMap from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import Legend from '@arcgis/core/widgets/Legend';
import WFSLayer from '@arcgis/core/layers/WFSLayer';
import PopupTemplate from '@arcgis/core/PopupTemplate';
import ClassBreaksRenderer from '@arcgis/core/renderers/ClassBreaksRenderer';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import Graphic from '@arcgis/core/Graphic';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Point from '@arcgis/core/geometry/Point';
import SimpleLineSymbol from '@arcgis/core/symbols/SimpleLineSymbol';
import Search from '@arcgis/core/widgets/Search';
import Home from '@arcgis/core/widgets/Home';
import Locate from '@arcgis/core/widgets/Locate';
import BasemapToggle from '@arcgis/core/widgets/BasemapToggle';
import ScaleBar from '@arcgis/core/widgets/ScaleBar';
import { environment } from '../../environments/environment';
import { NO_FILTERS, StationFilters, toWhereClause } from './station-filters';
import { PlannedRoute, TripPlace } from '../trip/trip';

// Center of Romania, [lon, lat].
const ROMANIA_CENTER: [number, number] = [25.0, 45.9];
const ROMANIA_ZOOM = 7;
const FAST_CHARGER_KW = 50;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function marker(color: string): SimpleMarkerSymbol {
  return new SimpleMarkerSymbol({ color, size: 7, outline: { color: 'white', width: 1 } });
}

interface ConnectorInfo {
  type?: string;
  quantity?: number;
  power_kw?: number;
}

// connectors is a jsonb column: the WFS returns it as a JSON string.
function parseConnectors(raw: unknown): ConnectorInfo[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== 'string' || !raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function popupContent({ graphic }: { graphic: Graphic }): string {
  const a = graphic.attributes;
  const connectors = parseConnectors(a['connectors'])
    .map((c) => `${escapeHtml(c.type?.trim() ?? 'Unknown')} × ${c.quantity ?? 1}${c.power_kw ? ` (${c.power_kw} kW)` : ''}`)
    .join('<br>');
  return (
    `<b>Max power:</b> ${a['max_power_kw'] ?? 'n/a'} kW<br>` +
    `<b>Connectors:</b><br>${connectors || 'n/a'}` +
    (a['operator'] ? `<br><b>Operator:</b> ${escapeHtml(String(a['operator']))}` : '') +
    (a['address'] ? `<br><b>Address:</b> ${escapeHtml(String(a['address']))}` : '')
  );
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
  private view?: MapView;
  private layer?: WFSLayer;
  /** Number of stations without any filter (counted on first load). */
  private totalCount?: number;
  /** Human-readable loading status, shown by the parent page. */
  readonly statusChange = output<string>();
  /** Station filters from the side panel. */
  readonly filters = input<StationFilters>(NO_FILTERS);
  /** Route planned in the side panel; null = no route on the map. */
  readonly route = input<PlannedRoute | null>(null);
  /** The planned route and its start / end markers (client-side graphics). */
  private readonly routeLayer = new GraphicsLayer({ title: 'Planned route', listMode: 'hide' });

  constructor() {
    // Re-filter the layer whenever the panel's filters change.
    effect(() => {
      const where = toWhereClause(this.filters());
      if (this.layer) this.layer.definitionExpression = where || null;
    });
    // Redraw the route whenever the planner returns a new one.
    effect(() => this.drawRoute(this.route()));
  }

  private drawRoute(route: PlannedRoute | null): void {
    this.routeLayer.removeAll();
    if (!route) return;

    const place = (p: TripPlace, color: string, title: string) =>
      new Graphic({
        geometry: new Point({ longitude: p.lon, latitude: p.lat }),
        symbol: new SimpleMarkerSymbol({ color, size: 14, outline: { color: 'white', width: 2 } }),
        attributes: { name: p.name },
        popupTemplate: new PopupTemplate({ title, content: escapeHtml(p.name) }),
      });

    this.routeLayer.addMany([
      new Graphic({
        geometry: route.geometry,
        symbol: new SimpleLineSymbol({ color: [47, 158, 68, 0.85], width: 5, cap: 'round', join: 'round' }),
      }),
      place(route.origin, '#2f9e44', 'Start'),
      place(route.destination, '#10233d', 'Destination'),
    ]);
    const extent = route.geometry.extent;
    if (extent) this.view?.when(() => this.view?.goTo(extent.expand(1.3)));
  }

  ngOnInit(): void {
    // Charging stations come straight from the GeoServer WFS (PostGIS table charging_stations).
    const layer = new WFSLayer({
      url: environment.geoserverUrl,
      name: 'epath:charging_stations',
      title: 'Charging stations',
      maxRecordCount: 10000,
      renderer: new ClassBreaksRenderer({
        field: 'max_power_kw',
        defaultSymbol: marker('#1c7ed6'),
        defaultLabel: `Below ${FAST_CHARGER_KW} kW`,
        classBreakInfos: [
          {
            minValue: FAST_CHARGER_KW,
            maxValue: 1_000_000,
            symbol: marker('#d9480f'),
            label: `${FAST_CHARGER_KW} kW and above`,
          },
        ],
      }),
      popupTemplate: new PopupTemplate({ title: '{name}', content: popupContent }),
      definitionExpression: toWhereClause(this.filters()) || null,
    });
    this.layer = layer;

    const view = new MapView({
      container: this.mapDiv.nativeElement,
      // The route layer is under the stations, so stations stay clickable.
      map: new ArcGISMap({ basemap: 'arcgis/streets', layers: [this.routeLayer, layer] }),
      center: ROMANIA_CENTER,
      zoom: ROMANIA_ZOOM,
    });
    this.view = view;
    this.addNavigationWidgets(view);
    view.ui.add(new Legend({ view }), 'bottom-right');

    this.statusChange.emit('Loading stations…');
    layer
      .load()
      .then(() => view.whenLayerView(layer))
      .then((layerView) => {
        // Layer views are ready once their data finished loading.
        layerView.watch('updating', async (updating: boolean) => {
          if (updating) return;
          const count = await layerView.queryFeatureCount();
          if (!layer.definitionExpression) {
            this.totalCount = count;
            this.statusChange.emit(`${count} charging stations in Romania`);
          } else {
            const of = this.totalCount !== undefined ? ` of ${this.totalCount}` : '';
            this.statusChange.emit(`${count}${of} charging stations match the filters`);
          }
        });
      })
      .catch(() => this.statusChange.emit('Could not load stations (is GeoServer running?)'));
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
}
