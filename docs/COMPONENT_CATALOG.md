# Component catalog

The repository home page is the component directory. It reads `generated/component-registry.ts` and groups every registered component by its category.

## Adding a component

1. Create a route at `app/components/<slug>/page.tsx`.
2. Add the component implementation and demo as usual.
3. Add an optional `app/components/<slug>/component.json` with metadata:

```json
{
  "title": "Readable component name",
  "icon": "Blocks",
  "order": 130,
  "category": "Category name"
}
```

The registry generator discovers route folders containing `page.tsx`; a separate navigation/menu entry is not required. The component is included in the home-page catalog even when it is not shown in the legacy navigation menu.

- `category` defaults to `Other`.
- `title` defaults to a title derived from the route slug.
- `icon` defaults to `Blocks`.
- `order` defaults to `1000`.
- `navigation` defaults to `false`; new components are catalog entries, not menu entries.

Run `npm run generate:registry` before committing so the generated registry stays in sync. The `predev` and `prebuild` scripts also regenerate it automatically during local development and production builds. CI checks the committed registry with `npm run check:registry`.

The catalog is rendered at `/`; the previous interactive sidebar showcase remains available at `/sidebar-demo`.
