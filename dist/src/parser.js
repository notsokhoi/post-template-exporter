"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseTemplateNodes = parseTemplateNodes;
const metadata_1 = require("./metadata");
function round(value) {
    return Math.round(value * 100) / 100;
}
function toRelativeBounds(node, sideNode) {
    return {
        x: round(node.x - sideNode.x),
        y: round(node.y - sideNode.y),
        width: round(node.width),
        height: round(node.height)
    };
}
function getTextFontName(node) {
    if (typeof node.fontName === "symbol") {
        return "mixed";
    }
    return `${node.fontName.family}-${node.fontName.style}`.replace(/\s+/g, "");
}
function getTextFontSize(node) {
    if (typeof node.fontSize === "symbol") {
        return 0;
    }
    return node.fontSize;
}
function buildImageField(node, sideNode, meta) {
    const bounds = toRelativeBounds(node, sideNode);
    return {
        name: meta.fieldName,
        ...bounds,
        default: meta.defaultValue
    };
}
function buildTextField(node, sideNode, meta) {
    var _a;
    const bounds = toRelativeBounds(node, sideNode);
    return {
        name: meta.fieldName,
        ...bounds,
        default: meta.defaultValue,
        maxLength: (_a = meta.maxLength) !== null && _a !== void 0 ? _a : meta.defaultValue.length,
        fontName: getTextFontName(node),
        fontSize: getTextFontSize(node),
        ...(meta.verticalAlign ? { verticalAlign: meta.verticalAlign } : {})
    };
}
function getSceneNodeChildren(node) {
    if ("children" in node) {
        return node.children;
    }
    return [];
}
function walkNodes(node, collector = []) {
    collector.push(node);
    const children = getSceneNodeChildren(node);
    for (const child of children) {
        walkNodes(child, collector);
    }
    return collector;
}
function findSideNodes(rootNode) {
    const sideNodes = {};
    for (const node of walkNodes(rootNode, [])) {
        const side = (0, metadata_1.readSideType)(node);
        if (side && !sideNodes[side]) {
            sideNodes[side] = node;
        }
    }
    return sideNodes;
}
function parseSideContent(sideNode, errors) {
    const images = [];
    const text = [];
    const nodes = walkNodes(sideNode, []).filter((node) => node.id !== sideNode.id);
    for (const node of nodes) {
        const dynamic = (0, metadata_1.readDynamicNodeMeta)(node);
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
                errors.push(`Node "${node.name}" is tagged as text but is type "${node.type}".`);
                continue;
            }
            text.push(buildTextField(node, sideNode, dynamic.meta));
        }
    }
    const side = {};
    if (images.length > 0) {
        side.images = images;
    }
    if (text.length > 0) {
        side.text = text;
    }
    return side;
}
function parseTemplateNodes(nodes) {
    const templates = [];
    const errors = [];
    for (const node of nodes) {
        const rootMetaResult = (0, metadata_1.readTemplateRootMeta)(node);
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
        const output = {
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
