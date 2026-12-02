// SPDX-License-Identifier: AGPL-3.0-only
import {readdir, readFile, lstat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

function normalizeEscapes(text) {
  return text.replace(/\\u\{([0-9a-f]{1,6})\}|\\u([0-9a-f]{4})|\\x([0-9a-f]{2})/gi,
    (match, wide, unicode, hex) => {
      const code = Number.parseInt(wide ?? unicode ?? hex, 16);
      return code <= 0x10ffff ? String.fromCodePoint(code) : match;
    });
}
function prefixPredicate(node, parameter, prefix) {
  return ts.isCallExpression(node) && node.arguments.length === 1 &&
    ts.isStringLiteral(node.arguments[0]) && node.arguments[0].text === prefix &&
    ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'startsWith' &&
    ts.isIdentifier(node.expression.expression) && node.expression.expression.text === parameter;
}
function safeClassifier(node) {
  if (!(ts.isArrowFunction(node) || ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) ||
      node.parameters.length !== 1 || !ts.isIdentifier(node.parameters[0].name)) return false;
  const parameter = node.parameters[0].name.text;
  if (node.parameters[0].initializer || node.parameters[0].dotDotDotToken) return false;
  let body = node.body;
  if (body && ts.isBlock(body)) {
    if (body.statements.length !== 1 || !ts.isReturnStatement(body.statements[0])) return false;
    body = body.statements[0].expression;
  }
  return body && ts.isBinaryExpression(body) && body.operatorToken.kind === ts.SyntaxKind.BarBarToken &&
    prefixPredicate(body.left, parameter, 'sb_publishable_') && prefixPredicate(body.right, parameter, 'sb_secret_');
}
function staticString(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isParenthesizedExpression(node)) return staticString(node.expression);
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = staticString(node.left), right = staticString(node.right);
    if (left !== undefined && right !== undefined) return left + right;
  }
}
const forbidden = /SUPABASE_SECRET_KEY|APOIO_HMAC_SECRET|sb_secret_/;
export function inspectPublicArtifact(text) {
  const source = ts.createSourceFile('artifact.js', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const safe = [];
  let detected = false;
  function visit(node) {
    // Match the data-free SDK classifier by structure, never by file or directory.
    if (!source.parseDiagnostics.length && safeClassifier(node)) {
      const body = ts.isBlock(node.body) ? node.body.statements[0].expression : node.body;
      const literal = body.right.arguments[0];
      safe.push([literal.getStart(source), literal.end]);
      // Keep scanning names and all other bytes, including existing private-name rules.
      ts.forEachChild(node, child => { if (child !== node.body) visit(child); });
      return;
    }
    const value = staticString(node);
    if (value !== undefined && forbidden.test(value)) detected = true;
    ts.forEachChild(node, visit);
  }
  visit(source);
  let remaining = text;
  for (const [start, end] of safe.sort((a,b) => b[0]-a[0])) remaining = remaining.slice(0,start) + '"public-prefix-classifier"' + remaining.slice(end);
  return detected || forbidden.test(normalizeEscapes(remaining));
}
export async function scanPublicArtifacts(root) {
  let filesScanned = 0, matches = 0;
  async function walk(path) {
    for (const entry of await readdir(path, {withFileTypes:true})) {
      const full = resolve(path, entry.name);
      if (entry.isSymbolicLink()) throw Error('unsupported entry');
      if (entry.isDirectory()) await walk(full);
      else if (entry.isFile()) { filesScanned++; if (inspectPublicArtifact(await readFile(full,'utf8'))) matches++; }
      else throw Error('unsupported entry');
    }
  }
  try {
    if (!(await lstat(root)).isDirectory()) throw Error('directory required');
    await walk(root);
    if (!filesScanned) throw Error('empty artifact set');
    return {status:matches ? 'FAIL' : 'PASS', exitCode:matches ? 1 : 0, filesScanned, matches};
  } catch { return {status:'FAIL', exitCode:1, filesScanned, matches, error:'SCAN_INCOMPLETE'}; }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = process.argv.length <= 3 ? await scanPublicArtifacts(resolve(process.argv[2] ?? '.next/static'))
    : {status:'FAIL',exitCode:1,error:'INVALID_ARGUMENTS'};
  console.log(JSON.stringify(result));
  process.exitCode = result.exitCode;
}
