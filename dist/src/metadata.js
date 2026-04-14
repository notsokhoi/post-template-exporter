"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PTE_KEYS = void 0;
exports.getPluginData = getPluginData;
exports.parseBoolean = parseBoolean;
exports.parseNumber = parseNumber;
exports.parseVerticalAlign = parseVerticalAlign;
exports.readTemplateRootMeta = readTemplateRootMeta;
exports.readDynamicNodeMeta = readDynamicNodeMeta;
exports.readSideType = readSideType;
exports.PTE_KEYS = {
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
};
function getPluginData(node, key) {
    const value = node.getPluginData(key);
    return value === "" ? null : value;
}
function parseBoolean(value, fallback = false) {
    if (value == null) {
        return fallback;
    }
    return value.toLowerCase() === "true";
}
function parseNumber(value, fallback) {
    if (value == null) {
        return fallback;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
}
function parseVerticalAlign(value) {
    if (value == null) {
        return undefined;
    }
    if (value === "top" || value === "middle" || value === "bottom") {
        return value;
    }
    return undefined;
}
function readTemplateRootMeta(node) {
    const errors = [];
    const name = getPluginData(node, exports.PTE_KEYS.templateName);
    const thumbnail = getPluginData(node, exports.PTE_KEYS.templateThumbnail);
    const preview = parseBoolean(getPluginData(node, exports.PTE_KEYS.templatePreview), false);
    const widthFromMeta = parseNumber(getPluginData(node, exports.PTE_KEYS.templateWidth), node.width);
    const heightFromMeta = parseNumber(getPluginData(node, exports.PTE_KEYS.templateHeight), node.height);
    if (!name) {
        errors.push(`Node "${node.name}" is missing ${exports.PTE_KEYS.templateName}.`);
    }
    if (!thumbnail) {
        errors.push(`Node "${node.name}" is missing ${exports.PTE_KEYS.templateThumbnail}.`);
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
function readDynamicNodeMeta(node) {
    const errors = [];
    const typeValue = getPluginData(node, exports.PTE_KEYS.type);
    const fieldName = getPluginData(node, exports.PTE_KEYS.fieldName);
    const defaultValue = getPluginData(node, exports.PTE_KEYS.defaultValue);
    if (typeValue == null) {
        return { errors };
    }
    if (typeValue !== "image" && typeValue !== "text") {
        errors.push(`Node "${node.name}" has invalid ${exports.PTE_KEYS.type}="${typeValue}".`);
    }
    if (!fieldName) {
        errors.push(`Node "${node.name}" is missing ${exports.PTE_KEYS.fieldName}.`);
    }
    if (defaultValue == null) {
        errors.push(`Node "${node.name}" is missing ${exports.PTE_KEYS.defaultValue}.`);
    }
    const maxLength = parseNumber(getPluginData(node, exports.PTE_KEYS.maxLength), NaN);
    const verticalAlign = parseVerticalAlign(getPluginData(node, exports.PTE_KEYS.verticalAlign));
    if (errors.length > 0 || !fieldName || defaultValue == null) {
        return { errors };
    }
    const meta = {
        type: typeValue,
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
function readSideType(node) {
    const value = getPluginData(node, exports.PTE_KEYS.side);
    if (value === "front" || value === "back") {
        return value;
    }
    return null;
}
