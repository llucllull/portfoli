import { Type } from '@angular/core';

type ComponentLoader = () => Promise<Type<any>>;

export const COMPONENT_REGISTRY: Record<string, ComponentLoader> = {
  'header-clear': () =>
    import('@lluc_llull/ui-lib/headers/header-clear').then((m) => m.HeaderClearComponent),

  'header-mobile': () =>
    import('@lluc_llull/ui-lib/headers/header-mobile').then((m) => m.HeaderMobileComponent),

  'columns-footer': () =>
    import('@lluc_llull/ui-lib/footers/columns-footer').then((m) => m.ColumnsFooterComponent),

  'hero-section': () =>
    import('@lluc_llull/ui-lib/content/hero-section').then((m) => m.HeroSectionComponent),

  'section-intro': () =>
    import('@lluc_llull/ui-lib/content/section-intro').then((m) => m.SectionIntroComponent),

  'category-progress': () =>
    import('@lluc_llull/ui-lib/content/category-progress').then((m) => m.CategoryProgressComponent),

  'not-found': () =>
    import('@lluc_llull/ui-lib/feedback/404').then((m) => m.NotFoundComponent),

  'split-previewer': () =>
    import('@lluc_llull/ui-lib/content/split-previewer').then((m) => m.SplitPreviewerComponent),

  'contact-minimal': () =>
    import('@lluc_llull/ui-lib/content/contact-minimal').then((m) => m.ContactMinimalComponent),

  'contact-form': () =>
    import('@lluc_llull/ui-lib/forms/contact-form').then((m) => m.ContactFormComponent),

  'media-split': () =>
    import('@lluc_llull/ui-lib/content/media-split').then((m) => m.MediaSplitComponent),

  'stacked-rows': () =>
    import('@lluc_llull/ui-lib/content/stacked-rows').then((m) => m.StackedRowsComponent),

  'mosaic-parallax': () =>
    import('@lluc_llull/ui-lib/content/mosaic-parallax').then((m) => m.MosaicParallaxComponent),

  'content-document': () =>
    import('@lluc_llull/ui-lib/content/content-document').then((m) => m.ContentDocumentComponent),

  'split-showcase': () =>
    import('@lluc_llull/ui-lib/content/split-showcase').then((m) => m.SplitShowcaseComponent),

  'asymmetric-media': () =>
    import('@lluc_llull/ui-lib/content/asymmetric-media').then((m) => m.AsymmetricMediaComponent),

  'media-intro': () =>
    import('@lluc_llull/ui-lib/content/media-intro').then((m) => m.MediaIntroComponent),

  'columns-media-stacked': () =>
    import('@lluc_llull/ui-lib/content/columns-media-stacked').then((m) => m.ColumnsMediaStackedComponent),

  'mosaic-grid': () =>
    import('@lluc_llull/ui-lib/content/mosaic-grid').then((m) => m.MosaicGridComponent),

  'text-mosaic-hero': () =>
    import('@lluc_llull/ui-lib/content/text-mosaic-hero').then((m) => m.TextMosaicHeroComponent),

  'timeline': () =>
    import('@lluc_llull/ui-lib/content/timeline-item').then((m) => m.TimelineComponent),

  'work-list': () =>
    import('@lluc_llull/ui-lib/content/work-list').then((m) => m.WorkListComponent),

  'bento-grid': () =>
    import('@lluc_llull/ui-lib/content/bento-grid').then((m) => m.BentoGridComponent),

  'feature-grid': () =>
    import('@lluc_llull/ui-lib/content/feature-grid').then((m) => m.FeatureGridComponent),

  'image-scroll': () =>
    import('@lluc_llull/ui-lib/content/image-scroll').then((m) => m.ImageScrollComponent),

  'text-block': () =>
    import('@lluc_llull/ui-lib/content/text-block').then((m) => m.TextBlockComponent),

  'showcase-grid': () =>
    import('@lluc_llull/ui-lib/content/showcase-grid').then((m) => m.ShowcaseGridComponent),
};

export const COMPONENT_CACHE: Record<string, Type<any>> = {};

export async function preloadComponents() {
  await Promise.all(
    Object.entries(COMPONENT_REGISTRY).map(async ([key, loader]) => {
      COMPONENT_CACHE[key] = await loader();
    }),
  );
}

/** Carga (una sola vez) la clase de un componente del registro. */
export async function loadComponentType(name: string): Promise<Type<any> | undefined> {
  if (COMPONENT_CACHE[name]) return COMPONENT_CACHE[name];
  const loader = COMPONENT_REGISTRY[name];
  if (!loader) {
    console.warn(`Component "${name}" not registered`);
    return undefined;
  }
  COMPONENT_CACHE[name] = await loader();
  return COMPONENT_CACHE[name];
}

/**
 * Deja cargados los componentes de una página antes de activar la ruta. Así, al hidratar,
 * el renderer los crea en el mismo instante en que Angular retira el HTML prerenderizado
 * y la página no se queda vacía entre medias (CLS).
 */
export async function preloadPageComponents(names: string[]): Promise<void> {
  await Promise.all([...new Set(names)].map((name) => loadComponentType(name)));
}
