#!/usr/bin/env -S deno run --allow-read

/**
 * Validates the JSON output from the parser
 * Checks for common issues and data integrity
 */

interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    totalNodes: number;
    maxDepth: number;
    nodeKinds: Record<string, number>;
    orphanNodes: number;
    invalidRefs: number;
  };
}

async function validateJSON(filePath: string): Promise<ValidationResult> {
  const result: ValidationResult = {
    valid: true,
    errors: [],
    warnings: [],
    stats: {
      totalNodes: 0,
      maxDepth: 0,
      nodeKinds: {},
      orphanNodes: 0,
      invalidRefs: 0,
    },
  };

  try {
    // 1. Check if file exists and is readable
    const text = await Deno.readTextFile(filePath);

    // 2. Check if valid JSON
    let data: any;
    try {
      data = JSON.parse(text);
    } catch (e) {
      result.valid = false;
      result.errors.push(`Invalid JSON: ${e.message}`);
      return result;
    }

    // 3. Check required top-level fields
    if (!data.metadata) {
      result.errors.push("Missing 'metadata' field");
      result.valid = false;
    }
    if (!data.sourceFile) {
      result.errors.push("Missing 'sourceFile' field");
      result.valid = false;
    }
    if (!data.nodes || !Array.isArray(data.nodes)) {
      result.errors.push("Missing or invalid 'nodes' array");
      result.valid = false;
      return result;
    }

    // 4. Check metadata
    if (data.metadata) {
      const required = ["tsVersion", "scriptKind", "scriptTarget", "treeMode"];
      for (const field of required) {
        if (!data.metadata[field]) {
          result.warnings.push(`Missing metadata.${field}`);
        }
      }
    }

    // 5. Check sourceFile
    if (data.sourceFile) {
      if (!data.sourceFile.text) {
        result.warnings.push("sourceFile.text is empty");
      }
      if (!data.sourceFile.fileName) {
        result.warnings.push("sourceFile.fileName is missing");
      }
    }

    // 6. Analyze nodes
    const nodes = data.nodes;
    result.stats.totalNodes = nodes.length;

    if (nodes.length === 0) {
      result.errors.push("No nodes found in output");
      result.valid = false;
      return result;
    }

    // Create node ID lookup
    const nodeIds = new Set<string>();
    for (const node of nodes) {
      nodeIds.add(node.id);
    }

    // Check each node
    for (const node of nodes) {
      // Required fields
      if (!node.id) {
        result.errors.push("Node missing 'id' field");
        result.valid = false;
      }
      if (typeof node.kind !== "number") {
        result.errors.push(`Node ${node.id}: 'kind' must be a number`);
        result.valid = false;
      }
      if (!node.kindName) {
        result.warnings.push(`Node ${node.id}: missing 'kindName'`);
      }
      if (typeof node.pos !== "number" || typeof node.end !== "number") {
        result.errors.push(`Node ${node.id}: invalid pos/end`);
        result.valid = false;
      }
      if (node.pos > node.end) {
        result.errors.push(`Node ${node.id}: pos > end (${node.pos} > ${node.end})`);
        result.valid = false;
      }

      // Track depth
      if (typeof node.depth === "number") {
        result.stats.maxDepth = Math.max(result.stats.maxDepth, node.depth);
      }

      // Track kind distribution
      if (node.kindName) {
        result.stats.nodeKinds[node.kindName] = (result.stats.nodeKinds[node.kindName] || 0) + 1;
      }

      // Check parent reference
      if (node.parentId !== null && !nodeIds.has(node.parentId)) {
        result.errors.push(`Node ${node.id}: references invalid parent ${node.parentId}`);
        result.stats.invalidRefs++;
        result.valid = false;
      }

      // Check child references
      if (Array.isArray(node.childIds)) {
        for (const childId of node.childIds) {
          if (!nodeIds.has(childId)) {
            result.errors.push(`Node ${node.id}: references invalid child ${childId}`);
            result.stats.invalidRefs++;
            result.valid = false;
          }
        }
      }

      // Check if node has parent (except root)
      if (node.depth > 0 && node.parentId === null) {
        result.warnings.push(`Node ${node.id}: depth > 0 but no parent`);
        result.stats.orphanNodes++;
      }
    }

    // 7. Check root node
    const rootNode = nodes[0];
    if (!rootNode) {
      result.errors.push("No root node found");
      result.valid = false;
    } else {
      if (rootNode.parentId !== null) {
        result.errors.push("Root node should have parentId: null");
        result.valid = false;
      }
      if (rootNode.depth !== 0) {
        result.errors.push("Root node should have depth: 0");
        result.valid = false;
      }
      if (rootNode.kindName !== "SourceFile") {
        result.warnings.push(`Root node kindName is '${rootNode.kindName}', expected 'SourceFile'`);
      }
    }

    // 8. Performance warnings
    if (nodes.length > 10000) {
      result.warnings.push(`Large number of nodes: ${nodes.length} (may be slow to process)`);
    }

    const jsonSize = text.length;
    const sourceSize = data.sourceFile?.text?.length || 0;
    if (jsonSize > sourceSize * 100) {
      result.warnings.push(
        `Very large output: JSON is ${Math.round(jsonSize / sourceSize)}x larger than source`
      );
    }
  } catch (error) {
    result.valid = false;
    result.errors.push(`Validation error: ${error.message}`);
  }

  return result;
}

async function main() {
  const args = Deno.args;

  if (args.length === 0) {
    console.log("Usage: deno run --allow-read validate_output.ts <json-file> [json-file2 ...]");
    console.log("       deno run --allow-read validate_output.ts output/*.json");
    Deno.exit(1);
  }

  console.log("🔍 Validating JSON output files...\n");

  const results = [];
  for (const filePath of args) {
    console.log(`📄 Checking: ${filePath}`);

    const result = await validateJSON(filePath);
    results.push({ filePath, result });

    // Print immediate feedback
    if (result.valid) {
      console.log(`   ✅ Valid (${result.stats.totalNodes} nodes, max depth ${result.stats.maxDepth})`);
    } else {
      console.log(`   ❌ Invalid (${result.errors.length} errors)`);
    }

    if (result.warnings.length > 0) {
      console.log(`   ⚠️  ${result.warnings.length} warning(s)`);
    }
    console.log();
  }

  // Summary
  console.log("=" .repeat(60));
  console.log("📊 VALIDATION SUMMARY");
  console.log("=" .repeat(60));

  const validCount = results.filter((r) => r.result.valid).length;
  const invalidCount = results.length - validCount;

  console.log(`✅ Valid: ${validCount}`);
  console.log(`❌ Invalid: ${invalidCount}`);
  console.log(`📁 Total: ${results.length}\n`);

  // Details for invalid files
  if (invalidCount > 0) {
    console.log("❌ Errors found:");
    for (const { filePath, result } of results) {
      if (!result.valid) {
        console.log(`\n${filePath}:`);
        for (const error of result.errors) {
          console.log(`  • ${error}`);
        }
      }
    }
    console.log();
  }

  // Warnings
  const filesWithWarnings = results.filter((r) => r.result.warnings.length > 0);
  if (filesWithWarnings.length > 0) {
    console.log("⚠️  Warnings:");
    for (const { filePath, result } of filesWithWarnings) {
      console.log(`\n${filePath}:`);
      for (const warning of result.warnings) {
        console.log(`  • ${warning}`);
      }
    }
    console.log();
  }

  // Stats
  console.log("📊 Statistics:");
  for (const { filePath, result } of results) {
    if (result.valid) {
      console.log(`\n${filePath}:`);
      console.log(`  Nodes: ${result.stats.totalNodes}`);
      console.log(`  Max Depth: ${result.stats.maxDepth}`);
      console.log(`  Unique Kinds: ${Object.keys(result.stats.nodeKinds).length}`);

      // Top 5 most common kinds
      const topKinds = Object.entries(result.stats.nodeKinds)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
      console.log(`  Top Kinds:`);
      for (const [kind, count] of topKinds) {
        console.log(`    - ${kind}: ${count}`);
      }
    }
  }

  // Exit code
  Deno.exit(invalidCount > 0 ? 1 : 0);
}

if (import.meta.main) {
  main();
}
