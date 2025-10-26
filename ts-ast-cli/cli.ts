#!/usr/bin/env -S deno run --allow-read --allow-write

import { getCompilerApi } from "./compiler/getCompilerApi.ts";
import { createSourceFile } from "./compiler/createSourceFile.ts";
import { serializeAST } from "./serializer.ts";
import { TreeMode } from "./types/index.ts";
import type { ScriptKind, ScriptTarget } from "./compiler/CompilerApi.ts";

async function main() {
  const args = Deno.args;

  // Parse flags and file arguments
  let propertiesEnabled = false;  // Default: properties OFF for minimal output
  const fileArgs: string[] = [];
  
  for (const arg of args) {
    if (arg === '--enable-properties') {
      propertiesEnabled = true;
    } else if (arg === '--disable-properties') {
      propertiesEnabled = false;
    } else {
      fileArgs.push(arg);
    }
  }

  if (fileArgs.length === 0) {
    console.error("Usage: deno run --allow-read --allow-write cli.ts [--enable-properties] <input-file> [output-file]");
    console.error("");
    console.error("Examples:");
    console.error("  deno run --allow-read --allow-write cli.ts input/script.ts output/script_ts.json");
    console.error("  deno run --allow-read --allow-write cli.ts --enable-properties input/script.ts output/script_ts.json");
    console.error("");
    console.error("Options:");
    console.error("  --enable-properties   Include detailed node properties (default: disabled)");
    console.error("  --disable-properties  Explicitly disable properties (default behavior)");
    Deno.exit(1);
  }

  const inputFile = fileArgs[0];
  const outputFile = fileArgs[1] || undefined;

  try {
    // Read input file
    const code = await Deno.readTextFile(inputFile);

    // Determine script kind from file extension
    const ext = inputFile.split(".").pop()?.toLowerCase();
    const scriptKind = getScriptKindFromExtension(ext);

    // Load TypeScript compiler API
    const compilerPackageName = "typescript" as any; // Use default/latest
    const api = await getCompilerApi(compilerPackageName);

    // Parse the source file
    const scriptTarget: ScriptTarget = 99; // Latest
    const { sourceFile, bindingTools } = createSourceFile(
      api,
      code,
      scriptTarget,
      scriptKind,
    );

    // Enable binding - call bindingTools to get type checker
    const binding = bindingTools();

    // Serialize to JSON with flags
    const output = serializeAST(
      api, 
      sourceFile, 
      TreeMode.forEachChild,
      true, // bindingEnabled
      binding,
      propertiesEnabled  // ← ADDED: Pass properties flag
    );
    const jsonOutput = JSON.stringify(output, null, 2);

    // Write output
    if (outputFile) {
      await Deno.writeTextFile(outputFile, jsonOutput);
      console.log(`✅ Successfully parsed and wrote to: ${outputFile}`);
      console.log(`📊 Total nodes: ${output.nodes.length}`);
      console.log(`📝 Script kind: ${output.metadata.scriptKind}`);
      console.log(`🎯 TypeScript version: ${output.metadata.tsVersion}`);
      console.log(`🔗 Binding: ${output.metadata.bindingEnabled ? 'enabled' : 'disabled'}`);
      console.log(`📦 Properties: ${output.metadata.propertiesEnabled ? 'enabled' : 'disabled'}`);  // ← ADDED
      
      // Show file size info
      const stats = await Deno.stat(outputFile);
      const sizeKB = (stats.size / 1024).toFixed(2);
      console.log(`💾 Output size: ${sizeKB} KB`);
    } else {
      console.log(jsonOutput);
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    Deno.exit(1);
  }
}

function getScriptKindFromExtension(ext: string | undefined): ScriptKind {
  // ScriptKind enum values from TypeScript
  switch (ext) {
    case "js":
      return 1; // JS
    case "jsx":
      return 2; // JSX
    case "ts":
      return 3; // TS
    case "tsx":
      return 4; // TSX
    case "json":
      return 6; // JSON
    default:
      return 0; // Unknown (will auto-detect)
  }
}

if (import.meta.main) {
  main();
}