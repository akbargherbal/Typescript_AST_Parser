#!/usr/bin/env -S deno run --allow-read --allow-write

/**
 * Parses all test files in the input/ directory and writes JSON to output/
 */

import { getCompilerApi } from "./compiler/getCompilerApi.ts";
import { createSourceFile } from "./compiler/createSourceFile.ts";
import { serializeAST } from "./serializer.ts";
import { TreeMode } from "./types/index.ts";
import type { ScriptKind, ScriptTarget } from "./compiler/CompilerApi.ts";

const INPUT_DIR = "./input";
const OUTPUT_DIR = "./output";

async function ensureDir(dir: string) {
  try {
    await Deno.mkdir(dir, { recursive: true });
  } catch (error) {
    if (!(error instanceof Deno.errors.AlreadyExists)) {
      throw error;
    }
  }
}

async function main() {
  // Parse flags
  let propertiesEnabled = false;  // Default: properties OFF for minimal output
  
  for (const arg of Deno.args) {
    if (arg === '--enable-properties') {
      propertiesEnabled = true;
    } else if (arg === '--disable-properties') {
      propertiesEnabled = false;
    }
  }

  console.log("🚀 Starting batch processing...");
  console.log(`📦 Properties: ${propertiesEnabled ? 'enabled' : 'disabled'}\n`);

  // Ensure output directory exists
  await ensureDir(OUTPUT_DIR);

  // Get all files in input directory
  const files: string[] = [];
  for await (const entry of Deno.readDir(INPUT_DIR)) {
    if (entry.isFile) {
      const ext = entry.name.split(".").pop()?.toLowerCase();
      if (["js", "jsx", "ts", "tsx"].includes(ext || "")) {
        files.push(entry.name);
      }
    }
  }

  if (files.length === 0) {
    console.log("⚠️  No .js, .jsx, .ts, or .tsx files found in input/ directory");
    return;
  }

  console.log(`📁 Found ${files.length} file(s) to process:\n`);

  // Load TypeScript compiler API once
  const compilerPackageName = "typescript" as any;
  const api = await getCompilerApi(compilerPackageName);
  const scriptTarget: ScriptTarget = 99; // Latest

  // Process each file
  const results = [];
  for (const fileName of files) {
    const inputPath = `${INPUT_DIR}/${fileName}`;
    const baseName = fileName.substring(0, fileName.lastIndexOf("."));
    const ext = fileName.split(".").pop()?.toLowerCase();
    const outputPath = `${OUTPUT_DIR}/${baseName}_${ext}.json`;

    try {
      console.log(`⚙️  Processing: ${fileName}`);

      // Read and parse
      const code = await Deno.readTextFile(inputPath);
      const scriptKind = getScriptKindFromExtension(ext);
      const { sourceFile, bindingTools } = createSourceFile(api, code, scriptTarget, scriptKind);

      // Enable binding - call bindingTools to get type checker
      const binding = bindingTools();

      // Serialize with flags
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
      await Deno.writeTextFile(outputPath, jsonOutput);

      // Get file size
      const stats = await Deno.stat(outputPath);
      const sizeKB = (stats.size / 1024).toFixed(2);

      results.push({
        file: fileName,
        success: true,
        nodes: output.nodes.length,
        outputPath,
        sizeKB: parseFloat(sizeKB),
      });

      console.log(`   ✅ Success! ${output.nodes.length} nodes → ${outputPath} (${sizeKB} KB)\n`);
    } catch (error) {
      results.push({
        file: fileName,
        success: false,
        error: error.message,
      });
      console.error(`   ❌ Error: ${error.message}\n`);
    }
  }

  // Summary
  console.log("=".repeat(60));
  console.log("📊 SUMMARY");
  console.log("=".repeat(60));
  
  const successful = results.filter((r) => r.success);
  const failed = results.filter((r) => !r.success);

  console.log(`✅ Successful: ${successful.length}`);
  console.log(`❌ Failed: ${failed.length}`);
  console.log(`📁 Total: ${results.length}\n`);

  if (successful.length > 0) {
    console.log("Successful files:");
    const totalSize = successful.reduce((sum, r) => sum + (r.sizeKB || 0), 0);
    for (const result of successful) {
      console.log(`  • ${result.file} (${result.nodes} nodes, ${result.sizeKB} KB)`);
    }
    console.log(`\n💾 Total output size: ${totalSize.toFixed(2)} KB`);
    console.log();
  }

  if (failed.length > 0) {
    console.log("Failed files:");
    for (const result of failed) {
      console.log(`  • ${result.file}: ${result.error}`);
    }
    console.log();
  }

  console.log(`📂 Output directory: ${OUTPUT_DIR}/`);
  console.log(`📦 Properties: ${propertiesEnabled ? 'enabled' : 'disabled'}`);
}

function getScriptKindFromExtension(ext: string | undefined): ScriptKind {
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
      return 0; // Unknown
  }
}

if (import.meta.main) {
  main();
}