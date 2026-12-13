import { Component, ElementRef, OnDestroy, OnInit, ViewChild, signal } from '@angular/core';
import esriConfig from '@arcgis/core/config';
import ArcGISMap from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import Legend from '@arcgis/core/widgets/Legend';
import WFSLayer from '@arcgis/core/layers/WFSLayer';
import PopupTemplate from '@arcgis/core/PopupTemplate';
import ClassBreaksRenderer from '@arcgis/core/renderers/ClassBreaksRenderer';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import Graphic from '@arcgis/core/Graphic';
import { environment } from '../../environments/environment';

// Center of Romania, [lon, lat].
const ROMANIA_CENTER: [number, number] = [25.0, 45.9];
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
  template: `
    <div #mapDiv class="map"></div>
    <div class="status">{{ status() }}</div>
  `,
  styles: `
    :host { display: block; position: relative; height: 100vh; }
    .map { height: 100%; width: 100%; }
    .status {
      position: absolute; bottom: 12px; left: 12px; z-index: 1;
      background: rgba(255, 255, 255, 0.9); padding: 6px 10px;
      border-radius: 4px; font: 13px sans-serif;
    }
  `,
})
export class MapComponent implements OnInit, OnDestroy {
  @ViewChild('mapDiv', { static: true }) private mapDiv!: ElementRef<HTMLDivElement>;
  private view?: MapView;
  readonly status = signal('Loading map…');

  ngOnInit(): void {
    esriConfig.apiKey = environment.arcgisApiKey;
    // Static ArcGIS assets are copied to /assets by angular.json.
    esriConfig.assetsPath = '/assets';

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
    });

    this.view = new MapView({
      container: this.mapDiv.nativeElement,
      map: new ArcGISMap({ basemap: 'arcgis/streets', layers: [layer] }),
      center: ROMANIA_CENTER,
      zoom: 7,
    });
    this.view.ui.add(new Legend({ view: this.view }), 'bottom-right');

    layer
      .load()
      .then(() => this.view!.whenLayerView(layer))
      .then((layerView) => {
        // Layer views are ready once their data finished loading.
        layerView.watch('updating', async (updating: boolean) => {
          if (updating) return;
          const count = await layerView.queryFeatureCount();
          this.status.set(`${count} charging stations`);
        });
      })
      .catch(() => this.status.set('Could not load stations (is GeoServer running?)'));
  }

  ngOnDestroy(): void {
    this.view?.destroy();
  }
}
