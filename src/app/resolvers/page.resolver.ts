import { Injectable } from '@angular/core';
import { Resolve } from '@angular/router';
import { ContentStore } from '../services/content/content.store';
import { preloadPageComponents } from '../shared/dynamic-renderer/component-registry.service';

@Injectable({ providedIn: 'root' })
export class pageResolver implements Resolve<boolean> {
  constructor(private store: ContentStore) {}

  async resolve(route: any): Promise<boolean> {
    const path = route.routeConfig?.path || 'home';
    let slug = route.paramMap.get('slug');

    if (path === 'projects/:slug' && slug) {
      slug = `projects/${slug}`;
    }

    slug = slug || path || 'home';

    // Si Angular cayó en la ruta comodín, forzamos el slug a '404'
    if (slug === '**') {
      slug = '404';
    }

    await this.store.loadPage(slug);
    const page: any = this.store.page(slug) ?? this.store.page('404');
    await preloadPageComponents((page?.body ?? []).map((c: any) => c.component));
    return true;
  }
}
