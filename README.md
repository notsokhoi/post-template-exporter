# Post Template Exporter (Figma Plugin)

Minimal TypeScript Figma plugin for:
- Converting tagged templates to JSON
- Exporting PNG assets for template previews and dynamic image slots

## 1) Local setup

1. Install dependencies:
   - `npm install`
2. Build plugin code:
   - `npm run build`
3. In Figma Desktop:
   - Plugins -> Development -> Import plugin from manifest...
   - Select `manifest.json` from this folder

For iterative development:
- Run `npm run watch` and keep Figma plugin re-run cycles quick.

## 2) Figma metadata contract

Use plugin data keys exactly as follows.

### Template root node

Attach to each top-level template frame/component:
- `pte.template.name` (required)
- `pte.template.thumbnail` (required)
- `pte.template.preview` (`true` / `false`, optional, default `false`)
- `pte.template.width` (optional, defaults to node width)
- `pte.template.height` (optional, defaults to node height)

### Side containers

Inside template root, mark:
- `pte.side=front` (required)
- `pte.side=back` (optional)

### Dynamic image node

- `pte.type=image`
- `pte.fieldName` (required)
- `pte.default` (required, image URL)

### Dynamic text node

- `pte.type=text`
- `pte.fieldName` (required)
- `pte.default` (required, default copy)
- `pte.maxLength` (optional)
- `pte.verticalAlign` (optional: `top`, `middle`, `bottom`)

## 3) Recommended authoring rules

- Keep dynamic nodes axis-aligned.
- Use absolute placement relative to each side container.
- Keep text style explicit (plugin reads `fontName` and `fontSize` from node styles).
- Prefer one front and one back container per template for deterministic parsing.

## 4) Output shape

The plugin emits JSON matching your reference format:
- Root: `name`, `thumbnail`, `preview`, `width`, `height`, `front`, optional `back`
- Side: `images[]` and `text[]`
- Field geometry is relative to side container origin.

## 5) UI actions

- **Convert Selection -> JSON**: Parse selected template roots.
- **Convert Page -> JSON**: Parse all top-level page nodes with `pte.template.name`.
- **Export PNG Assets**:
  - Exports tagged dynamic image nodes as `*-slot.png`
  - Exports template roots as `*-preview.png`

## 6) Troubleshooting

- **No templates found**: ensure `pte.template.name` exists on root template nodes.
- **Missing front side**: ensure one node has `pte.side=front`.
- **Text field errors**: ensure text-tagged nodes are actually `TEXT` layers.
- **Font value is mixed**: avoid mixed fonts in one text node when possible.
