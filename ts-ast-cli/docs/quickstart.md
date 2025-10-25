# Quick Start Guide - 5 Minutes to First Parse

Get up and running in 5 minutes!

## ✅ Prerequisites Check

```bash
# Check Deno is installed
deno --version
# Should show v1.30 or higher

# If not installed, install Deno:
# macOS/Linux:
curl -fsSL https://deno.land/install.sh | sh

# Windows:
# irm https://deno.land/install.ps1 | iex
```

## 🚀 Quick Test (30 seconds)

```bash
cd ts-ast-cli

# Parse all test files at once
deno task parse-all
```

**Expected output:**
```
🚀 Starting batch processing...

📁 Found 4 file(s) to process:

⚙️  Processing: script.js
   ✅ Success! 67 nodes → output/script_js.json

⚙️  Processing: script.jsx
   ✅ Success! 143 nodes → output/script_jsx.json

⚙️  Processing: script.ts
   ✅ Success! 112 nodes → output/script_ts.json

⚙️  Processing: script.tsx
   ✅ Success! 201 nodes → output/script_tsx.json

============================================================
📊 SUMMARY
============================================================
✅ Successful: 4
❌ Failed: 0
📁 Total: 4
```

**✅ If you see this, it's working!**

## 🔍 Inspect Output

```bash
# Check files were created
ls -lh output/

# View one file (pretty-printed JSON)
cat output/script_ts.json | head -50

# Or open in your editor
code output/script_ts.json
```

## 📊 Understanding the Output

Open `output/script_ts.json` and you'll see:

```json
{
  "metadata": {
    "tsVersion": "5.9.0",           // TypeScript compiler version
    "scriptKind": "TS",             // File type detected
    "scriptTarget": "ESNext",       // Target ECMAScript version
    "treeMode": "forEachChild",     // Traversal mode used
    "bindingEnabled": false         // Type checking off (for speed)
  },
  "sourceFile": {
    "fileName": "/ts-ast-viewer.ts",
    "text": "... entire source code ...",
    "languageVersion": 99
  },
  "nodes": [
    {
      "id": "node_0",               // Unique identifier
      "kind": 311,                  // Numeric SyntaxKind
      "kindName": "SourceFile",     // Human-readable name
      "pos": 0,                     // Start position
      "end": 1234,                  // End position
      "text": "...",                // Source text for this node
      "depth": 0,                   // Nesting level (0 = root)
      "parentId": null,             // Parent node (null for root)
      "childIds": ["node_1", ...],  // Child nodes
      "properties": {               // Node-specific properties
        "kind": {
          "value": 311,
          "name": "SourceFile"
        },
        "flags": { ... },
        ...
      }
    },
    // ... more nodes
  ]
}
```

## 🎯 Key Points

1. **Root node**: Always `node_0` with `kindName: "SourceFile"`
2. **Relationships**: Follow `childIds` to traverse tree
3. **Properties**: Each node has type-specific properties
4. **Text**: Full source code snippet for each node

## 📝 Parse Your Own File

```bash
# Create a test file
cat > input/mytest.ts << 'EOF'
interface User {
  name: string;
  age: number;
}

function greet(user: User): string {
  return `Hello, ${user.name}!`;
}
EOF

# Parse it
deno task parse input/mytest.ts output/mytest_ts.json

# Check the output
cat output/mytest_ts.json
```

## 🐍 Quick Python Test (Optional)

```python
import json
import subprocess

# Run the CLI
result = subprocess.run(
    ['deno', 'task', 'parse', 'input/script.ts', 'output/script_ts.json'],
    cwd='ts-ast-cli',
    capture_output=True,
    text=True
)

# Load the JSON
with open('ts-ast-cli/output/script_ts.json') as f:
    data = json.load(f)

# Explore the data
print(f"Total nodes: {len(data['nodes'])}")
print(f"Root node: {data['nodes'][0]['kindName']}")
print(f"Script kind: {data['metadata']['scriptKind']}")

# Find all function declarations
functions = [
    node for node in data['nodes'] 
    if 'Function' in node['kindName']
]
print(f"\nFound {len(functions)} function-related nodes:")
for func in functions[:5]:  # Show first 5
    print(f"  - {func['kindName']} at line {func['properties']['pos']['line']}")
```

## ✅ Success Checklist

After running the quick test:

- [ ] 4 JSON files created in `output/` directory
- [ ] Each file is 10-100 KB (reasonable size)
- [ ] JSON is valid (can open in editor without errors)
- [ ] Contains `metadata`, `sourceFile`, and `nodes` sections
- [ ] Root node has `kindName: "SourceFile"`
- [ ] Multiple nodes with different `kindName` values

**If all checked → You're ready to go!** 🎉

## 🐛 Something Wrong?

**Issue: "Module not found"**
- Make sure you copied all files from `compiler/` and `utils/`
- Check that you're in the `ts-ast-cli/` directory

**Issue: "Permission denied"**
- The tasks already include permissions, but you can run manually:
  ```bash
  deno run --allow-read --allow-write cli.ts input/script.ts
  ```

**Issue: Empty or broken output**
- Check `TROUBLESHOOTING.md` for detailed solutions
- Try with minimal example first:
  ```bash
  echo "const x = 1;" > input/minimal.ts
  deno task parse input/minimal.ts output/minimal.json
  ```

## 📚 Next Steps

1. ✅ **Completed Quick Start** → Read `README.md` for detailed usage
2. 🧪 **Ready to test thoroughly** → Follow `TESTING_CHECKLIST.md`
3. 🐍 **Python integration** → Next session topic
4. 🔧 **Customization** → Explore the code and modify as needed

## 💡 Pro Tips

- **Large files**: Expect 50-300 nodes per typical source file
- **JSON size**: Usually 10-50x larger than source (AST is verbose - normal!)
- **Performance**: Should parse in <1 second for typical files
- **Caching**: Consider caching JSON output (it's deterministic)
- **Querying**: Use `jq` for command-line JSON queries:
  ```bash
  # Count nodes
  jq '.nodes | length' output/script_ts.json
  
  # Find all interfaces
  jq '.nodes[] | select(.kindName == "InterfaceDeclaration")' output/script_ts.json
  ```

---

**🎉 Congratulations! You've successfully parsed TypeScript/JavaScript to JSON AST!**

For detailed testing, see `TESTING_CHECKLIST.md`  
For issues, see `TROUBLESHOOTING.md`  
For usage details, see `README.md`
