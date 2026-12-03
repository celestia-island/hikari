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
//   node scripts/tests/vue_props_oracle.mjs <repoRoot> < entries.json
//
// stdin: [{"file": "packages/vue/src/components/HkX.tsx", "binding": "default"}, …]
// stdout: one JSON object per input entry, in order:
//   { "file", "binding", "component": true|false,
//     "props": [{"name","type","default","required"}] | {"shape": "array|…"},
//     "emits": [{"name","payload"}] | {"shape": "…"}, "flags": ["…"] }
//
// `typescript` is resolved from the web package's own install
// (`packages/vue/node_modules`) — the version the library type-checks with.

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const [repoRoot] = process.argv.slice(2);
if (!repoRoot) {
  console.error("usage: node vue_props_oracle.mjs <repoRoot> < entries.json");
  process.exit(2);
}
const require = createRequire(join(repoRoot, "packages/vue/package.json"));
const ts = require("typescript");

const squash = (text) => (text ?? "").replace(/\s+/g, "");

function propertyName(property) {
  const name = property.name;
  if (!name) return null;
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text;
  return name.getText();
}

function objectEntries(node) {
  const out = new Map();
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
 * for an unannotated parameter), `null` when it takes none. */
function payloadOf(handler) {
  const types = handler.parameters.map((param) => (param.type ? param.type.getText() : "any"));
  return types.length ? types.join(", ") : null;
}

/** A handler with its parentheses taken off: `((e) => true)` → the arrow. */
function unparenthesize(node) {
  while (node && ts.isParenthesizedExpression(node)) node = node.expression;
  return node;
}

/** The payload a property of `emits` declares: a handler's parameters, the
 * payload type of `null as Payload`, or the parameters of a cast function
 * type — `((e) => true) as (e: X) => boolean`. */
function emitPayload(initializer) {
  let value = initializer;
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

/** `props` as the AST states them; a non-object literal is reported as a shape. */
function readProps(initializer) {
  if (ts.isObjectLiteralExpression(initializer)) {
    const props = [];
    const flags = [];
    for (const property of initializer.properties) {
      if (ts.isPropertyAssignment(property) && ts.isObjectLiteralExpression(property.initializer)) {
        const entries = objectEntries(property.initializer);
        const read = (key) => (entries.has(key) && entries.get(key) ? entries.get(key).getText() : null);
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
    return { props, flags };
  }
  return { shape: ts.SyntaxKind[initializer.kind], flags: [] };
}

/** `emits` as the AST states them; a non-object literal is reported as a shape. */
function readEmits(initializer) {
  if (ts.isObjectLiteralExpression(initializer)) {
    const emits = [];
    const flags = [];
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
    return { emits, flags };
  }
  if (ts.isArrayLiteralExpression(initializer)) {
    return {
      shape: "ArrayLiteralExpression",
      emits: initializer.elements.filter(ts.isStringLiteral).map((element) => ({ name: element.text, payload: null })),
      flags: [],
    };
  }
  return { shape: ts.SyntaxKind[initializer.kind], emits: [], flags: [] };
}

/** The `defineComponent(…)` call a module exports as `binding`. */
function exportedCall(sourceFile, binding) {
  const isDefine = (expression) =>
    (ts.isIdentifier(expression) && expression.text === "defineComponent") ||
    (ts.isPropertyAccessExpression(expression) && expression.name.text === "defineComponent");
  const callOf = (node) => (node && ts.isCallExpression(node) && isDefine(node.expression) ? node : null);
  let byName = null;
  const visit = (node) => {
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

const entries = JSON.parse(readFileSync(0, "utf8"));
const out = [];
for (const entry of entries) {
  const path = join(repoRoot, entry.file);
  const text = readFileSync(path, "utf8");
  const sourceFile = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const result = { file: entry.file, binding: entry.binding, component: false, props: null, emits: null, flags: [] };
  const call = exportedCall(sourceFile, entry.binding);
  const options = call?.arguments[0];
  if (options && ts.isObjectLiteralExpression(options)) {
    result.component = true;
    const entriesOf = objectEntries(options);
    if (entriesOf.has("props")) {
      const read = readProps(entriesOf.get("props"));
      result.props = read.props ? { props: read.props } : { shape: read.shape };
      result.flags.push(...read.flags);
    }
    if (entriesOf.has("emits")) {
      const read = readEmits(entriesOf.get("emits"));
      result.emits = read.emits ? { emits: read.emits } : { shape: read.shape };
      result.flags.push(...read.flags);
    }
  } else if (call) {
    result.flags.push(`defineComponent is called with a ${options ? ts.SyntaxKind[options.kind] : "missing"} options argument`);
  }
  out.push(result);
}
process.stdout.write(JSON.stringify(out));
