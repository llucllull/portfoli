import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  EventEmitter,
  Output,
  PLATFORM_ID,
  ViewContainerRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { BodyComponent } from '@lluc_llull/ui-lib/interfaces';
import {
  COMPONENT_CACHE,
  COMPONENT_REGISTRY,
} from './component-registry.service';

@Component({
  selector: 'dynamic-renderer',
  standalone: true,
  template: '',
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class DynamicRendererComponent {
  components = input<BodyComponent<any>[]>([]);
  @Output() firstComponentRendered = new EventEmitter<void>();
  @Output() componentCreated = new EventEmitter<{
    name: string;
    instance: unknown;
  }>();
  private rendered = false;
  /** Cada render tiene su generación; si llega otro, el anterior deja de crear componentes. */
  private renderGeneration = 0;
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  constructor(private vcr: ViewContainerRef) {
    effect(() => {
      const comps = this.components();
      if (!comps?.length) return; // Nunca limpiar si llega vacío
      // Limpiar componentes anteriores antes de re-renderizar
      this.vcr.clear();
      this.rendered = false;
      this.render(comps, ++this.renderGeneration);
    });
  }

  private async render(comps: BodyComponent<any>[], generation: number) {
    this.rendered = true; // Se queda en true para siempre
    const isStale = () => generation !== this.renderGeneration;

    for (let i = 0; i < comps.length; i++) {
      if (isStale()) return;
      const c = comps[i];
      const isFirst = i === 0;

      // requestIdleCallback solo en browser y solo para componentes no críticos
      if (!isFirst && this.isBrowser && 'requestIdleCallback' in window) {
        await new Promise<void>((resolve) => {
          requestIdleCallback(async () => {
            if (!isStale()) await this.createComponent(c, isStale);
            resolve();
          });
        });
      } else {
        await this.createComponent(c, isStale);
      }

      if (isFirst && !isStale()) {
        this.firstComponentRendered.emit();
      }
    }
  }

  private async createComponent(c: BodyComponent<any>, isStale: () => boolean = () => false) {
    let component = COMPONENT_CACHE[c.name];

    if (!component) {
      const loader = COMPONENT_REGISTRY[c.name];
      if (!loader) {
        console.warn(`Component "${c.name}" not registered`);
        return;
      }
      component = await loader();
      COMPONENT_CACHE[c.name] = component;
    }

    // El import dinámico es asíncrono: puede haber empezado otro render mientras tanto.
    if (isStale()) return;

    const ref = this.vcr.createComponent(component);

    for (const key in c.props) {
      ref.setInput(key, c.props[key]);
    }

    if (c.events) {
      for (const key in c.events) {
        const emitter = ref.instance[key];
        if (emitter?.subscribe) {
          emitter.subscribe(c.events[key]);
        }
      }
    }

    this.componentCreated.emit({ name: c.name, instance: ref.instance });
  }
}
