import { Component } from '@angular/core';
import { MapComponent } from './map/map.component';

@Component({
  imports: [MapComponent],
  selector: 'app-root',
  template: '<app-map />',
})
export class App {}
