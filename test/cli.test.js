'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { compile, run } = require('../src');

const CLI = path.join(__dirname, '..', 'bin', 'batatascript.js');

test('compile: identidade — devolve o mesmo código', () => {
  const src = 'const a = 1;\nconsole.log(a + 1);\n';
  assert.equal(compile(src), src);
});

test('compile: tira shebang, BOM e normaliza CRLF', () => {
  const src = '\uFEFF#!/usr/bin/env batatascript\r\nconst x = 2;\r\n';
  assert.equal(compile(src), '\nconst x = 2;\n');
});

test('compile: recusa não-string', () => {
  assert.throws(() => compile(42), TypeError);
});

test('run: retorna o valor da última expressão', () => {
  assert.equal(run('1 + 1'), 2);
  assert.equal(run('const a = 2; a * 21'), 42);
});

test('run: console.log funciona dentro do eval', () => {
  const lines = [];
  run("console.log('planta'); console.log('colhe')", {
    globals: { console: { log: (...a) => lines.push(a.join(' ')) } },
  });
  assert.deepEqual(lines, ['planta', 'colhe']);
});

test('run: erro de sintaxe propaga', () => {
  assert.throws(() => run('const = ;'), SyntaxError);
});

test('run: erro em runtime propaga com mensagem', () => {
  assert.throws(() => run('throw new Error("batata podre")'), /batata podre/);
});

test('run: globals extras ficam disponíveis', () => {
  assert.equal(run('batata * 2', { globals: { batata: 21 } }), 42);
});

test('cli: roda arquivo .btts', () => {
  const file = path.join(__dirname, '..', 'examples', 'hello.btts');
  const out = spawnSync(process.execPath, [CLI, file], { encoding: 'utf8' });
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /Hello World 🍟/);
});

test('cli: -e avalia código inline', () => {
  const out = spawnSync(process.execPath, [CLI, '-e', 'console.log(6 * 7)'], { encoding: 'utf8' });
  assert.equal(out.status, 0, out.stderr);
  assert.equal(out.stdout.trim(), '42');
});

test('cli: --compile só imprime o resultado do compilador', () => {
  const file = path.join(__dirname, '..', 'examples', 'hello.btts');
  const out = spawnSync(process.execPath, [CLI, '--compile', file], { encoding: 'utf8' });
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /console\.log/);
});

test('cli: erro sai com código 1', () => {
  const out = spawnSync(process.execPath, [CLI, '-e', 'throw new Error("x")'], { encoding: 'utf8' });
  assert.equal(out.status, 1);
  assert.match(out.stderr, /x/);
});

test('cli: --version imprime a versão do package.json', () => {
  const out = spawnSync(process.execPath, [CLI, '--version'], { encoding: 'utf8' });
  assert.equal(out.status, 0);
  assert.equal(out.stdout.trim(), require('../package.json').version);
});
