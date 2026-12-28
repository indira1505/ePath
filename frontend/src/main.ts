import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { configureArcGIS } from './app/arcgis-config';

configureArcGIS();

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
