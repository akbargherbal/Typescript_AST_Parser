# Troubleshooting Guide

## 🔧 Common Issues and Solutions

### Issue 1: "Module not found" errors

**Symptoms:**
```
error: Module not found "file:///path/to/compiler/CompilerApi.ts"
```

**Causes:**
- Missing files from ts-ast-viewer
- Incorrect import paths
- Files not copied correctly

**Solutions:**
1. Verify all files from `compiler/` directory are present
2. Verify all files from `utils/` directory are present
3. Check that import paths use `.ts` extension (Deno requires this)
4. Ensure you're in the correct directory when running commands

**Quick check:**
```bash
# These files MUST exist:
ls compiler/CompilerApi.ts
ls compiler/createSourceFile.ts
ls compiler/getChildrenFunction.ts
ls compiler/getStartSafe.ts
ls utils/getSyntaxKindName.ts
ls utils/enumUtils.ts
```

---

### Issue 2: "Cannot find module typescript"

**Symptoms:**
```
error: Cannot resolve module "typescript"
```

**Cause:**
- Deno hasn't downloaded the TypeScript npm package yet

**Solution:**
```bash
# Clear Deno cache and reinstall
deno cache --reload cli.ts
```

---

### Issue 3: Permission errors

**Symptoms:**
```
error: Requires read access to "input/script.ts"
error: Requires write access to "output/script_ts.json"
```

**Cause:**
- Missing Deno permissions

**Solution:**
Always run with required permissions:
```bash
deno run --allow-read --allow-write cli.ts input/script.ts output/script_ts.json
```

Or use the tasks (already configured):
```bash
deno task parse input/script.ts output/script_ts.json
```

---

### Issue 4: JSON output is empty or has errors

**Symptoms:**
- Output file is `{}`
- Output file has `"[Unable to serialize]"` values
- Circular reference errors

**Possible Causes:**
1. **Missing circular-json dependency**
   ```bash
   deno cache --reload serializer.ts
   ```

2. **Node extraction failed**
   - Check console for error messages
   - Verify input file is valid TypeScript/JavaScript

3. **Import errors in serializer.ts**
   - Verify all imports resolve correctly
   - Check that `circular-json` is in deno.jsonc imports

**Debug:**
Add console logging in serializer.ts:
```typescript
console.log("Processing node:", node.kind, getSyntaxKindName(api, node.kind));
```

---

### Issue 5: "AssertNever" errors

**Symptoms:**
```
error: Not implemented ScriptKind: ...
```

**Cause:**
- Unsupported file extension or script kind

**Solution:**
1. Use supported extensions: `.js`, `.jsx`, `.ts`, `.tsx`
2. If using unsupported extension, it will default to `Unknown` kind
3. Check that `getScriptKindFromExtension()` in cli.ts handles your extension

---

### Issue 6: Output directory not created

**Symptoms:**
```
error: No such file or directory 'output/script_ts.json'
```

**Cause:**
- `output/` directory doesn't exist
- No write permissions

**Solution:**
```bash
# Create directory manually
mkdir -p output

# Or use parse_all.ts which creates it automatically
deno task parse-all
```

---

### Issue 7: TypeScript type errors in copied files

**Symptoms:**
```
error: Type 'X' is not assignable to type 'Y'
```

**Cause:**
- Files copied from ts-ast-viewer have different context
- Missing type definitions

**Solution:**
1. Check that you copied ALL files from the directory (not just some)
2. Ensure `compiler.generated.ts` and `compilerVersions.generated.ts` are present
3. If still failing, try running with `--no-check`:
   ```bash
   deno run --no-check --allow-read --allow-write cli.ts ...
   ```

---

### Issue 8: Huge output files (>10MB)

**Symptoms:**
- Very large JSON files
- Slow parsing

**Cause:**
- Large input file
- Too much property extraction

**Solutions:**
1. **Normal for large files** - TypeScript AST is verbose
2. For smaller output, modify `extractProperties()` to filter more aggressively
3. Consider compressing output:
   ```bash
   deno task parse input/large.ts output/large.json
   gzip output/large.json
   ```

---

### Issue 9: "Cannot read property 'kind' of undefined"

**Symptoms:**
```
error: Cannot read property 'kind' of undefined
```

**Cause:**
- Malformed input code
- Parser encountered unexpected structure

**Debug:**
1. Verify input file is valid TypeScript/JavaScript:
   ```bash
   # Try compiling with tsc
   tsc --noEmit input/script.ts
   ```

2. Test with minimal example:
   ```typescript
   // input/minimal.ts
   const x = 1;
   ```

3. Add error handling in serializer:
   ```typescript
   if (!node || typeof node.kind !== 'number') {
     console.error('Invalid node:', node);
     return;
   }
   ```

---

### Issue 10: Deno version incompatibility

**Symptoms:**
- Various errors about unsupported features
- Import map not working

**Solution:**
Update Deno to latest version:
```bash
# Check version
deno --version

# Update Deno
deno upgrade

# Should be 1.30+ for this project
```

---

## 🐛 Debug Mode

To enable more verbose output, modify files:

### cli.ts
```typescript
// Add at top of main()
console.log("Arguments:", args);
console.log("Input file:", inputFile);
console.log("Output file:", outputFile);
```

### serializer.ts
```typescript
// Add in serializeAST()
console.log("Starting serialization...");
console.log("Total nodes found:", nodeCounter);
console.log("Tree mode:", treeMode);
```

---

## 📊 Validation Commands

Quick checks to verify everything is working:

```bash
# 1. Check file structure
ls -la compiler/ utils/ types/

# 2. Test TypeScript imports
deno check cli.ts

# 3. Run simple parse
echo "const x = 1;" > input/test.ts
deno task parse input/test.ts output/test.json
cat output/test.json

# 4. Verify JSON validity
deno eval "console.log(JSON.parse(Deno.readTextFileSync('output/test.json')))"
```

---

## 🆘 Still Having Issues?

If none of the above help:

1. **Check file contents match artifacts exactly**
   - Copy-paste errors can cause subtle issues
   - Line endings matter (use LF, not CRLF)

2. **Verify directory structure**
   ```bash
   tree -L 2 ts-ast-cli/
   ```

3. **Test with original ts-ast-viewer**
   - Clone and run the original project
   - Verify it works on your system
   - Compare behavior

4. **Check dependencies**
   ```bash
   deno info cli.ts
   ```

5. **Create minimal reproduction**
   - Start with just cli.ts and one compiler file
   - Add files one by one until error appears
   - Identifies the problematic file

---

## 📋 Diagnostic Checklist

Before asking for help, gather this info:

- [ ] Deno version: `deno --version`
- [ ] OS: (macOS/Linux/Windows)
- [ ] Full error message (copy-paste, not screenshot)
- [ ] Command that caused error
- [ ] Input file content (if relevant)
- [ ] Files present in project: `ls -R`
- [ ] Have you tried the solutions above?

---

## 🔍 Known Limitations

These are expected behaviors, not bugs:

1. **No type information** - Binding is disabled in POC
2. **Single TypeScript version** - Uses whatever npm provides
3. **Large output files** - AST is inherently verbose
4. **No streaming** - Loads entire file in memory
5. **Basic error messages** - Production error handling not implemented

These can be enhanced in future versions if needed.
