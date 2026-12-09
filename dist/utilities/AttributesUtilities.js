"use strict";
/*
 * Copyright 2021 SpinalCom - www.spinalcom.com
 *
 * This file is part of SpinalCore.
 *
 * Please read all of the following terms and conditions
 * of the Free Software license Agreement ("Agreement")
 * carefully.
 *
 * This Agreement is a legally binding contract between
 * the Licensee (as defined below) and SpinalCom that
 * sets forth the terms and conditions that govern your
 * use of the Program. By installing and/or using the
 * Program, you agree to abide by all the terms and
 * conditions stated or referenced herein.
 *
 * If you do not agree to abide by these terms and
 * conditions, do not demonstrate your acceptance and do
 * not install or use the Program.
 * You should have received a copy of the license along
 * with this file. If not, see
 * <http://resources.spinalcom.com/licenses.pdf>.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttributesUtilities = void 0;
const spinal_env_viewer_bim_manager_service_1 = require("spinal-env-viewer-bim-manager-service");
const spinal_env_viewer_plugin_documentation_service_1 = require("spinal-env-viewer-plugin-documentation-service");
const spinal_env_viewer_graph_service_1 = require("spinal-env-viewer-graph-service");
const _ = __importStar(require("lodash"));
const g_win = typeof window === "undefined" ? global : window;
const bimObjectService = g_win.spinal.BimObjectService;
class AttributesUtilities {
    static async getRevitAttributes(items) {
        const data = await spinal_env_viewer_bim_manager_service_1.bimObjectManagerService.getBimObjectProperties(items);
        return _.flattenDeep(data.map(el => {
            return el.properties;
        }));
    }
    static async getSpinalAttributes(nodeId) {
        const realNode = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(nodeId);
        if (typeof realNode === "undefined")
            throw new Error("realnode not found");
        const categories = await spinal_env_viewer_plugin_documentation_service_1.serviceDocumentation.getCategory(realNode);
        const promises = categories.map(async (category) => {
            const catInfo = category.node.info.get();
            catInfo.attributes = [];
            const attributes = await category.node.getElement();
            for (let index = 0; index < attributes.length; index++) {
                const element = attributes[index].get();
                element.categoryName = catInfo.name;
                catInfo.attributes.push(element);
            }
            return catInfo;
        });
        return Promise.all(promises);
    }
    static async findRevitAttribute(model, dbid, attribute) {
        const attributes = await this.getRevitAttributes({ model, selection: [dbid] });
        const attributeName = typeof attribute === "string" ? attribute : attribute.attributeName;
        const categoryName = typeof attribute !== "string" ? attribute.categoryName : undefined;
        const properties = attributes[0].properties;
        return properties.find(obj => {
            var _a;
            if (categoryName && categoryName.toLowerCase() !== ((_a = obj.displayCategory) === null || _a === void 0 ? void 0 : _a.toLowerCase()))
                return false;
            return (obj.displayName.toLowerCase() === attributeName.toLowerCase() || obj.attributeName.toLowerCase() === attributeName.toLowerCase()) && obj.displayValue.toLowerCase() && (obj.displayValue + "").length > 0;
        });
    }
    static async findSpinalAttribute(model, dbid, attribute, nodeId) {
        if (nodeId) {
            return this.findSpinalAttributeById(nodeId, attribute);
        }
        // const attributeName = typeof attribute === "string" ? attribute : attribute.attributeName;
        // const categoryName = typeof attribute !== "string" ? attribute.categoryName : undefined;
        const bimNode = await bimObjectService.getBIMObject(dbid, model);
        if (typeof bimNode === "undefined")
            return;
        nodeId = bimNode.id.get();
        return this.findSpinalAttributeById(nodeId, attribute);
        // const attributes = await this.getSpinalAttributes(nodeId);
        // for (const obj of attributes) {
        //    const found = obj.attributes.find(el => {
        //       if (categoryName && categoryName.toLowerCase() !== el.categoryName.toLowerCase()) return false;
        //       return el.label.toLowerCase() === attributeName.toLowerCase()
        //    });
        //    if (found) {
        //       return {
        //          categoryName: obj.name,
        //          categoryId: obj.id,
        //          displayName: found.label,
        //          attributeName: found.label,
        //          displayValue: found.value
        //       };
        //    }
        // }
    }
    static async findSpinalAttributeById(nodeId, attribute) {
        const bimNode = spinal_env_viewer_graph_service_1.SpinalGraphService.getInfo(nodeId);
        if (typeof bimNode === "undefined")
            return;
        const attributeName = typeof attribute === "string" ? attribute : attribute.attributeName;
        const categoryName = typeof attribute !== "string" ? attribute.categoryName : undefined;
        // const nodeId = bimNode.id.get();
        const attributes = await this.getSpinalAttributes(nodeId);
        for (const obj of attributes) {
            const found = obj.attributes.find(el => {
                if (categoryName && categoryName.toLowerCase() !== el.categoryName.toLowerCase())
                    return false;
                return el.label.toLowerCase() === attributeName.toLowerCase();
            });
            if (found) {
                return {
                    categoryName: obj.name,
                    categoryId: obj.id,
                    displayName: found.label,
                    attributeName: found.label,
                    displayValue: found.value
                };
            }
        }
    }
    static async findAttribute(model, dbid, attributeName, nodeId) {
        let attribute = await this.findSpinalAttribute(model, dbid, attributeName, nodeId);
        if (attribute)
            return attribute;
        if (model)
            return this.findRevitAttribute(model, dbid, attributeName);
    }
}
exports.default = AttributesUtilities;
exports.AttributesUtilities = AttributesUtilities;
//# sourceMappingURL=AttributesUtilities.js.map