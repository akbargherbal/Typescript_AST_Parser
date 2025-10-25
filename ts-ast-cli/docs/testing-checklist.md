# Testing Checklist - Phase 3

## 🧪 Pre-Test Setup

- [ ] All files copied from ts-ast-viewer (compiler/, utils/)
- [ ] All new files created (cli.ts, serializer.ts, etc.)
- [ ] Input files created (script.js, script.jsx, script.ts, script.tsx)
- [ ] Deno installed and accessible

## 📋 Basic Functionality Tests

### Test 1: Single File - TypeScript
```bash
deno task parse input/script.ts output/script_ts.json
```

**Expected Results:**
- [ ] No errors during parsing
- [ ] File created: `output/script_ts.json`
- [ ] JSON is valid (can open/parse without errors)
- [ ] Contains `metadata`, `sourceFile`, and `nodes` sections
- [ ] Node count > 10 (should have multiple nodes)

**Check in JSON:**
- [ ] `metadata.tsVersion` is present
- [ ] `metadata.scriptKind` = "TS"
- [ ] `sourceFile.text` contains the original source code
- [ ] `nodes[0].kindName` = "SourceFile"
- [ ] Multiple nodes with different `kindName` values

### Test 2: Single File - JavaScript
```bash
deno task parse input/script.js output/script_js.json
```

**Expected Results:**
- [ ] Success message shown
- [ ] File created: `output/script_js.json`
- [ ] `metadata.scriptKind` = "JS"

### Test 3: Single File - JSX
```bash
deno task parse input/script.jsx output/script_jsx.json
```

**Expected Results:**
- [ ] Success message shown
- [ ] File created: `output/script_jsx.json`
- [ ] `metadata.scriptKind` = "JSX"
- [ ] Nodes include JSX-specific kinds (JsxElement, JsxAttribute, etc.)

### Test 4: Single File - TSX
```bash
deno task parse input/script.tsx output/script_tsx.json
```

**Expected Results:**
- [ ] Success message shown
- [ ] File created: `output/script_tsx.json`
- [ ] `metadata.scriptKind` = "TSX"
- [ ] Nodes include both TS and JSX kinds

### Test 5: Batch Processing
```bash
deno task parse-all
```

**Expected Results:**
- [ ] Shows progress for each file
- [ ] Creates 4 files in output/ directory
- [ ] Shows summary with counts
- [ ] All 4 files successful (no errors)

## 🔍 Data Quality Tests

### Test 6: Node Relationships
Open any generated JSON and check:

**Parent-Child Consistency:**
- [ ] Root node (SourceFile) has `parentId: null`
- [ ] All other nodes have non-null `parentId`
- [ ] If node A lists node B in `childIds`, node B's `parentId` should be node A's `id`

**Example Check:**
```json
{
  "id": "node_5",
  "parentId": "node_0",
  "childIds": ["node_6", "node_7"]
}
// node_6.parentId should be "node_5"
// node_7.parentId should be "node_5"
```

### Test 7: Position Information
- [ ] Every node has `pos` and `end` values
- [ ] `pos` < `end` for all nodes
- [ ] Root node: `pos` = 0
- [ ] Root node: `end` = length of source file
- [ ] Properties include `line` and `column` for positions

### Test 8: Syntax Kinds
- [ ] Every node has both `kind` (number) and `kindName` (string)
- [ ] Common kinds present:
  - [ ] "SourceFile" (root)
  - [ ] "FunctionDeclaration" or "ArrowFunction" (in JS/TS files)
  - [ ] "InterfaceDeclaration" (in TS files)
  - [ ] "JsxElement" (in JSX/TSX files)
  - [ ] "Identifier", "StringLiteral", etc.

### Test 9: Properties Extraction
Pick a specific node (e.g., InterfaceDeclaration in script.ts):

- [ ] Has `properties` object
- [ ] Properties include relevant data (e.g., interface name)
- [ ] Flags are present and formatted
- [ ] No `[object Object]` strings (objects should be serialized)

### Test 10: Text Content
- [ ] Each node's `text` field contains valid source code
- [ ] Text length matches `end - pos` (approximately, allowing for whitespace)
- [ ] Root node text = entire source file

## 🚨 Error Handling Tests

### Test 11: Invalid File
```bash
deno task parse nonexistent.ts output/test.json
```

**Expected:**
- [ ] Error message shown
- [ ] Program exits with error code
- [ ] No output file created

### Test 12: Malformed Code
Create `input/broken.ts`:
```typescript
function broken( {
  const x = ;
}
```

```bash
deno task parse input/broken.ts output/broken.json
```

**Expected:**
- [ ] Either parses with error nodes OR fails gracefully
- [ ] Error message is clear

## 📊 Performance Tests

### Test 13: File Size
Check output file sizes:

```bash
ls -lh output/*.json
```

**Expected:**
- [ ] Each file is reasonably sized (likely 10-100 KB for test files)
- [ ] Size is proportional to input complexity

### Test 14: Node Count
Check the console output from `parse-all`:

**Expected counts (approximate):**
- script.js: 50-150 nodes
- script.jsx: 100-200 nodes (more due to JSX)
- script.ts: 80-200 nodes (more due to types)
- script.tsx: 150-300 nodes (most complex)

## ✅ Comparison with ts-ast-viewer

### Test 15: Manual Comparison
1. Open https://ts-ast-viewer.com/
2. Paste content of `input/script.ts`
3. Compare the tree structure with `output/script_ts.json`

**Check:**
- [ ] Same number of top-level nodes
- [ ] Same node kinds in same order
- [ ] Same hierarchy (parent-child relationships)
- [ ] Similar properties shown

### Test 16: Specific Node Comparison
Pick a specific construct (e.g., the `User` interface in script.ts):

**In ts-ast-viewer:**
- Note the node kind, properties, children

**In JSON output:**
- [ ] Find the same node by searching for "User"
- [ ] Verify `kindName` matches
- [ ] Verify child count matches
- [ ] Verify key properties are present

## 🎯 Success Criteria Summary

**POC is successful if:**
- ✅ All 4 file types parse without errors
- ✅ JSON output is valid and well-structured
- ✅ Node relationships are consistent
- ✅ Data matches what ts-ast-viewer shows
- ✅ Can be consumed by Python (valid JSON)

## 📝 Issues Found

Use this section to note any problems discovered:

```
Issue 1:
- Description:
- Severity: (Critical/High/Medium/Low)
- File/Location:
- Fix needed:

Issue 2:
...
```

## 🚀 Next Steps After Testing

Based on test results:

1. **All tests pass:** → Move to Phase 4 (Python integration)
2. **Minor issues:** → Fix and retest
3. **Major issues:** → Revise approach and re-implement

---

**Testing Date:** _____________  
**Tester:** _____________  
**Result:** ☐ Pass  ☐ Fail  ☐ Partial
