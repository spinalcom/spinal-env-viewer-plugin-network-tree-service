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
exports.childrenIdsOf = childrenIdsOf;
exports.childrenIdsOfId = childrenIdsOfId;
const spinal_env_viewer_graph_service_1 = require("spinal-env-viewer-graph-service");
/**
 * The info.id of every child of a node, on every line of spinal-model-graph. The synchronous getChildrenIds() answers
 * on a hub not converted, and with spinal-model-graph 4 on a converted hub when the node's relations are listed with
 * it (256 children or less, --graph-list-max of the hub); past that it throws SpinalGraphDataError
 * 'children-not-listed' and the ids of that relation are asked to the hub (getChildrenIdsAsync, nothing loaded).
 */
async function childrenIdsOf(node) {
    try {
        return node.getChildrenIds();
    }
    catch (error) {
        if (!error || error.code !== 'children-not-listed')
            throw error;
    }
    const ids = [];
    for (const name of node.getRelationNames()) {
        const relation = node._getRelation(name);
        if (!relation)
            continue;
        if (typeof relation.getChildrenIdsAsync === 'function')
            ids.push(...(await relation.getChildrenIdsAsync()));
        else
            ids.push(...relation.getChildrenIds());
    }
    return ids;
}
/**
 * SpinalGraphService.getChildrenIds(nodeId) on every layout: the same answer for a node the graph service has
 * (registered) on a hub not converted, the ids asked to the hub past 256 children on a converted hub. A node the
 * service does not have gives what the service gives (undefined).
 */
async function childrenIdsOfId(nodeId) {
    const node = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(nodeId);
    if (!node)
        return spinal_env_viewer_graph_service_1.SpinalGraphService.getChildrenIds(nodeId);
    return childrenIdsOf(node);
}
//# sourceMappingURL=childrenIds.js.map