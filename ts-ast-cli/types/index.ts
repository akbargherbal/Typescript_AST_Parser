export enum TreeMode {
  forEachChild,
  getChildren,
}

export interface SerializedNode {
  id: string;
  kind: number;
  kindName: string;
  pos: number;
  end: number;
  text: string;
  depth: number;
  parentId: string | null;
  childIds: string[];
  properties: Record<string, any>;
}

export interface SerializedOutput {
  metadata: {
    tsVersion: string;
    scriptKind: string;
    scriptTarget: string;
    treeMode: string;
    bindingEnabled: boolean;
    propertiesEnabled: boolean;  // ← ADDED: Track properties flag
  };
  sourceFile: {
    fileName: string;
    text: string;
    languageVersion: number;
  };
  nodes: SerializedNode[];
}