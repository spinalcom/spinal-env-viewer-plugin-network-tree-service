/**
 * The info.id of every child of a node, on every line of spinal-model-graph. The synchronous getChildrenIds() answers
 * on a hub not converted, and with spinal-model-graph 4 on a converted hub when the node's relations are listed with
 * it (256 children or less, --graph-list-max of the hub); past that it throws SpinalGraphDataError
 * 'children-not-listed' and the ids of that relation are asked to the hub (getChildrenIdsAsync, nothing loaded).
 */
export declare function childrenIdsOf(node: any): Promise<string[]>;
/**
 * SpinalGraphService.getChildrenIds(nodeId) on every layout: the same answer for a node the graph service has
 * (registered) on a hub not converted, the ids asked to the hub past 256 children on a converted hub. A node the
 * service does not have gives what the service gives (undefined).
 */
export declare function childrenIdsOfId(nodeId: string): Promise<string[]>;
