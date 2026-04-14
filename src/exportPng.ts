import { PTE_KEYS, readDynamicNodeMeta, readTemplateRootMeta } from "./metadata";

export interface PngExportFile {
  name: string;
  bytesBase64: string;
}

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function bytesToBase64(bytes: Uint8Array): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let output = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;

    const triple = (a << 16) | (b << 8) | c;
    output += chars[(triple >> 18) & 63];
    output += chars[(triple >> 12) & 63];
    output += i + 1 < bytes.length ? chars[(triple >> 6) & 63] : "=";
    output += i + 2 < bytes.length ? chars[triple & 63] : "=";
  }
  return output;
}

function collectAllNodes(nodes: SceneNode[]): SceneNode[] {
  const all: SceneNode[] = [];
  const stack = [...nodes];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) {
      continue;
    }
    all.push(current);
    if ("children" in current) {
      stack.push(...(current.children as SceneNode[]));
    }
  }
  return all;
}

async function exportNodePng(node: SceneNode, fileName: string): Promise<PngExportFile> {
  const bytes = await node.exportAsync({ format: "PNG" });
  return {
    name: `${fileName}.png`,
    bytesBase64: bytesToBase64(bytes)
  };
}

export async function exportPngAssets(nodes: SceneNode[]): Promise<PngExportFile[]> {
  const files: PngExportFile[] = [];
  const allNodes = collectAllNodes(nodes);

  for (const node of allNodes) {
    const dynamicResult = readDynamicNodeMeta(node);
    if (dynamicResult.meta?.type === "image") {
      const base = slugify(dynamicResult.meta.fieldName || node.name || "image");
      files.push(await exportNodePng(node, `${base}-slot`));
    }
  }

  for (const node of nodes) {
    const template = readTemplateRootMeta(node);
    if (template.meta) {
      const templateSlug = slugify(template.meta.name);
      files.push(await exportNodePng(node, `${templateSlug}-preview`));
      continue;
    }

    const maybeTemplateName = node.getPluginData(PTE_KEYS.templateName);
    if (maybeTemplateName) {
      files.push(await exportNodePng(node, `${slugify(maybeTemplateName)}-preview`));
    }
  }

  return files;
}
