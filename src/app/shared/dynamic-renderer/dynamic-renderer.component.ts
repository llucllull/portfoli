import {
  Component,
  EventEmitter,
  Output,
  Type,
  ViewContainerRef,
  effect,
  input,
} from '@angular/core';
import { BodyComponent } from '@lluc_llull/ui-lib/interfaces';
import { COMPONENT_CACHE, loadComponentType } from './component-registry.service';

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
  /** Cada render tiene su generación; si llega otro, el anterior deja de crear componentes. */
  private renderGeneration = 0;
  /** Contenido pintado ahora mismo, para no repetir el render cuando llega el mismo cuerpo otra vez. */
  private renderedSignature = '';

  constructor(private vcr: ViewContainerRef) {
    effect(() => {
      const comps = this.components();
      if (!comps?.length) return; // Nunca limpiar si llega vacío
      const signature = this.signatureOf(comps);
      // La página puede recalcularse con el mismo contenido (hidratación, store): repintar haría saltar el layout.
      if (signature === this.renderedSignature && this.vcr.length) return;
      this.renderedSignature = signature;
      this.render(comps, ++this.renderGeneration);
    });
  }

  private signatureOf(comps: BodyComponent<any>[]): string {
    try {
      return JSON.stringify(comps.map((c) => [c.name, c.props]));
    } catch {
      return `${Date.now()}-${Math.random()}`; // sin firma fiable, se pinta siempre
    }
  }

  private async render(comps: BodyComponent<any>[], generation: number) {
    const isStale = () => generation !== this.renderGeneration;

    // Primero se cargan todos los componentes y después se cambia la vista de una vez.
    // Si se vaciara antes y se crearan de uno en uno, la página quedaría a medias unos
    // instantes y el footer subiría y bajaría (CLS). Normalmente ya vienen cargados desde
    // el resolver de la ruta y el cambio es síncrono.
    const cached = comps.map((c) => COMPONENT_CACHE[c.name]);
    const types = cached.every(Boolean)
      ? cached
      : await Promise.all(comps.map((c) => loadComponentType(c.name)));
    if (isStale()) return;

    this.vcr.clear();
    comps.forEach((c, i) => {
      const type = types[i];
      if (type) this.createComponent(c, type);
      if (i === 0) this.firstComponentRendered.emit();
    });
  }

  private createComponent(c: BodyComponent<any>, component: Type<any>) {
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
