import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

import { MapperService } from '@lluc_llull/ui-lib/mapper';
import { ContentStore } from '../../services/content/content.store';
import { SeoService } from '../../services/seo/seo.service';
import { SiteConfigService } from '../../services/site-config/site-config.service';
import { resolveLang } from '../../utils/resolve-lang';
import { DynamicRendererComponent } from '../dynamic-renderer/dynamic-renderer.component';

@Component({
  selector: 'app-base-page',
  standalone: true,
  imports: [CommonModule, DynamicRendererComponent],
  templateUrl: './base-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BasePageComponent {
  private params = toSignal(this.route.paramMap);
  private lastSlug = '';

  /**
   * URL actual como signal. `router.url` no lo es: si el componente se reutiliza
   * (de un proyecto a otro) y la página siguiente ya estaba en el store, el computed
   * no se enteraba del cambio y seguía mostrando la página anterior.
   */
  private currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  slug = computed(() => {
    const url = this.currentUrl().split(/[?#]/)[0];

    const parts = url.split('/').filter(Boolean);

    if (parts.length <= 1) return 'home';

    return parts.slice(1).join('/');
  });

  constructor(
    protected route: ActivatedRoute,
    protected store: ContentStore,
    protected mapper: MapperService,
    protected siteConfig: SiteConfigService,
    protected router: Router,
    private seoService: SeoService,
  ) {
    effect(() => {
      const params = this.params();

      if (!params) return;

      const lang = params.get('lang');

      const langs = this.siteConfig.getLanguages()?.map((l) => l.code) ?? [];

      if (lang && langs.includes(lang)) {
        this.siteConfig.setLanguage(lang);
      }
    });

    // SEO Effect
    effect(() => {
      const pageData = this.page();
      const config = this.siteConfig.getConfig();
      const lang = this.siteConfig.getLanguage();

      if (pageData?.seo) {
        this.seoService.setSeoData(
          pageData.seo,
          config?.seo?.title,
          config?.seo?.description,
          lang,
        );
      }
    });
  }

  page = computed(() => {
    const slug = this.slug();
    let page = this.store.page(slug);

    if (!page) {
      page = this.store.page('404');
    }

    if (!page) {
      return {
        body: [],
      };
    }

    const lang = this.siteConfig.getLanguage();

    const body = (page.body || []).map((c: any, index: number) => ({
      name: c.component,
      order: index,
      props: resolveLang(c.props, lang),
    }));

    return {
      ...page,
      body: this.mapper.mapComponents(body),
    };
  });

}
