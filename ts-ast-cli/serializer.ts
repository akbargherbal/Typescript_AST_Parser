import CircularJson from "circular-json";
import type { CompilerApi, Node, SourceFile, TypeChecker, Program } from "./compiler/CompilerApi.ts";
import { getChildrenFunction } from "./compiler/getChildrenFunction.ts";
import { getStartSafe } from "./compiler/getStartSafe.ts";
import type { SerializedNode, SerializedOutput } from "./types/index.ts";
import { TreeMode } from "./types/index.ts";
import { enumUtils, getSyntaxKindName } from "./utils/index.ts";

export function serializeAST(
  api: CompilerApi,
  sourceFile: SourceFile,
  treeMode: TreeMode = TreeMode.forEachChild,
  bindingEnabled: boolean = false,
  bindingTools?: { typeChecker: TypeChecker; program: Program },
  propertiesEnabled: boolean = false  // ← ADDED: Default false for minimal output
): SerializedOutput {
  const nodeMap = new Map<Node, string>();
  const nodes: SerializedNode[] = [];
  let nodeCounter = 0;

  const getChildrenFunc = getChildrenFunction(treeMode, sourceFile);
  const typeChecker = bindingEnabled && bindingTools ? bindingTools.typeChecker : undefined;

  // First pass: assign IDs to all nodes
  function assignIds(node: Node) {
    const id = `node_${nodeCounter++}`;
    nodeMap.set(node, id);
    const children = getChildrenFunc(node);
    for (const child of children) {
      assignIds(child);
    }
  }

  assignIds(sourceFile);

  // Second pass: serialize all nodes
  function serializeNode(node: Node, depth: number, parentId: string | null) {
    const id = nodeMap.get(node)!;
    const children = getChildrenFunc(node);
    const childIds = children.map((child) => nodeMap.get(child)!);

    const serialized: SerializedNode = {
      id,
      kind: node.kind,
      kindName: getSyntaxKindName(api, node.kind),
      pos: node.pos,
      end: node.end,
      text: node.getText(sourceFile),
      depth,
      parentId,
      childIds,
      properties: propertiesEnabled ? extractProperties(node) : {},  // ← MODIFIED: Conditional extraction
    };

    nodes.push(serialized);

    // Recursively serialize children
    for (const child of children) {
      serializeNode(child, depth + 1, id);
    }
  }

  function extractProperties(node: Node): Record<string, any> {
    const properties: Record<string, any> = {};

    // Extract key properties
    const keys = Object.keys(node);
    const disallowedKeys = new Set([
      "parent",
      "_children",
      "symbol",
      "nextContainer",
      "transformFlags",
    ]);

    for (const key of keys) {
      if (disallowedKeys.has(key)) {
        continue;
      }

      const value = (node as any)[key];

      // Skip functions and undefined values
      if (typeof value === "function" || value === undefined) {
        continue;
      }

      // Handle special cases
      if (key === "kind") {
        properties[key] = {
          value: value,
          name: getSyntaxKindName(api, value),
        };
      } else if (key === "flags" && typeof value === "number") {
        properties[key] = {
          value: value,
          flags: enumUtils.getEnumFlagLines(api.NodeFlags, value),
        };
      } else if (key === "modifierFlagsCache" && typeof value === "number") {
        properties[key] = {
          value: value,
          flags: enumUtils.getEnumFlagLines(api.ModifierFlags, value),
        };
      } else if (key === "pos" || key === "end") {
        const { line, character } = sourceFile.getLineAndCharacterOfPosition(
          value,
        );
        properties[key] = {
          value: value,
          line: line + 1,
          column: character + 1,
        };
      } else if (isTsNode(value)) {
        // Reference to another node - use ID
        properties[key] = {
          nodeRef: nodeMap.get(value) || null,
        };
      } else if (Array.isArray(value)) {
        // Handle arrays
        if (value.length === 0) {
          properties[key] = [];
        } else if (value.every((v) => isTsNode(v))) {
          // Array of nodes - use IDs
          properties[key] = value.map((v) => ({
            nodeRef: nodeMap.get(v) || null,
          }));
        } else {
          // Try to serialize the array
          try {
            properties[key] = JSON.parse(CircularJson.stringify(value));
          } catch {
            properties[key] = "[Unable to serialize]";
          }
        }
      } else if (typeof value === "object" && value !== null) {
        // Try to serialize objects
        try {
          const serialized = CircularJson.stringify(value);
          properties[key] = JSON.parse(serialized);
        } catch {
          properties[key] = "[Complex object]";
        }
      } else {
        // Primitive values
        properties[key] = value;
      }
    }

    // Add type information if binding is enabled
    if (typeChecker && bindingEnabled) {
      try {
        const symbol = typeChecker.getSymbolAtLocation(node);
        if (symbol) {
          properties._symbol = {
            name: symbol.name,
            flags: symbol.flags,
            declarations: symbol.declarations?.length || 0,
          };
        }

        const type = typeChecker.getTypeAtLocation(node);
        if (type) {
          properties._type = {
            flags: type.flags,
            typeString: typeChecker.typeToString(type),
          };
        }
      } catch {
        // Type checking might fail for some nodes, that's OK
      }
    }

    return properties;
  }

  function isTsNode(value: any): value is Node {
    return (
      typeof value === "object" &&
      value !== null &&
      typeof value.kind === "number" &&
      typeof value.pos === "number" &&
      typeof value.end === "number"
    );
  }

  // Start serialization from root
  serializeNode(sourceFile, 0, null);

  return {
    metadata: {
      tsVersion: api.version,
      scriptKind: getScriptKindName(api, sourceFile.scriptKind),
      scriptTarget: getScriptTargetName(api, sourceFile.languageVersion),
      treeMode: treeMode === TreeMode.forEachChild
        ? "forEachChild"
        : "getChildren",
      bindingEnabled: bindingEnabled,
      propertiesEnabled: propertiesEnabled,  // ← ADDED: Track properties flag
    },
    sourceFile: {
      fileName: sourceFile.fileName,
      text: sourceFile.text,
      languageVersion: sourceFile.languageVersion,
    },
    nodes,
  };
}

function getScriptKindName(api: CompilerApi, scriptKind: number): string {
  const kinds: Record<number, string> = {
    0: "Unknown",
    1: "JS",
    2: "JSX",
    3: "TS",
    4: "TSX",
    5: "External",
    6: "JSON",
    7: "Deferred",
  };
  return kinds[scriptKind] || "Unknown";
}

function getScriptTargetName(api: CompilerApi, target: number): string {
  const targets: Record<number, string> = {
    0: "ES3",
    1: "ES5",
    2: "ES2015",
    3: "ES2016",
    4: "ES2017",
    5: "ES2018",
    6: "ES2019",
    7: "ES2020",
    8: "ES2021",
    9: "ES2022",
    10: "ES2023",
    99: "ESNext",
  };
  return targets[target] || "Unknown";
}