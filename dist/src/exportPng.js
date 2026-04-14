"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.exportPngAssets = exportPngAssets;
const metadata_1 = require("./metadata");
function slugify(input) {
    return input
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}
function bytesToBase64(bytes) {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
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
function collectAllNodes(nodes) {
    const all = [];
    const stack = [...nodes];
    while (stack.length > 0) {
        const current = stack.pop();
        if (!current) {
            continue;
        }
        all.push(current);
        if ("children" in current) {
            stack.push(...current.children);
        }
    }
    return all;
}
async function exportNodePng(node, fileName) {
    const bytes = await node.exportAsync({ format: "PNG" });
    return {
        name: `${fileName}.png`,
        bytesBase64: bytesToBase64(bytes)
    };
}
async function exportPngAssets(nodes) {
    var _a;
    const files = [];
    const allNodes = collectAllNodes(nodes);
    for (const node of allNodes) {
        const dynamicResult = (0, metadata_1.readDynamicNodeMeta)(node);
        if (((_a = dynamicResult.meta) === null || _a === void 0 ? void 0 : _a.type) === "image") {
            const base = slugify(dynamicResult.meta.fieldName || node.name || "image");
            files.push(await exportNodePng(node, `${base}-slot`));
        }
    }
    for (const node of nodes) {
        const template = (0, metadata_1.readTemplateRootMeta)(node);
        if (template.meta) {
            const templateSlug = slugify(template.meta.name);
            files.push(await exportNodePng(node, `${templateSlug}-preview`));
            continue;
        }
        const maybeTemplateName = node.getPluginData(metadata_1.PTE_KEYS.templateName);
        if (maybeTemplateName) {
            files.push(await exportNodePng(node, `${slugify(maybeTemplateName)}-preview`));
        }
    }
    return files;
}
