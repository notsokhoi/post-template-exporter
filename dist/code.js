"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const exportPng_1 = require("./src/exportPng");
const metadata_1 = require("./src/metadata");
const parser_1 = require("./src/parser");
figma.showUI(__html__, { width: 460, height: 640, themeColors: true });
function collectPageTemplateNodes() {
    return figma.currentPage.children.filter((node) => node.getPluginData(metadata_1.PTE_KEYS.templateName) !== "");
}
function collectSelectionTemplateNodes() {
    return figma.currentPage.selection.filter((node) => node.getPluginData(metadata_1.PTE_KEYS.templateName) !== "");
}
function sendJsonResult(templateNodes) {
    const result = (0, parser_1.parseTemplateNodes)(templateNodes);
    const payload = JSON.stringify(result.templates, null, 2);
    const message = {
        type: "json-result",
        payload,
        errors: result.errors
    };
    figma.ui.postMessage(message);
}
async function sendPngResult(nodes) {
    const files = await (0, exportPng_1.exportPngAssets)(nodes);
    const message = { type: "png-result", files };
    figma.ui.postMessage(message);
}
async function runAction(action) {
    if (action === "convert-selection") {
        const templates = collectSelectionTemplateNodes();
        if (templates.length === 0) {
            figma.ui.postMessage({
                type: "error",
                message: "No selected template roots found. Add pte.template.name metadata to selected nodes."
            });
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
                message: "No page templates found. Add pte.template.name metadata to top-level template nodes."
            });
            return;
        }
        sendJsonResult(templates);
        return;
    }
    if (action === "export-png") {
        const selection = figma.currentPage.selection;
        const sourceNodes = selection.length > 0 ? Array.from(selection) : collectPageTemplateNodes();
        if (sourceNodes.length === 0) {
            figma.ui.postMessage({
                type: "error",
                message: "Nothing to export. Select nodes or tag templates on this page."
            });
            return;
        }
        await sendPngResult(sourceNodes);
        return;
    }
}
figma.ui.onmessage = async (msg) => {
    try {
        await runAction(msg.type);
    }
    catch (error) {
        figma.ui.postMessage({
            type: "error",
            message: error instanceof Error ? error.message : "Unknown plugin error."
        });
    }
};
async function runCommandIfProvided() {
    if (figma.command === "convert-selection" ||
        figma.command === "convert-page" ||
        figma.command === "export-png") {
        await runAction(figma.command);
    }
}
void runCommandIfProvided();
