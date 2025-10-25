# TypeScript AST CLI Parser

A command-line tool that parses TypeScript/JavaScript code and outputs structured AST data as JSON, extracted from [ts-ast-viewer](https://github.com/dsherret/ts-ast-viewer).

## 🚀 Quick Start

### Prerequisites

- [Deno](https://deno.land/) installed (v1.30+)

### Installation

```bash
# Clone the repository (or create the directory structure)
cd ts-ast-cli

# No installation needed - Deno handles dependencies automatically!
```

## 📋 Usage

### Parse a Single File

```bash
# Parse and output to stdout
deno task parse input/script.ts

# Parse and save to file
deno task parse input/script.ts output/script_ts.json
```

### Parse All Test Files

```bash
# Automatically parse all .js, .jsx, .ts, .tsx files in input/ directory
deno task parse-all
```

This will:
- Read all files from `input/` directory
- Parse each file using TypeScript compiler
- Output JSON to `output/` directory with naming pattern: `{basename}_{ext}.json`

## 📁 Project Structure

```
ts-ast-cli/
├── cli.ts                  # Single file parser
├── parse_all.ts           # Batch processor
├── serializer.ts          # AST → JSON serialization
├── deno.jsonc             # Deno configuration
├── types/
│   └── index.ts           # TypeScript type definitions
├── compiler/              # (copied from ts-ast-viewer)
│   ├── CompilerApi.ts
│   ├── createSourceFile.ts
│   ├── getChildrenFunction.ts
│   └── ...
├── utils/                 # (copied from ts-ast-viewer)
│   ├── getSyntaxKindName.ts
│   ├── enumUtils.ts
│   └── ...
├── input/                 # Test input files
│   ├── script.js
│   ├── script.jsx
│   ├── script.ts
│   └── script.tsx
└── output/                # Generated JSON files (created automatically)
    ├── script_js.json
    ├── script_jsx.json
    ├── script_ts.json
    └── script_tsx.json
```

## 📊 Output Format

The JSON output includes:

```json
{
  "metadata": {
    "tsVersion": "5.9.0",
    "scriptKind": "TS",
    "scriptTarget": "ESNext",
    "treeMode": "forEachChild",
    "bindingEnabled": false
  },
  "sourceFile": {
    "fileName": "/ts-ast-viewer.ts",
    "text": "...",
    "languageVersion": 99
  },
  "nodes": [
    {
      "id": "node_0",
      "kind": 311,
      "kindName": "SourceFile",
      "pos": 0,
      "end": 1234,
      "text": "...",
      "depth": 0,
      "parentId": null,
      "childIds": ["node_1", "node_2"],
      "properties": { ... }
    }
  ]
}
```

### Key Features:

- **Complete AST tree** with all nodes
- **Node relationships** via parent/child IDs
- **Syntax kind names** (human-readable)
- **Position information** (line, column, pos, end)
- **Node properties** (flags, modifiers, etc.)
- **Circular reference handling** (nodes reference each other by ID)

## 🎯 Supported File Types

- `.js` - JavaScript
- `.jsx` - JavaScript with JSX
- `.ts` - TypeScript
- `.tsx` - TypeScript with JSX

Auto-detection based on file extension.

## 🔧 Advanced Usage

### Direct Command Line

```bash
# Single file
deno run --allow-read --allow-write cli.ts input/script.ts output/script_ts.json

# Batch processing
deno run --allow-read --allow-write parse_all.ts
```

### Permissions

The tool requires:
- `--allow-read` - To read input files
- `--allow-write` - To write output JSON files

## 🐛 Troubleshooting

### "Module not found" errors

Make sure you've copied all required files from ts-ast-viewer:
- `compiler/` directory (all files)
- `utils/` directory (all files)

### "Permission denied" errors

Ensure you're running with `--allow-read` and `--allow-write` flags.

### Parse errors

Check that your input file is valid TypeScript/JavaScript. The parser will output specific error messages.

## 📝 Example Output

See the `output/` directory after running `deno task parse-all` for examples of parsed AST JSON.

## 🎓 Understanding the Output

Each node in the output has:

- **id**: Unique identifier (e.g., "node_0")
- **kind**: Numeric TypeScript SyntaxKind
- **kindName**: Human-readable name (e.g., "InterfaceDeclaration")
- **pos/end**: Character positions in source file
- **text**: Source code text for this node
- **depth**: Nesting level in the tree
- **parentId/childIds**: Relationships to other nodes
- **properties**: All node-specific properties (flags, modifiers, names, etc.)

## 🔜 Future Enhancements

- [ ] Type information (requires binding - currently disabled for performance)
- [ ] Symbol information
- [ ] Factory code generation
- [ ] Multiple TypeScript versions support
- [ ] CLI flags for configuration (--show-internals, --tree-mode, etc.)
- [ ] Streaming output for large files
- [ ] Python wrapper library

## 📚 References

- Original project: [ts-ast-viewer](https://github.com/dsherret/ts-ast-viewer)
- TypeScript Compiler API: [Documentation](https://github.com/Microsoft/TypeScript/wiki/Using-the-Compiler-API)

## 📄 License

Based on ts-ast-viewer (MIT License)
