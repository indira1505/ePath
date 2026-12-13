import { Component, input } from '@angular/core';

// Temporary page for routes whose real content comes in a later M2 step.
// `heading` and `text` come from the route's `data` (see app.routes.ts).
@Component({
  selector: 'app-placeholder-page',
  template: `
    <section class="card">
      <h1>{{ heading() }}</h1>
      <p>{{ text() }}</p>
    </section>
  `,
  styles: `
    :host { display: block; padding: 32px 16px; }
    .card {
      max-width: 480px; margin: 0 auto; padding: 24px;
      background: #fff; border: 1px solid var(--ep-border); border-radius: 10px;
    }
    h1 { margin: 0 0 8px; font-size: 22px; color: var(--ep-navy); }
    p { margin: 0; color: var(--ep-muted); }
  `,
})
export class PlaceholderPageComponent {
  readonly heading = input('');
  readonly text = input('');
}
