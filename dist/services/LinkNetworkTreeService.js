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
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinkNetworkTreeService = void 0;
const spinal_env_viewer_graph_service_1 = require("spinal-env-viewer-graph-service");
const DeviceProfileUtilities_1 = require("../utilities/DeviceProfileUtilities");
const constants_1 = require("../data/constants");
const spinal_env_viewer_plugin_documentation_service_1 = require("spinal-env-viewer-plugin-documentation-service");
const LinkBmsDevicesService_1 = require("./LinkBmsDevicesService");
const spinal_model_bmsnetwork_1 = require("spinal-model-bmsnetwork");
const childrenIds_1 = require("../utilities/childrenIds");
class LinkNetworkTreeService {
    static async createMaps(automateBims, profilItems) {
        let map = new Map();
        const promises = automateBims.map(async (el) => {
            return {
                key: el.id,
                values: await this._getFormatedValues(el, profilItems)
            };
        });
        const obj = await Promise.all(promises);
        for (const iterator of obj) {
            map.set(iterator.key, iterator.values);
        }
        return map;
    }
    static linkNodes(resultMaps, deviceProfilId) {
        const promises = [];
        resultMaps.forEach((value, key) => {
            promises.push(this.linkProfilToDevice(key, deviceProfilId, value.valids));
        });
        return Promise.all(promises);
    }
    static async linkProfilToDevice(automateId, deviceProfilId, itemsValids) {
        const profilLinked = await this.getProfilLinked(automateId);
        if (profilLinked) {
            // if(profilLinked === deviceProfilId) return;
            await this.unLinkDeviceToProfil(automateId, profilLinked);
        }
        return this._createRelationBetweenNodes(automateId, deviceProfilId, itemsValids);
    }
    static async linkAutomateItemToProfilItem(automateItemId, profilItemId) {
        const children = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(automateItemId, [constants_1.OBJECT_TO_BACNET_ITEM_RELATION]);
        if (children.length > 0) {
            const itemLinkedId = children[0].id.get();
            if (itemLinkedId === profilItemId)
                return;
            await this.unLinkAutomateItemToProfilItem(automateItemId, itemLinkedId);
        }
        try {
            return spinal_env_viewer_graph_service_1.SpinalGraphService.addChild(automateItemId, profilItemId, constants_1.OBJECT_TO_BACNET_ITEM_RELATION, spinal_env_viewer_graph_service_1.SPINAL_RELATION_PTR_LST_TYPE);
        }
        catch (error) {
        }
    }
    static async getProfilLinked(automateId) {
        const children = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(automateId, [constants_1.AUTOMATES_TO_PROFILE_RELATION]);
        return children.length > 0 ? children[0].id.get() : undefined;
    }
    ////
    // supprimer un profil d'un automate
    static async unLinkDeviceToProfil(automateId, argProfilId, removeAlsoBmsDevice = false) {
        let profilId = argProfilId;
        if (typeof profilId === "undefined") {
            profilId = await this.getProfilLinked(automateId);
        }
        if (!profilId)
            return;
        let deviceMap;
        if (removeAlsoBmsDevice)
            deviceMap = await this._getAutomateItemsMap(automateId, profilId);
        const itemsValids = await this._getAutomateItems(automateId);
        const promises = itemsValids.map(async (automateItem) => {
            return this.unLinkAutomateItemToProfilItem(automateItem.id);
        });
        return Promise.all(promises).then(async () => {
            await spinal_env_viewer_graph_service_1.SpinalGraphService.removeChild(automateId, profilId, constants_1.AUTOMATES_TO_PROFILE_RELATION, spinal_env_viewer_graph_service_1.SPINAL_RELATION_PTR_LST_TYPE);
            if (removeAlsoBmsDevice) {
                const bmsDevicesWithTheSameProfil = await this.getBmsDeviceWithTheSameProfil(automateId, profilId);
                const prom = bmsDevicesWithTheSameProfil.map(async (device) => {
                    const contextId = this.getBmsDeviceContextId(device);
                    return LinkBmsDevicesService_1.LinkBmsDeviceService.unLinkBmsDeviceToBimDevices(contextId, device.id.get(), automateId, profilId, deviceMap);
                });
                await Promise.all(prom);
            }
            return true;
        });
    }
    static async unLinkAutomateItemToProfilItem(automateItemId, profilItemId) {
        if (typeof profilItemId !== "undefined") {
            return spinal_env_viewer_graph_service_1.SpinalGraphService.removeChild(automateItemId, profilItemId, constants_1.OBJECT_TO_BACNET_ITEM_RELATION, spinal_env_viewer_graph_service_1.SPINAL_RELATION_PTR_LST_TYPE);
        }
        const children = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(automateItemId, [constants_1.OBJECT_TO_BACNET_ITEM_RELATION]);
        return Promise.all(children.map(el => spinal_env_viewer_graph_service_1.SpinalGraphService.removeChild(automateItemId, el.id.get(), constants_1.OBJECT_TO_BACNET_ITEM_RELATION, spinal_env_viewer_graph_service_1.SPINAL_RELATION_PTR_LST_TYPE)));
    }
    static async getDeviceAndProfilData(automateId, argProfilId) {
        var _a;
        const automateInfo = ((_a = spinal_env_viewer_graph_service_1.SpinalGraphService.getInfo(automateId)) === null || _a === void 0 ? void 0 : _a.get()) || {};
        const res = { valids: [], invalidAutomateItems: [], invalidProfileItems: [], automate: automateInfo };
        const profilId = argProfilId || await this.getProfilLinked(automateId);
        const automateItems = await this._getAutomateItems(automateId);
        let profilItems = await DeviceProfileUtilities_1.DeviceProfileUtilities.getItemsList(profilId);
        // const promises = automateItems.map(el => SpinalGraphService.getChildren(el.id,[this.OBJECT_TO_BACNET_ITEM_RELATION]));
        return this._waitForEach(automateItems, profilItems, res).then((result) => {
            res.invalidProfileItems = result;
            return res;
        });
    }
    static _getAutomateItemsMap(automateId, profilId) {
        const bimDeviceMap = new Map();
        return this.getDeviceAndProfilData(automateId, profilId).then((result) => {
            const promises = result.valids.map(async ({ automateItem, profileItem }) => {
                const attrs = await DeviceProfileUtilities_1.DeviceProfileUtilities.getMeasures(profileItem.id);
                for (const attr of attrs) {
                    attr.parentId = automateItem.id;
                    const key = `${attr.typeId}_${(parseInt(attr.IDX) + 1)}`;
                    const value = bimDeviceMap.get(key) || [];
                    value.push(attr);
                    bimDeviceMap.set(key, value);
                }
                return;
            });
            return Promise.all(promises).then(() => {
                return bimDeviceMap;
            });
        });
    }
    ////////////////////////////////////////////////////////////////////////////////////
    //                              private                                           //
    ////////////////////////////////////////////////////////////////////////////////////
    static _getFormatedValues(automateInfo, virtualAutomates) {
        return Promise.all([this._getAutomateItems(automateInfo.id), this._formatVirtualAutomates(virtualAutomates)])
            .then(([devices, profilItemsObj]) => {
            const res = { valids: [], invalidAutomateItems: [], invalidProfileItems: [], automate: automateInfo };
            for (const device of devices) {
                const namingConvention = device.namingConvention;
                if (!namingConvention) {
                    res.invalidAutomateItems.push(device);
                    continue;
                }
                let found = profilItemsObj[namingConvention];
                if (found) {
                    // comment the line bellow to allow multiple automate items to be linked to the same profil item if they have the same naming convention
                    // delete profilItemsObj[device.namingConvention]; 
                    res.valids.push({ automateItem: device, profileItem: found });
                    console.log("found", device.name, found.name);
                }
                else {
                    res.invalidAutomateItems.push(device);
                }
            }
            // 
            res.invalidProfileItems = Object.keys(profilItemsObj).map(key => profilItemsObj[key]);
            return res;
        });
    }
    static _getAutomateItems(automateId) {
        return spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(automateId, [constants_1.NETWORK_BIMOJECT_RELATION]).then((bimObjects) => {
            const promises = bimObjects.map(async (el) => {
                const temp = el.get();
                temp.namingConvention = await this._getNamingConvention(temp.id, constants_1.ATTRIBUTE_CATEGORY);
                return temp;
            });
            return Promise.all(promises);
        });
    }
    static _formatVirtualAutomates(profilItems) {
        const object = {};
        const promises = profilItems.map(async (temp) => {
            const namingConvention = await this._getNamingConvention(temp.id, constants_1.ATTRIBUTE_CATEGORY);
            if (namingConvention) {
                namingConvention.split("/").forEach(namingC => {
                    const tempCopy = Object.assign({}, temp);
                    tempCopy.namingConvention = namingC.trim().toLowerCase();
                    object[namingC.trim().toLowerCase()] = tempCopy;
                });
            }
            return;
            // temp.namingConvention = namingConvention;
            // return object[namingConvention] = temp;
        });
        return Promise.all(promises).then(() => {
            return object;
        });
    }
    // old version of _formatVirtualAutomates
    static _formatVirtualAutomatesWithOutSplit(profilItems) {
        const object = {};
        const promises = profilItems.map(async (temp) => {
            const namingConvention = await this._getNamingConvention(temp.id, constants_1.ATTRIBUTE_CATEGORY);
            temp.namingConvention = namingConvention;
            return object[namingConvention] = temp;
        });
        return Promise.all(promises).then(() => {
            return object;
        });
    }
    // public static _formatVirtualAutomates(profilItems: Array<INodeRefObj>): Promise<{ [key: string]: INodeRefObj[] }> {
    //    const obj = {};
    //    const promises = profilItems.map(async temp => {
    //       temp.namingConvention = await this._getNamingConvention(temp.id, ATTRIBUTE_CATEGORY);
    //       if(obj[temp.namingConvention]) obj[temp.namingConvention].push(temp);
    //       else obj[temp.namingConvention] = [temp];
    //       return temp;
    //    })
    //    return Promise.all(promises).then((result) => {
    //       return obj;
    //    })
    // }
    static async _getNamingConvention(nodeId, categoryName) {
        const realNode = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(nodeId);
        if (realNode) {
            const attributes = await spinal_env_viewer_plugin_documentation_service_1.serviceDocumentation.getAttributesByCategory(realNode, categoryName);
            if (attributes && attributes.length > 0) {
                const attr = attributes.find(el => el.label.get().trim().toLowerCase() === "namingConvention".toLocaleLowerCase());
                if (attr) {
                    const value = attr.value.get();
                    return value.toString().trim().toLowerCase();
                }
            }
        }
    }
    static _createRelationBetweenNodes(automateId, deviceProfilId, itemsValids) {
        const promises = itemsValids.map(({ automateItem, profileItem }) => {
            return this.linkAutomateItemToProfilItem(automateItem.id, profileItem.id);
        });
        return Promise.all(promises).then((result) => {
            return spinal_env_viewer_graph_service_1.SpinalGraphService.addChild(automateId, deviceProfilId, constants_1.AUTOMATES_TO_PROFILE_RELATION, spinal_env_viewer_graph_service_1.SPINAL_RELATION_PTR_LST_TYPE);
        });
    }
    static _waitForEach(automateItems, argProfilItems, res) {
        let profilItems = argProfilItems;
        const promises = automateItems.map(async (automateItem) => {
            const children = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(automateItem.id, [constants_1.OBJECT_TO_BACNET_ITEM_RELATION]);
            const child = children[0] && children[0].get();
            if (child) {
                res.valids.push({ automateItem, profileItem: child });
                profilItems = profilItems.filter(el => {
                    if (el.id !== child.id) {
                        return true;
                    }
                    return false;
                });
            }
            else {
                res.invalidAutomateItems.push(automateItem);
            }
            return true;
        });
        return Promise.all(promises).then(() => {
            return profilItems;
        });
    }
    static async getBmsDeviceWithTheSameProfil(bimDeviceId, profilId) {
        const bmsDevices = await spinal_env_viewer_graph_service_1.SpinalGraphService.getChildren(bimDeviceId, [spinal_model_bmsnetwork_1.SpinalBmsDevice.relationName]);
        // console.log("bmsDevices", bmsDevices)
        // (a device past 256 children does not list them with its node on a converted hub: asked to the hub)
        const idsOfDevices = await Promise.all(bmsDevices.map(device => (0, childrenIds_1.childrenIdsOfId)(device.id.get())));
        return bmsDevices.filter((device, index) => {
            const ids = idsOfDevices[index];
            // console.log("ids", ids, profilId);
            return ids.findIndex(id => id === profilId) !== -1;
        });
    }
    static getBmsDeviceContextId(nodeRef) {
        const contextIds = nodeRef.contextIds.values();
        return Array.from(contextIds).find(id => {
            const realNode = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(id);
            return realNode.getType().get() === "Network";
        });
    }
}
exports.default = LinkNetworkTreeService;
exports.LinkNetworkTreeService = LinkNetworkTreeService;
//# sourceMappingURL=LinkNetworkTreeService.js.map