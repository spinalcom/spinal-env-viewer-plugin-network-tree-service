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
exports.DeviceProfileUtilities = void 0;
const spinal_env_viewer_graph_service_1 = require("spinal-env-viewer-graph-service");
const device_profile_constants_1 = require("../data/device_profile_constants");
const spinal_env_viewer_plugin_documentation_service_1 = require("spinal-env-viewer-plugin-documentation-service");
const constants_1 = require("../data/constants");
const bacnet = __importStar(require("bacstack"));
const _ = __importStar(require("lodash"));
class DeviceProfileUtilities {
    static getDevicesContexts() {
        const result = spinal_env_viewer_graph_service_1.SpinalGraphService.getContextWithType(this.DEVICE_PROFILE_CONTEXT_NAME);
        return result.map(el => el.info.get());
    }
    static getDeviceProfiles(contextId) {
        return spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(contextId, [device_profile_constants_1.DEVICE_RELATION_NAME]).then((result) => {
            return result.map(el => el.get());
        }).catch((err) => {
            return [];
        });
    }
    static getDevices(profilId) {
        return spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(profilId, [device_profile_constants_1.PART_RELATION_NAME]).then((result) => {
            return result.map(el => el.get());
        }).catch((err) => {
            return [];
        });
    }
    static getItemsList(deviceId) {
        return spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(deviceId, [this.CONTEXT_TO_ITEM_LIST_RELATION]).then((itemList) => {
            const promises = itemList.map(el => spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(el.id.get(), [this.ITEM_LIST_TO_ITEMS_RELATION]));
            return Promise.all(promises).then((items) => {
                return _.flattenDeep(items).map(el => el.get());
            });
        }).catch((err) => {
            return [];
        });
    }
    static getItemInputs(itemId) {
        return spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(itemId, [this.INPUTS_RELATION]).then((children) => {
            const promises = children.map(el => spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(el.id.get(), [this.INPUT_RELATION]));
            return Promise.all(promises).then((result) => {
                const flattedResult = _.flattenDeep(result);
                return flattedResult.map(el => el.get());
            });
        });
    }
    static getItemOutputs(itemId) {
        return spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(itemId, [this.OUTPUTS_RELATION]).then((children) => {
            const promises = children.map(el => spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(el.id.get(), [this.OUTPUT_RELATION]));
            return Promise.all(promises).then((result) => {
                const flattedResult = _.flattenDeep(result);
                return flattedResult.map(el => el.get());
            });
        });
    }
    static getDeviceContextTreeStructure() {
        const contexts = this.getDevicesContexts();
        const promises = contexts.map(async (el) => {
            const profils = await this.getDeviceProfiles(el.id);
            const profilPromises = profils.map(async (profil) => {
                const devices = await this.getDevices(profil.id);
                const itemsPromises = devices.map(async (device) => {
                    device['itemList'] = await this.getItemsList(device.id);
                    return device;
                });
                profil['devices'] = await Promise.all(itemsPromises);
                return profil;
            });
            el['profils'] = await Promise.all(profilPromises);
            return el;
        });
        return Promise.all(promises);
    }
    static getItemIO(nodeId) {
        const inputsPromises = this.getItemInputs(nodeId);
        const outputsPromises = this.getItemOutputs(nodeId);
        return Promise.all([inputsPromises, outputsPromises]).then((result) => {
            // console.log("[input, output]", result);
            const children = _.flattenDeep(result);
            const promises = children.map(async (child) => {
                const realNode = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(child.id);
                const attributes = await spinal_env_viewer_plugin_documentation_service_1.serviceDocumentation.getAttributesByCategory(realNode, constants_1.ATTRIBUTE_CATEGORY);
                // console.log("attributes", attributes)
                const obj = {
                    nodeId: child.id
                };
                attributes.forEach(el => {
                    obj[el.label.get()] = el.value.get();
                });
                return obj;
            });
            return Promise.all(promises);
        });
    }
    static async getMeasures(nodeId) {
        var _a, _b, _c, _d;
        const supervisions = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(nodeId, [this.ITEMS_TO_SUPERVISION]);
        const measures = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren((_b = (_a = supervisions[0]) === null || _a === void 0 ? void 0 : _a.id) === null || _b === void 0 ? void 0 : _b.get(), [this.SUPERVISION_TO_MEASURES]);
        const children = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren((_d = (_c = measures[0]) === null || _c === void 0 ? void 0 : _c.id) === null || _d === void 0 ? void 0 : _d.get(), [this.MEASURE_TO_ITEMS]);
        const promises = children.map(async (child) => {
            const realNode = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(child.id.get());
            const attributes = await spinal_env_viewer_plugin_documentation_service_1.serviceDocumentation.getAttributesByCategory(realNode, constants_1.ATTRIBUTE_CATEGORY);
            // console.log("attributes", attributes)
            const obj = {
                nodeId: child.id.get(),
                typeId: this._getBacnetObjectType(child.type.get())
            };
            for (const el of attributes) {
                obj[el.label.get()] = el.value.get();
            }
            // attributes.forEach(el => {
            // })
            return obj;
        });
        return Promise.all(promises).then((res) => {
            return res;
            // return result.flat();
        });
    }
    static async getGlobalBacnetValuesNode(profilId) {
        return spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(profilId, [this.PROFIL_TO_BACNET_VALUES_RELATION]).then((result) => {
            return result[0];
        });
    }
    static async getProfilBacnetValues(profilId, profilContextId) {
        if (typeof profilContextId === "undefined" || profilContextId.trim().length === 0) {
            profilContextId = this.getProfilContextId(profilId);
        }
        const bacnetValuesNodeRef = await this.getGlobalBacnetValuesNode(profilId);
        if (!profilContextId)
            return;
        const startId = (bacnetValuesNodeRef === null || bacnetValuesNodeRef === void 0 ? void 0 : bacnetValuesNodeRef.id.get()) || profilId;
        const bacnetValues = await spinal_env_viewer_graph_service_1.SpinalGraphService.findInContext(startId, profilContextId, (node) => {
            if (this.BACNET_VALUES_TYPES.indexOf(node.getType().get()) !== -1) {
                spinal_env_viewer_graph_service_1.SpinalGraphService._addNode(node);
                return true;
            }
            return false;
        });
        return bacnetValues.map(el => {
            const info = el.get();
            info.typeId = this._getBacnetObjectType(el.type.get());
            return info;
        });
    }
    static async getBacnetValuesMap(profilId) {
        if (this.profilsMaps.get(profilId)) {
            return this.profilsMaps.get(profilId);
        }
        const bimDeviceMap = new Map();
        const attrs = await this.getProfilBacnetValues(profilId);
        for (const attr of attrs) {
            bimDeviceMap.set(`${attr.typeId}_${(parseInt(attr.IDX) + 1)}`, attr);
        }
        this.profilsMaps.set(profilId, bimDeviceMap);
        return bimDeviceMap;
    }
    static async getGlobalSupervisionNode(profilId) {
        return spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(profilId, [this.PROFIL_TO_GLOBAL_SUPERVISION_RELATION]).then((result) => {
            return result[0];
        });
    }
    static async getIntervalNodes(profilId, contexId) {
        if (!contexId)
            contexId = this.getProfilContextId(profilId);
        const supervisionNode = await this.getGlobalSupervisionNode(profilId);
        if (!supervisionNode)
            return;
        return spinal_env_viewer_graph_service_1.SpinalGraphService.findInContext(supervisionNode.id.get(), contexId, (node) => {
            if (node.getType().get() === this.SUPERVISION_INTERVAL_TIME_TYPE) {
                //@ts-ignore
                spinal_env_viewer_graph_service_1.SpinalGraphService._addNode(node);
                return true;
            }
            return false;
        });
    }
    static _getBacnetObjectType(type) {
        const objectName = ("object_" + type.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)).toUpperCase();
        return bacnet.enum.ObjectTypes[objectName];
    }
    static getProfilContextId(profilId) {
        let realNode = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(profilId);
        if (!realNode)
            return;
        const contextIds = realNode.getContextIds();
        return contextIds.find(id => {
            let info = spinal_env_viewer_graph_service_1.SpinalGraphService.getInfo(id);
            return info && info.type.get() === this.DEVICE_PROFILE_CONTEXT_NAME;
        });
    }
    static async getGlobalMeasureNode(profileId) {
        const supervision = await this.getGlobalSupervisionNode(profileId);
        if (!supervision)
            return;
        const measures = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(supervision.id.get(), [this.GLOBAL_MEASURES_RELATION]);
        return measures[0];
    }
    static async getGlobalAlarmNode(profileId) {
        const supervision = await this.getGlobalSupervisionNode(profileId);
        if (!supervision)
            return;
        const alarms = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(supervision.id.get(), [this.GLOBAL_ALARMS_RELATION]);
        return alarms[0];
    }
    static async getGlobalCommandNode(profileId) {
        const supervision = await this.getGlobalSupervisionNode(profileId);
        if (!supervision)
            return;
        const commands = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(supervision.id.get(), [this.GLOBAL_COMMANDS_RELATION]);
        return commands[0];
    }
    static async getMeasuresDetails(profileId) {
        const node = await this.getGlobalMeasureNode(profileId);
        if (!node)
            return {};
        return this._getNodeIntervalDetails(node.id.get());
    }
    static async getAlarmsDetails(profileId) {
        const node = await this.getGlobalAlarmNode(profileId);
        if (!node)
            return {};
        return this._getNodeIntervalDetails(node.id.get());
    }
    static async getCommandsDetails(profileId) {
        const node = await this.getGlobalMeasureNode(profileId);
        if (!node)
            return {};
        return {};
    }
    static async getGlobalSupervisionDetails(profileId) {
        return {
            measures: await this.getMeasuresDetails(profileId),
            alarms: await this.getAlarmsDetails(profileId),
            commands: await this.getCommandsDetails(profileId)
        };
    }
    ////////////////////////////////////////////////////////
    //                            PRIVATES                //
    ////////////////////////////////////////////////////////
    static async _getNodeIntervalDetails(nodeId) {
        const intervalsNodes = await this._getNodeIntervals(nodeId);
        const promises = intervalsNodes.map(async (el) => {
            return {
                monitoring: await this._getSharedAttribute(el),
                children: await this._getEndpointsObjectIds(el),
            };
        });
        return Promise.all(promises)
            .then((result) => {
            return result;
        })
            .catch((err) => {
            console.error(err);
            return [];
        });
    }
    static _getNodeIntervals(nodeId) {
        return spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(nodeId, []);
    }
    static async _getSharedAttribute(intervalNode) {
        const realNode = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(intervalNode.id.get());
        const attrs = await spinal_env_viewer_plugin_documentation_service_1.serviceDocumentation.getAttributesByCategory(realNode, "Supervision");
        const obj = {};
        for (let i = 0; i < attrs.length; i++) {
            const element = attrs[i];
            obj[element.label.get()] = element.value.get();
        }
        return obj;
    }
    static async _getEndpointsObjectIds(intervalNode) {
        const nodeId = intervalNode.id.get();
        const profilItems = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(nodeId, ["hasIntervalTime"]);
        const promises = profilItems.map(async (profilItem) => {
            return {
                instance: await this._getIDX(profilItem.id.get()),
                type: this._getBacnetObjectType(profilItem.type.get()),
            };
        });
        return Promise.all(promises).then((result) => {
            return _.flattenDeep(result);
        });
    }
    static async _getIDX(nodeId) {
        const realNode = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(nodeId);
        const attrs = await spinal_env_viewer_plugin_documentation_service_1.serviceDocumentation.getAttributesByCategory(realNode, "default");
        const found = attrs.find((attr) => attr.label.get() === "IDX");
        if (found)
            return parseInt(found.value.get()) + 1;
    }
}
exports.DeviceProfileUtilities = DeviceProfileUtilities;
DeviceProfileUtilities.DEVICE_PROFILE_CONTEXT_NAME = "deviceProfileContext";
DeviceProfileUtilities.CONTEXT_TO_ITEM_LIST_RELATION = "hasItemList";
DeviceProfileUtilities.ITEM_LIST_TO_ITEMS_RELATION = "hasItem";
DeviceProfileUtilities.INPUTS_RELATION = "hasInputs";
DeviceProfileUtilities.INPUT_RELATION = "hasInput";
DeviceProfileUtilities.OUTPUTS_RELATION = "hasOutputs";
DeviceProfileUtilities.OUTPUT_RELATION = "hasOutput";
DeviceProfileUtilities.GLOBAL_BACNET_VALUES_TYPE = "bacnetValues";
DeviceProfileUtilities.PROFIL_TO_BACNET_VALUES_RELATION = "hasBacnetValues";
DeviceProfileUtilities.GLOBAL_SUPERVISION_TYPE = "globalDeviceSupervison";
DeviceProfileUtilities.PROFIL_TO_GLOBAL_SUPERVISION_RELATION = "hasGlobalSupervision";
DeviceProfileUtilities.GLOBAL_MEASURES_RELATION = "hasGlobalMeasures";
DeviceProfileUtilities.GLOBAL_ALARMS_RELATION = "hasGlobalAlarms";
DeviceProfileUtilities.GLOBAL_COMMANDS_RELATION = "hasGlobalCommands";
DeviceProfileUtilities.MULTISTATE_VALUE_RELATION = "hasMultiStateValues";
DeviceProfileUtilities.ANALOG_VALUE_RELATION = "hasAnalogValues";
DeviceProfileUtilities.BINARY_VALUE_RELATION = "hasBinaryValues";
DeviceProfileUtilities.ITEMS_TO_SUPERVISION = "hasSupervisionNode";
DeviceProfileUtilities.SUPERVISION_TO_MEASURES = "hasMeasures";
DeviceProfileUtilities.MEASURE_TO_ITEMS = "hasMeasure";
DeviceProfileUtilities.BACNET_VALUES_TYPES = ["networkValue", "binaryValue", "analogValue", "multiStateValue"];
DeviceProfileUtilities.SUPERVISION_INTERVAL_TIME_TYPE = "supervisionIntervalTime";
DeviceProfileUtilities.profilsMaps = new Map();
exports.default = DeviceProfileUtilities;
//# sourceMappingURL=DeviceProfileUtilities.js.map