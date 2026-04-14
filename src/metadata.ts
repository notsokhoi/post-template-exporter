export const PTE_KEYS = {
  templateName: "pte.template.name",
  templateThumbnail: "pte.template.thumbnail",
  templatePreview: "pte.template.preview",
  templateWidth: "pte.template.width",
  templateHeight: "pte.template.height",
  side: "pte.side",
  type: "pte.type",
  fieldName: "pte.fieldName",
  defaultValue: "pte.default",
  maxLength: "pte.maxLength",
  verticalAlign: "pte.verticalAlign"
} as const;

export type SideType = "front" | "back";
export type DynamicNodeType = "image" | "text";
export type VerticalAlign = "top" | "middle" | "bottom";

export interface TemplateRootMeta {
  name: string;
  thumbnail: string;
  preview: boolean;
  width: number;
  height: number;
}

export interface DynamicNodeMeta {
  type: DynamicNodeType;
  fieldName: string;
  defaultValue: string;
  maxLength?: number;
  verticalAlign?: VerticalAlign;
}

export function getPluginData(node: BaseNodeMixin, key: string): string | null {
  const value = node.getPluginData(key);
  return value === "" ? null : value;
}

export function parseBoolean(value: string | null, fallback = false): boolean {
  if (value == null) {
    return fallback;
  }
  return value.toLowerCase() === "true";
}

export function parseNumber(value: string | null, fallback: number): number {
  if (value == null) {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function parseVerticalAlign(
  value: string | null
): VerticalAlign | undefined {
  if (value == null) {
    return undefined;
  }
  if (value === "top" || value === "middle" || value === "bottom") {
    return value;
  }
  return undefined;
}

export function readTemplateRootMeta(
  node: SceneNode
): { meta?: TemplateRootMeta; errors: string[] } {
  const errors: string[] = [];
  const name = getPluginData(node, PTE_KEYS.templateName);
  const thumbnail = getPluginData(node, PTE_KEYS.templateThumbnail);
  const preview = parseBoolean(getPluginData(node, PTE_KEYS.templatePreview), false);

  const widthFromMeta = parseNumber(getPluginData(node, PTE_KEYS.templateWidth), node.width);
  const heightFromMeta = parseNumber(
    getPluginData(node, PTE_KEYS.templateHeight),
    node.height
  );

  if (!name) {
    errors.push(`Node "${node.name}" is missing ${PTE_KEYS.templateName}.`);
  }
  if (!thumbnail) {
    errors.push(`Node "${node.name}" is missing ${PTE_KEYS.templateThumbnail}.`);
  }
  if (widthFromMeta <= 0 || heightFromMeta <= 0) {
    errors.push(`Node "${node.name}" has invalid width/height metadata.`);
  }

  if (errors.length > 0 || !name || !thumbnail) {
    return { errors };
  }

  return {
    meta: {
      name,
      thumbnail,
      preview,
      width: widthFromMeta,
      height: heightFromMeta
    },
    errors
  };
}

export function readDynamicNodeMeta(
  node: SceneNode
): { meta?: DynamicNodeMeta; errors: string[] } {
  const errors: string[] = [];
  const typeValue = getPluginData(node, PTE_KEYS.type);
  const fieldName = getPluginData(node, PTE_KEYS.fieldName);
  const defaultValue = getPluginData(node, PTE_KEYS.defaultValue);

  if (typeValue == null) {
    return { errors };
  }

  if (typeValue !== "image" && typeValue !== "text") {
    errors.push(`Node "${node.name}" has invalid ${PTE_KEYS.type}="${typeValue}".`);
  }
  if (!fieldName) {
    errors.push(`Node "${node.name}" is missing ${PTE_KEYS.fieldName}.`);
  }
  if (defaultValue == null) {
    errors.push(`Node "${node.name}" is missing ${PTE_KEYS.defaultValue}.`);
  }

  const maxLength = parseNumber(getPluginData(node, PTE_KEYS.maxLength), NaN);
  const verticalAlign = parseVerticalAlign(getPluginData(node, PTE_KEYS.verticalAlign));

  if (errors.length > 0 || !fieldName || defaultValue == null) {
    return { errors };
  }

  const meta: DynamicNodeMeta = {
    type: typeValue as DynamicNodeType,
    fieldName,
    defaultValue
  };

  if (Number.isFinite(maxLength) && maxLength > 0) {
    meta.maxLength = maxLength;
  }
  if (verticalAlign != null) {
    meta.verticalAlign = verticalAlign;
  }

  return { meta, errors };
}

export function readSideType(node: SceneNode): SideType | null {
  const value = getPluginData(node, PTE_KEYS.side);
  if (value === "front" || value === "back") {
    return value;
  }
  return null;
}
