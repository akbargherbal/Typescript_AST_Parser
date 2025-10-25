# TS AST Viewer Repurposing - Project Context

**Date Created:** October 25, 2025  
**Project Goal:** Convert `ts-ast-viewer` (React web app) into a CLI/server tool that outputs structured JSON data instead of baked HTML

---

## 🎯 Core Problem Statement

### What We Have

- **ts-ast-viewer** (https://ts-ast-viewer.com/) - A React-based web application
- Takes TypeScript code as input
- Parses it using TypeScript Compiler API
- Displays three panels:
  1. Code editor (left)
  2. AST tree view (middle)
  3. Node properties (right)
- Also generates "factory code" (how to programmatically create the AST)

### What's Wrong

The output is **baked HTML rendered by React** - not directly consumable as structured data. The valuable parsed data gets wrapped in React components and rendered to the DOM, making it unusable for automation/scripting purposes.

### What We Want

**The exact same data quality and structure that ts-ast-viewer produces, but as raw JSON output** before React touches it. We want to intercept the data flow at the point where it's still pure JavaScript objects.

---

## 🔍 Key Insights About The Project

### Project Structure (from directory tree)

```
ts-ast-viewer/
├── src/
│   ├── compiler/          ← 🎯 THE GOLD - Pure TS compiler logic
│   │   ├── CompilerApi.ts
│   │   ├── createSourceFile.ts
│   │   ├── getChildrenFunction.ts
│   │   ├── getFactoryCodeGenerator.ts
│   │   └── ...
│   ├── components/        ← React UI (what we DON'T need)
│   │   ├── CodeEditor.tsx
│   │   ├── TreeViewer.tsx
│   │   ├── PropertiesViewer.tsx
│   │   └── ...
│   └── utils/             ← Generic helpers (potentially useful)
```

### The Data Flow (Current)

```
TypeScript Code Input
    ↓
src/compiler/* (TypeScript Compiler API)
    ↓ [produces raw JS objects]
📍 INTERCEPTION POINT (pure data exists here)
    ↓
React Components consume the data
    ↓
HTML rendered in browser (baked, unusable)
```

### Technology Stack

- **Runtime:** Deno (not Node.js)
- **Frontend:** React + Vite
- **Core Logic:** Pure TypeScript using TS Compiler API
- **Build:** Uses Deno's task runner

---

## 📊 Comparison: ts-ast-viewer vs astexplorer

### astexplorer (https://astexplorer.net/)

- **Multi-language:** Python, JavaScript, TypeScript, Regex, etc.
- **Parser agnostic:** Uses tree-sitter, Babel, TypeScript, etc.
- **Output:** ✅ Provides JSON export out of the box
- **Limitation:** Uses generic tree-sitter types for TypeScript (not TypeScript's native AST types)
- **User's observation:** "When I copy code, I don't get types for elements... more like all tree-sitter types"

### ts-ast-viewer (our target)

- **TypeScript-specific:** Uses official TypeScript Compiler API
- **Native types:** Shows actual TypeScript AST node types (InterfaceDeclaration, PropertySignature, etc.)
- **Rich properties:** Exposes full TypeScript semantic information
- **Output:** ❌ No JSON export - everything baked into HTML/React
- **Quality:** Superior for TypeScript-specific analysis
- **UX:** ✅ **Works out of the box** - handles JS/JSX/TS/TSX without configuration

### Why ts-ast-viewer is Better for TypeScript Work

The user has tried astexplorer but finds ts-ast-viewer produces better output for TypeScript because:

1. Uses TypeScript's official compiler (not tree-sitter)
2. Preserves TypeScript-specific type information
3. Shows semantic properties that tree-sitter doesn't capture
4. The data structure matches TypeScript's internal representation
5. **Zero configuration required** - automatically handles JS/JSX/TS/TSX files

**The Problem:** ts-ast-viewer doesn't expose this high-quality data as JSON.

---

## 🎛️ Configuration Capabilities (from ts-ast-viewer)

### What ts-ast-viewer Exposes (Settings Panel)

The web UI provides these configuration options that we should consider supporting:

**Version Selection:**

- Multiple TypeScript versions: 5.9, 5.8, 5.7, 5.6, 5.5.4, 5.4.5, 5.3.3, 5.2.2, 5.1.6, @next (6.0.0-dev)
- Important: User noted "everything is configured to work out of the box"

**Tree Mode:**

- `node.forEachChild(child => ...)` (default)
- `node.getChildren()`

**Script Kind:** (File type detection)

- `ts.ScriptKind.Unknown` ← Auto-detection (default)
- `ts.ScriptKind.JS`
- `ts.ScriptKind.JSX`
- `ts.ScriptKind.TS`
- `ts.ScriptKind.TSX`
- `ts.ScriptKind.External`
- `ts.ScriptKind.JSON`
- `ts.ScriptKind.Deferred`

**Script Target:** (ECMAScript version)

- Range from `ts.ScriptTarget.ES3` to `ts.ScriptTarget.ESNext / Latest`
- ES2015, ES2016, ES2017, ES2018, ES2019, ES2020, ES2021, ES2022, ES2023, ES2024
- JSON target

**Additional Options:**

- Binding (enable/disable)
- Factory code (show/hide)
- Show internals (show/hide)
- Theme (OS/Light/Dark)

### User's Experience

> "TypeScript AST Viewer kind of works out of the box with JS/JSX/TS/TSX like I don't have to do anything.. which is kinda cool.. and I haven't seen any problem; it Like I have option menu to choose settings; but I didn't have to tinker with it; everything is configured to work out of the box."

**Implication for POC:**

- Default settings are smart (auto-detection works well)
- We should start with defaults in CLI
- Advanced options can be added later via flags
- Don't overcomplicate the initial implementation

---

## 🎨 What The User Needs (Requirements)

### Primary Requirements

1. **Same data quality as ts-ast-viewer** - no compromises
2. **JSON output** instead of HTML rendering
3. **CLI tool OR server API** (not browser-based)
4. **Structured, parseable format** suitable for automation

### Output Format Desired

The user wants the **exact tree structure and properties** shown in ts-ast-viewer's UI, but as JSON:

```json
{
  "sourceFile": { ... },
  "nodes": [
    {
      "kind": 257,
      "kindName": "InterfaceDeclaration",
      "text": "interface User { ... }",
      "pos": 0,
      "end": 56,
      "depth": 0,
      "properties": {
        "name": "User",
        "members": [...]
      },
      "children": [...]
    }
  ],
  "factoryCode": "ts.factory.create...",
  "syntaxKinds": [...],
  "metadata": { ... }
}
```

### Use Case Context

- User is Python-centric developer (6+ years backend)
- Automation-first mindset
- Wants to process TypeScript AST data in Python pipelines
- Prefers file-based workflows (likely pickle for caching)
- Values pragmatic solutions over perfect architectures

---

## 🛠️ Strategic Approaches Discussed

### Route 1: Extract Core Logic → Standalone Module ⭐ (RECOMMENDED)

**Concept:** Fork the repo, remove React layer, expose core compiler logic as CLI/API

**Why it fits:**

- Preserves ts-ast-viewer's high-quality parsing
- Minimal JavaScript work (core logic already exists)
- Outputs clean JSON for Python consumption
- Aligns with user's automation-first approach

**Key files to extract:**

- `src/compiler/CompilerApi.ts`
- `src/compiler/createSourceFile.ts`
- `src/compiler/getChildrenFunction.ts`
- `src/compiler/getFactoryCodeGenerator.ts`

**Implementation approach:**

- Create new CLI entrypoint (`cli.ts`)
- Import compiler functions
- Add JSON serialization layer
- Bypass all React components

### Route 2: Use Existing CLI Tools ❌ (REJECTED)

**Concept:** Use `typescript` npm package or `ts-morph` directly

**Why rejected:**

- User tried this: "not as good as ts-ast-viewer"
- Loses the specific data structure/quality ts-ast-viewer provides
- Would require reimplementing the traversal/extraction logic

### Route 3: Add API to Existing Project

**Concept:** Keep React frontend, add REST endpoints

**Status:** Considered but not prioritized
**Why:** More complex than Route 1, maintains unnecessary React dependencies

---

## 🔬 Proof of Concept Requirements

### What We Need to Validate First

Before building the full solution, we need a **proof of concept** that demonstrates:

1. **Data Interception Works**

   - Can we access the raw compiler output before React?
   - Does the data structure match what ts-ast-viewer shows?

2. **JSON Serialization is Viable**

   - Can we serialize TypeScript AST nodes to JSON?
   - Are there circular reference issues?
   - What's the output size for realistic code samples?

3. **Core Features Preserved**

   - Node tree structure (with depth/hierarchy)
   - Node properties (all the metadata ts-ast-viewer shows)
   - Factory code generation
   - Syntax kind enumeration
   - Error/diagnostic information

4. **Python Integration Path**
   - Can we call the CLI from Python cleanly?
   - Is subprocess overhead acceptable?
   - Alternative: HTTP API if subprocess is problematic

### POC Success Criteria

✅ Takes TypeScript code as input  
✅ Outputs JSON with same richness as ts-ast-viewer UI  
✅ Includes node hierarchy, properties, factory code  
✅ Can be called from Python  
✅ Performance is reasonable (< 1 second for small files)

### POC Non-Goals (For Now)

- ❌ Perfect error handling
- ❌ Multiple TypeScript version support (use latest/default first)
- ❌ Advanced configuration options (script target, tree mode, etc.)
- ❌ Production-ready packaging
- ❌ Comprehensive test coverage
- ❌ Documentation
- ❌ CLI argument parsing sophistication

**Note:** ts-ast-viewer's smart defaults mean we can ignore most configuration in POC. Focus on core functionality with default settings.

---

## 🚧 Technical Challenges to Address

### Challenge 1: Circular References in AST

**Problem:** TypeScript AST nodes contain circular references (parent → child → parent)  
**Impact:** Direct `JSON.stringify()` will fail  
**Solution needed:** Custom serialization that breaks cycles

### Challenge 2: Deno vs Node.js

**Problem:** Project uses Deno, not Node.js  
**Impact:** May need Deno installed; different ecosystem than user expects  
**Options:**

- Keep using Deno (simpler, project already uses it)
- Port to Node.js (more work, but more familiar to users)
- Decision needed in POC phase

### Challenge 3: Data Structure Design

**Problem:** Need to decide JSON schema that's both complete and usable  
**Impact:** Too verbose = hard to work with; too minimal = loses value  
**Approach:** Start with verbose, user can filter in Python later

### Challenge 4: TypeScript Compiler API Complexity

**Problem:** TypeScript's internal API is large and undocumented  
**Impact:** May not understand all properties/methods  
**Mitigation:** ts-ast-viewer already solved this - we're copying their work

---

## 📁 File Structure for POC

### Minimal POC Structure

```
ts-ast-cli/               (new project, minimal fork)
├── cli.ts                (main CLI entrypoint)
├── compiler/             (copied from ts-ast-viewer)
│   ├── CompilerApi.ts
│   ├── createSourceFile.ts
│   ├── getChildrenFunction.ts
│   └── getFactoryCodeGenerator.ts
├── serializer.ts         (new - handles JSON conversion)
├── deno.json             (Deno config)
└── test_examples/        (TypeScript samples for testing)
    ├── simple.ts
    ├── interface.ts
    └── complex.ts
```

### Python Integration Layer (Later)

```python
# ts_parser.py
class TSASTParser:
    def parse(code: str) -> dict
    def parse_file(filepath: str) -> dict
    def save_pickle(data: dict, output: str)
```

---

## 🎬 Next Session Action Items

### Phase 1: Repository Analysis (15-30 min)

1. Clone `ts-ast-viewer` repository
2. Run it locally to confirm it works
3. Inspect `src/compiler/` files in detail
4. Identify exact data structures passed to React components
5. Document the interface between compiler and components

### Phase 2: POC Implementation (1-2 hours)

1. Create minimal `cli.ts` that:
   - Takes TypeScript code as input (stdin or file)
   - Calls compiler functions directly
   - Serializes output to JSON
   - Prints to stdout
2. Test with 3-5 sample TypeScript files
3. Compare output structure with ts-ast-viewer UI
4. Verify all key data is present

### Phase 3: Validation (30 min)

1. Call CLI from Python script
2. Parse JSON in Python
3. Explore data structure in Jupyter
4. Confirm it meets requirements
5. Document findings and gaps

### Phase 4: Decision Point

Based on POC results, decide:

- ✅ Is the approach viable?
- ✅ Is the output quality sufficient?
- ✅ Are there blockers or issues?
- → Next steps: full implementation or pivot?

---

## 🔑 Key Decisions Needed

### Before POC

- [x] Which route to pursue? → **Route 1 (Extract Core Logic)**
- [ ] Use Deno or port to Node.js? → **TBD in POC**

### During POC

- [ ] What level of detail in JSON output?
- [ ] How to handle circular references?
- [ ] Include factory code in output?
- [ ] Support multiple TypeScript versions?

### After POC

- [ ] CLI only or add HTTP API?
- [ ] Package as npm module or standalone binary?
- [ ] Python wrapper architecture (subprocess vs HTTP)

---

## 📚 Reference Materials

### Key URLs

- **ts-ast-viewer:** https://ts-ast-viewer.com/
- **GitHub repo:** https://github.com/dsherret/ts-ast-viewer
- **astexplorer (comparison):** https://astexplorer.net/
- **TypeScript Compiler API:** https://github.com/Microsoft/TypeScript/wiki/Using-the-Compiler-API

### Related Projects

- **ts-morph:** Higher-level wrapper around TS compiler (rejected for this use case)
- **tree-sitter-typescript:** Generic parser (produces different output than TS compiler)

---

## 💡 User Profile Context

### Relevant Background

- Python-centric (6+ years), thinks in Python patterns
- Automation-first mindset - builds workflows to reduce manual work
- Pragmatic over perfect - values working solutions
- Strong with data pipelines (Pandas, pickle, Jupyter)
- Limited JavaScript comfort - uses LLMs for JS tasks
- Prefers file-based workflows

### Tool Preferences

- **Backend:** Flask/Django (Python)
- **Data:** Pandas + pickle serialization
- **IDE:** VS Code with Jupyter integration
- **Cloud:** Google Cloud Platform
- **Deployment:** Prefers simple over containerized

### Communication Preferences

- Complete code blocks (not snippets)
- Step-by-step guidance
- Direct honesty about tradeoffs
- Explanation of "why" behind decisions

---

## 🎯 Success Definition

### Minimum Viable Output

A CLI tool that takes TypeScript code and outputs JSON containing:

1. Full AST node tree with hierarchy
2. Node properties (kind, text, position, etc.)
3. TypeScript-specific type information
4. Syntax kind enumeration
5. Factory code generation (bonus)

### Quality Bar

Output must be **at least as rich and detailed** as what ts-ast-viewer displays in its UI. No loss of information quality compared to the web version.

### Integration Success

Python script can:

1. Call the CLI tool
2. Parse JSON output reliably
3. Process data in Pandas DataFrame if needed
4. Cache results via pickle

---

## ⚠️ Important Notes

### Don't Rush

- User explicitly requested: "don't rush into the solution"
- Want proof of concept first, then conclusions
- Validate approach before building full implementation

### Relationship to astexplorer

- User mentioned `fkling/astexplorer` as reference
- Unclear if projects are related
- Key difference: astexplorer supports many languages but uses tree-sitter
- ts-ast-viewer is TypeScript-specific but uses official TS compiler
- **We want ts-ast-viewer's quality + astexplorer's JSON export**

### Open Questions for Next Session

1. Does ts-ast-viewer handle JSX/TSX files? → ✅ **YES - confirmed, works out of the box**
2. What configuration options are critical vs nice-to-have? → Most are optional, defaults work well
3. What's the performance on large files (1000+ lines)?
4. Can we support multiple parser versions easily?
5. Should we support stdin streaming for large codebases?

---

## 📝 Session Summary

### What We Established

- ts-ast-viewer has better TypeScript parsing than astexplorer
- The data exists as pure objects before React renders it
- We want to intercept at the compiler layer, not parse HTML
- Route 1 (extract core logic) is the best approach
- Need POC before full implementation

### What We Didn't Decide Yet

- Exact JSON schema structure
- Deno vs Node.js for runtime
- CLI-only vs API option
- Circular reference handling strategy

### Next Session Goals

1. Run ts-ast-viewer locally
2. Build minimal POC CLI
3. Validate output quality
4. Make architecture decisions based on findings

---

**End of Context Document**  
_Ready for next session with clear direction and open questions_
