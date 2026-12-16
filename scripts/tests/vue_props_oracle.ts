// The TypeScript-compiler oracle for `scripts/component_api.py`'s Vue reader.
//
// `component_api.py` reads `props` / `emits` out of a component's
// `defineComponent({ … })` call with its own small tokenizer — no compiler at
// run time. This script reads the SAME facts through the real TypeScript AST
// and prints them as JSON, so a test can hold the two against each other over
// every component of the barrel: a prop the hand-written reader drops, or a
// default it misquotes, shows up as a diff instead of as a silently shorter
// table.
//
// Usage:
//   node scripts/tests/vue_props_oracle.ts <repoRoot> < entries.json
//
// stdin: [{"file": "packages/vue/src/components/HkX.tsx", "binding": "default"}, …]
// stdout: one JSON object per input entry, in order:
//   { "file", "binding", "component": true|false,
//     "props": [{"name","type","default","required"}] | {"shape": "array|…"},
//     "emits": [{"name","payload"}] | {"shape": "…"}, "flags": ["…"] }
//
// `typescript` is resolved from the web package's own install
// (`packages/vue/node_modules`) — the version the library type-checks with.
// It is loaded through `createRequire` anchored at that package.json, not by
// a bare import, so the resolution does not depend on this file's own
// location or on any `node_modules` above the repository root.
//
// SOURCING RULE. This oracle is TypeScript like the rest of the tree (AGENTS
// `工具脚本`); Node 24 strips the types at load time and nothing here runs
// through a bundler. It is the one file in this repo that never imports a
// sibling module, so the type stripping rules have nothing to resolve — the
// only import is the compiler itself, through `createRequire`.

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

// The compiler's TYPES come from a type-only import: nothing here loads the
// compiler through the module graph. The VALUE is resolved at run time from
// `packages/vue` below (this directory has no `node_modules` above it), and
// the type import is erased before the program ever runs — so the answered
// facts come from the install the library type-checks with, which is the whole
// point of an oracle.
import type {
  CallExpression,
  Expression,
  Node,
  NodeArray,
  ObjectLiteralElementLike,
  ObjectLiteralExpression,
  ParameterDeclaration,
  SourceFile,
} from "typescript";

const [repoRoot] = process.argv.slice(2);
if (!repoRoot) {
  console.error("usage: node vue_props_oracle.ts <repoRoot> < entries.json");
  process.exit(2);
}
const require = createRequire(join(repoRoot, "packages/vue/package.json"));
const ts: typeof import("typescript") = require("typescript");

const squash = (text: string | null | undefined): string => (text ?? "").replace(/\s+/g, "");

function propertyName(property: ObjectLiteralElementLike): string | null {
  const name = property.name;
  if (!name) return null;
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text;
  return name.getText();
}

function objectEntries(node: ObjectLiteralExpression): Map<string | null, Expression | null> {
  const out = new Map<string | null, Expression | null>();
  for (const property of node.properties) {
    if (ts.isPropertyAssignment(property)) {
      out.set(propertyName(property), property.initializer);
    } else if (ts.isShorthandPropertyAssignment(property)) {
      out.set(propertyName(property), null);
    }
  }
  return out;
}

/** The payload of an emit handler: its parameters' type annotations (`any`
 * for an unannotated parameter), `null` when it takes none. Takes the
 * parameters rather than the handler so both a function expression and a
 * `MethodDeclaration` (which has no expression body) can call it. */
function payloadOf(handler: { parameters: NodeArray<ParameterDeclaration> }): string | null {
  const types = handler.parameters.map((param) => (param.type ? param.type.getText() : "any"));
  return types.length ? types.join(", ") : null;
}

/** A handler with its parentheses taken off: `((e) => true)` → the arrow. */
function unparenthesize(node: Expression): Expression {
  let current = node;
  while (ts.isParenthesizedExpression(current)) current = current.expression;
  return current;
}

/** The payload a property of `emits` declares: a handler's parameters, the
 * payload type of `null as Payload`, or the parameters of a cast function
 * type — `((e) => true) as (e: X) => boolean`. */
function emitPayload(initializer: Expression): { readonly payload: string | null; readonly kind: string | null } {
  let value: Expression = initializer;
  if (ts.isAsExpression(value) || ts.isSatisfiesExpression(value)) {
    const type = value.type;
    if (!ts.isFunctionTypeNode(type)) return { payload: type.getText(), kind: null };
    value = value.expression;
  }
  value = unparenthesize(value);
  if (ts.isArrowFunction(value) || ts.isFunctionExpression(value) || ts.isFunctionTypeNode(value)) {
    return { payload: payloadOf(value), kind: null };
  }
  return { payload: null, kind: ts.SyntaxKind[initializer.kind] };
}

/** One `props` entry as the AST states it. */
interface PropEntry {
  readonly name: string | null;
  readonly type: string | null;
  readonly default: string | null;
  readonly required: boolean;
}

/** An `emits` entry as the AST states it. */
interface EmitEntry {
  readonly name: string | null;
  readonly payload: string | null;
}

/**
 * What one `props` / `emits` initializer turned out to be: the entries when it
 * is an object literal, a `shape` name when it is not, and the flags either
 * way (a member the reader could not classify).
 */
interface OptionsRead<T> {
  readonly members?: T[];
  readonly shape?: string;
  readonly flags: string[];
}

/** `props` as the AST states them; a non-object literal is reported as a shape. */
function readProps(initializer: Expression): OptionsRead<PropEntry> {
  if (ts.isObjectLiteralExpression(initializer)) {
    const props: PropEntry[] = [];
    const flags: string[] = [];
    for (const property of initializer.properties) {
      if (ts.isPropertyAssignment(property) && ts.isObjectLiteralExpression(property.initializer)) {
        const entries = objectEntries(property.initializer);
        const read = (key: string): string | null => {
          const value = entries.get(key);
          return entries.has(key) && value ? value.getText() : null;
        };
        props.push({
          name: propertyName(property),
          type: read("type"),
          default: read("default"),
          required: squash(read("required")) === "true",
        });
      } else if (ts.isPropertyAssignment(property)) {
        props.push({ name: propertyName(property), type: property.initializer.getText(), default: null, required: false });
      } else {
        flags.push(`props member \`${property.getText().slice(0, 40)}\` is a ${ts.SyntaxKind[property.kind]}`);
      }
    }
    return { members: props, flags };
  }
  return { shape: ts.SyntaxKind[initializer.kind], flags: [] };
}

/** `emits` as the AST states them; a non-object literal is reported as a shape. */
function readEmits(initializer: Expression): OptionsRead<EmitEntry> {
  if (ts.isObjectLiteralExpression(initializer)) {
    const emits: EmitEntry[] = [];
    const flags: string[] = [];
    for (const property of initializer.properties) {
      const name = propertyName(property);
      if (ts.isPropertyAssignment(property)) {
        const value = unparenthesize(property.initializer);
        if (ts.isArrayLiteralExpression(value)) {
          for (const element of value.elements) {
            if (ts.isStringLiteral(element)) emits.push({ name: element.text, payload: null });
          }
        } else {
          const { payload, kind } = emitPayload(property.initializer);
          if (kind) flags.push(`emits.\`${name}\` is a ${kind}`);
          emits.push({ name, payload });
        }
      } else if (ts.isMethodDeclaration(property)) {
        emits.push({ name, payload: payloadOf(property) });
      } else {
        flags.push(`emits member \`${property.getText().slice(0, 40)}\` is a ${ts.SyntaxKind[property.kind]}`);
        emits.push({ name, payload: null });
      }
    }
    return { members: emits, flags };
  }
  if (ts.isArrayLiteralExpression(initializer)) {
    return {
      shape: "ArrayLiteralExpression",
      members: initializer.elements.filter(ts.isStringLiteral).map((element) => ({ name: element.text, payload: null })),
      flags: [],
    };
  }
  return { shape: ts.SyntaxKind[initializer.kind], members: [], flags: [] };
}

/** The `defineComponent(…)` call a module exports as `binding`. */
function exportedCall(sourceFile: SourceFile, binding: string): CallExpression | null {
  const isDefine = (expression: Expression): boolean =>
    (ts.isIdentifier(expression) && expression.text === "defineComponent") ||
    (ts.isPropertyAccessExpression(expression) && expression.name.text === "defineComponent");
  const callOf = (node: Expression | undefined): CallExpression | null =>
    node && ts.isCallExpression(node) && isDefine(node.expression) ? node : null;
  let byName: CallExpression | null = null;
  const visit = (node: Node): void => {
    if (ts.isVariableStatement(node) && node.declarationList.declarations.length === 1) {
      const declaration = node.declarationList.declarations[0];
      if (ts.isIdentifier(declaration.name) && declaration.name.text === binding) {
        const exported = (node.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
        const call = callOf(declaration.initializer);
        if (call && (exported || byName === null)) byName = call;
      }
    }
    if (binding === "default" && ts.isExportAssignment(node) && !node.isExportEquals) {
      const call = callOf(node.expression);
      if (call) byName = call;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return byName;
}

/** One `{`file`, `binding`}` request from stdin. */
interface OracleRequest {
  readonly file: string;
  readonly binding: string;
}

/** One answer, in request order. `props` / `emits` carry either the entries
 * or the `shape` the initializer turned out to be. */
interface OracleResult {
  file: string;
  binding: string;
  component: boolean;
  props: { props: PropEntry[] } | { shape: string | undefined } | null;
  emits: { emits: EmitEntry[] } | { shape: string | undefined } | null;
  flags: string[];
}

/**
 * The requests from stdin, in order.
 *
 * Bound to the interface rather than asserted into it: `JSON.parse` is `any`, and a
 * new file may carry no `as` (the tree's type-escape ratchet admits none). The
 * caller is this repository's own test, which builds the array it sends — the
 * original `.mjs` did not validate the shape either, and this conversion does not
 * start: same input, same output, same failure on a malformed request.
 */
const entries: OracleRequest[] = JSON.parse(readFileSync(0, "utf8"));
const out: OracleResult[] = [];
for (const entry of entries) {
  const path = join(repoRoot, entry.file);
  const text = readFileSync(path, "utf8");
  const sourceFile = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const result: OracleResult = { file: entry.file, binding: entry.binding, component: false, props: null, emits: null, flags: [] };
  const call = exportedCall(sourceFile, entry.binding);
  const options = call?.arguments[0];
  if (options && ts.isObjectLiteralExpression(options)) {
    result.component = true;
    const entriesOf = objectEntries(options);
    const propsOf = entriesOf.get("props");
    if (entriesOf.has("props") && propsOf) {
      const read = readProps(propsOf);
      result.props = read.members ? { props: read.members } : { shape: read.shape };
      result.flags.push(...read.flags);
    }
    const emitsOf = entriesOf.get("emits");
    if (entriesOf.has("emits") && emitsOf) {
      const read = readEmits(emitsOf);
      result.emits = read.members ? { emits: read.members } : { shape: read.shape };
      result.flags.push(...read.flags);
    }
  } else if (call) {
    result.flags.push(`defineComponent is called with a ${options ? ts.SyntaxKind[options.kind] : "missing"} options argument`);
  }
  out.push(result);
}
process.stdout.write(JSON.stringify(out));
