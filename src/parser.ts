import {
  DynamicNodeMeta,
  SideType,
  readDynamicNodeMeta,
  readSideType,
  readTemplateRootMeta
} from "./metadata";

export interface TemplateImageField {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  default: string;
}

export interface TemplateTextField {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  default: string;
  maxLength: number;
  fontName: string;
  fontSize: number;
  verticalAlign?: "top" | "middle" | "bottom";
}

export interface TemplateSide {
  images?: TemplateImageField[];
  text?: TemplateTextField[];
}

export interface TemplateSchema {
  name: string;
  thumbnail: string;
  preview: boolean;
  height: number;
  width: number;
  front: TemplateSide;
  back?: TemplateSide;
}

export interface ParseResult {
  templates: TemplateSchema[];
  errors: string[];
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function toRelativeBounds(node: SceneNode, sideNode: SceneNode) {
  return {
    x: round(node.x - sideNode.x),
    y: round(node.y - sideNode.y),
    width: round(node.width),
    height: round(node.height)
  };
}

function getTextFontName(node: TextNode): string {
  if (typeof node.fontName === "symbol") {
    return "mixed";
  }
  return `${node.fontName.family}-${node.fontName.style}`.replace(/\s+/g, "");
}

function getTextFontSize(node: TextNode): number {
  if (typeof node.fontSize === "symbol") {
    return 0;
  }
  return node.fontSize;
}

function buildImageField(
  node: SceneNode,
  sideNode: SceneNode,
  meta: DynamicNodeMeta
): TemplateImageField {
  const bounds = toRelativeBounds(node, sideNode);
  return {
    name: meta.fieldName,
    ...bounds,
    default: meta.defaultValue
  };
}

function buildTextField(
  node: TextNode,
  sideNode: SceneNode,
  meta: DynamicNodeMeta
): TemplateTextField {
  const bounds = toRelativeBounds(node, sideNode);
  return {
    name: meta.fieldName,
    ...bounds,
    default: meta.defaultValue,
    maxLength: meta.maxLength ?? meta.defaultValue.length,
    fontName: getTextFontName(node),
    fontSize: getTextFontSize(node),
    ...(meta.verticalAlign ? { verticalAlign: meta.verticalAlign } : {})
  };
}

function getSceneNodeChildren(node: SceneNode): SceneNode[] {
  if ("children" in node) {
    return node.children as SceneNode[];
  }
  return [];
}

function walkNodes(node: SceneNode, collector: SceneNode[] = []): SceneNode[] {
  collector.push(node);
  const children = getSceneNodeChildren(node);
  for (const child of children) {
    walkNodes(child, collector);
  }
  return collector;
}

function findSideNodes(rootNode: SceneNode): Partial<Record<SideType, SceneNode>> {
  const sideNodes: Partial<Record<SideType, SceneNode>> = {};
  for (const node of walkNodes(rootNode, [])) {
    const side = readSideType(node);
    if (side && !sideNodes[side]) {
      sideNodes[side] = node;
    }
  }
  return sideNodes;
}

function parseSideContent(
  sideNode: SceneNode,
  errors: string[]
): TemplateSide {
  const images: TemplateImageField[] = [];
  const text: TemplateTextField[] = [];
  const nodes = walkNodes(sideNode, []).filter((node) => node.id !== sideNode.id);

  for (const node of nodes) {
    const dynamic = readDynamicNodeMeta(node);
    if (dynamic.errors.length > 0) {
      errors.push(...dynamic.errors);
      continue;
    }
    if (!dynamic.meta) {
      continue;
    }

    if (dynamic.meta.type === "image") {
      images.push(buildImageField(node, sideNode, dynamic.meta));
      continue;
    }

    if (dynamic.meta.type === "text") {
      if (node.type !== "TEXT") {
        errors.push(
          `Node "${node.name}" is tagged as text but is type "${node.type}".`
        );
        continue;
      }
      text.push(buildTextField(node, sideNode, dynamic.meta));
    }
  }

  const side: TemplateSide = {};
  if (images.length > 0) {
    side.images = images;
  }
  if (text.length > 0) {
    side.text = text;
  }
  return side;
}

export function parseTemplateNodes(nodes: SceneNode[]): ParseResult {
  const templates: TemplateSchema[] = [];
  const errors: string[] = [];

  for (const node of nodes) {
    const rootMetaResult = readTemplateRootMeta(node);
    if (rootMetaResult.errors.length > 0) {
      errors.push(...rootMetaResult.errors);
      continue;
    }
    if (!rootMetaResult.meta) {
      continue;
    }

    const sideNodes = findSideNodes(node);
    if (!sideNodes.front) {
      errors.push(`Template "${node.name}" is missing a node tagged pte.side=front.`);
      continue;
    }

    const front = parseSideContent(sideNodes.front, errors);
    const back = sideNodes.back ? parseSideContent(sideNodes.back, errors) : undefined;

    const output: TemplateSchema = {
      name: rootMetaResult.meta.name,
      thumbnail: rootMetaResult.meta.thumbnail,
      preview: rootMetaResult.meta.preview,
      width: rootMetaResult.meta.width,
      height: rootMetaResult.meta.height,
      front
    };

    if (back) {
      output.back = back;
    }

    templates.push(output);
  }

  return { templates, errors };
}
