import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import esriConfig from '@arcgis/core/config';
import Graphic from '@arcgis/core/Graphic';
import ArcGISMap from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import ClassBreaksRenderer from '@arcgis/core/renderers/ClassBreaksRenderer';
import Point from '@arcgis/core/geometry/Point';
import PopupTemplate from '@arcgis/core/PopupTemplate';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import { environment } from '../../environments/environment';
import { Station, StationsService } from '../services/stations.service';

// Center of Romania, [lon, lat].
const ROMANIA_CENTER: [number, number] = [25.0, 45.9];
// Radius (km) large enough to cover the whole country around the center.
const ROMANIA_RADIUS_KM = 450;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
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
  private readonly stationsService = inject(StationsService);
  private view?: MapView;
  readonly status = signal('Loading map…');

  ngOnInit(): void {
    esriConfig.apiKey = environment.arcgisApiKey;
    // Static ArcGIS assets are copied to /assets by angular.json.
    esriConfig.assetsPath = '/assets';

    const layer = new FeatureLayer({
      title: 'Charging stations',
      source: [],
      objectIdField: 'ObjectID',
      geometryType: 'point',
      spatialReference: { wkid: 4326 },
      fields: [
        { name: 'ObjectID', type: 'oid' },
        { name: 'name', type: 'string' },
        { name: 'max_power_kw', type: 'double' },
        { name: 'operator', type: 'string' },
        { name: 'address', type: 'string' },
        { name: 'connectors', type: 'string' },
        { name: 'popupHtml', type: 'string' },
      ],
      renderer: new ClassBreaksRenderer({
        field: 'max_power_kw',
        defaultSymbol: this.marker('#1c7ed6'),
        classBreakInfos: [{ minValue: 50, maxValue: 100000, symbol: this.marker('#d9480f') }],
      }),
      popupTemplate: new PopupTemplate({
        title: '{name}',
        content: [{ type: 'text', text: '{popupHtml}' }],
      }),
    });
    this.view = new MapView({
      container: this.mapDiv.nativeElement,
      map: new ArcGISMap({ basemap: 'arcgis/streets', layers: [layer] }),
      center: ROMANIA_CENTER,
      zoom: 7,
    });

    this.stationsService
      .getStations(ROMANIA_CENTER[0], ROMANIA_CENTER[1], ROMANIA_RADIUS_KM)
      .subscribe({
        next: async ({ count, stations }) => {
          await layer.applyEdits({ addFeatures: stations.map((s, i) => this.toGraphic(s, i)) });
          this.status.set(`${count} charging stations`);
        },
        error: () => this.status.set('Could not load stations (is the backend running?)'),
      });
  }

  ngOnDestroy(): void {
    this.view?.destroy();
  }

  private marker(color: string): SimpleMarkerSymbol {
    return new SimpleMarkerSymbol({ color, size: 7, outline: { color: 'white', width: 1 } });
  }

  private toGraphic(s: Station, id: number): Graphic {
    const connectors = (s.connectors ?? [])
      .map((c) => `${escapeHtml(c.type?.trim() ?? 'Unknown')} × ${c.quantity}${c.power_kw ? ` (${c.power_kw} kW)` : ''}`)
      .join('<br>');

    const popupHtml =
      `<b>Max power:</b> ${s.max_power_kw ?? 'n/a'} kW<br>` +
      `<b>Connectors:</b><br>${connectors || 'n/a'}` +
      (s.operator ? `<br><b>Operator:</b> ${escapeHtml(s.operator)}` : '') +
      (s.address ? `<br><b>Address:</b> ${escapeHtml(s.address)}` : '');

    return new Graphic({
      geometry: new Point({ longitude: s.lon, latitude: s.lat }),
      attributes: {
        ObjectID: id,
        name: s.name ?? 'Charging station',
        max_power_kw: s.max_power_kw ?? 0,
        operator: s.operator ?? '',
        address: s.address ?? '',
        connectors,
        popupHtml,
      },
    });
  }
}
