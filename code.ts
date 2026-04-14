import { exportPngAssets } from "./src/exportPng";
import { PTE_KEYS } from "./src/metadata";
import { parseTemplateNodes } from "./src/parser";

type UIToPluginMessage =
  | { type: "convert-selection" }
  | { type: "convert-page" }
  | { type: "export-png" };

type PluginToUIMessage =
  | { type: "json-result"; payload: string; errors: string[] }
  | { type: "png-result"; files: Array<{ name: string; bytesBase64: string }> }
  | { type: "error"; message: string };

figma.showUI(__html__, { width: 460, height: 640, themeColors: true });

function collectPageTemplateNodes(): SceneNode[] {
  return figma.currentPage.children.filter(
    (node) => node.getPluginData(PTE_KEYS.templateName) !== ""
  );
}

function collectSelectionTemplateNodes(): SceneNode[] {
  return figma.currentPage.selection.filter(
    (node) => node.getPluginData(PTE_KEYS.templateName) !== ""
  );
}

function sendJsonResult(templateNodes: SceneNode[]) {
  const result = parseTemplateNodes(templateNodes);
  const payload = JSON.stringify(result.templates, null, 2);

  const message: PluginToUIMessage = {
    type: "json-result",
    payload,
    errors: result.errors
  };
  figma.ui.postMessage(message);
}

async function sendPngResult(nodes: SceneNode[]) {
  const files = await exportPngAssets(nodes);
  const message: PluginToUIMessage = { type: "png-result", files };
  figma.ui.postMessage(message);
}

async function runAction(action: UIToPluginMessage["type"]) {
  if (action === "convert-selection") {
    const templates = collectSelectionTemplateNodes();
    if (templates.length === 0) {
      figma.ui.postMessage({
        type: "error",
        message:
          "No selected template roots found. Add pte.template.name metadata to selected nodes."
      } satisfies PluginToUIMessage);
      return;
    }
    sendJsonResult(templates);
    return;
  }

  if (action === "convert-page") {
    const templates = collectPageTemplateNodes();
    if (templates.length === 0) {
      figma.ui.postMessage({
        type: "error",
        message:
          "No page templates found. Add pte.template.name metadata to top-level template nodes."
      } satisfies PluginToUIMessage);
      return;
    }
    sendJsonResult(templates);
    return;
  }

  if (action === "export-png") {
    const selection = figma.currentPage.selection;
    const sourceNodes =
      selection.length > 0 ? Array.from(selection) : collectPageTemplateNodes();
    if (sourceNodes.length === 0) {
      figma.ui.postMessage({
        type: "error",
        message: "Nothing to export. Select nodes or tag templates on this page."
      } satisfies PluginToUIMessage);
      return;
    }
    await sendPngResult(sourceNodes);
    return;
  }
}

figma.ui.onmessage = async (msg: UIToPluginMessage) => {
  try {
    await runAction(msg.type);
  } catch (error) {
    figma.ui.postMessage({
      type: "error",
      message: error instanceof Error ? error.message : "Unknown plugin error."
    } satisfies PluginToUIMessage);
  }
};

async function runCommandIfProvided() {
  if (
    figma.command === "convert-selection" ||
    figma.command === "convert-page" ||
    figma.command === "export-png"
  ) {
    await runAction(figma.command);
  }
}

void runCommandIfProvided();
