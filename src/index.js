'use strict';

/**
 * batatascript — um "compilador" que só faz eval.
 *
 * A ideia é honesta: não existe AST, nem codegen, nem plugins.
 * `compile()` devolve o mesmo programa (só normaliza detalhes de arquivo) e
 * `run()` executa esse programa com `vm`, no mesmo processo.
 *
 * Ou seja: você planta JavaScript e colhe JavaScript. 🥔 => 🍟
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

/**
 * Passo de "compilação": identidade.
 *
 * Existe pra deixar explícito o contrato (entra código, sai código) e pra
 * resolver coisas de arquivo que atrapalham o eval — shebang, BOM e CRLF.
 *
 * @param {string} source
 * @returns {string}
 */
function compile(source) {
  if (typeof source !== 'string') {
    throw new TypeError('batatascript: o código precisa ser uma string');
  }

  let out = source.replace(/^\uFEFF/, '');

  // permite rodar arquivos com shebang (`#!/usr/bin/env batatascript`)
  if (out.startsWith('#!')) {
    const nl = out.indexOf('\n');
    out = nl === -1 ? '' : out.slice(nl);
  }

  return out.replace(/\r\n?/g, '\n');
}

/**
 * Cria o contexto onde o código roda.
 *
 * O sandbox tem `console`, `process` (limitado), timers e os globais comuns —
 * o suficiente pra scripts de verdade, sem herdar o escopo do módulo.
 *
 * @param {object} [options]
 * @param {boolean} [options.sandbox] quando true, isola o contexto (padrão: true)
 * @param {object}  [options.globals] valores extras disponíveis no código
 * @returns {object}
 */
function createContext(options = {}) {
  const { globals = {} } = options;

  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    queueMicrotask,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    Buffer,
    process: {
      argv: process.argv.slice(0, 2),
      env: { ...process.env },
      cwd: process.cwd.bind(process),
      platform: process.platform,
      version: process.version,
      exit: process.exit.bind(process),
      stdout: process.stdout,
      stderr: process.stderr,
    },
    ...globals,
  };

  sandbox.global = sandbox;
  sandbox.globalThis = sandbox;

  return vm.createContext(sandbox);
}

/**
 * Compila e executa.
 *
 * @param {string} source
 * @param {object} [options]
 * @param {string} [options.filename] nome mostrado em stack traces
 * @param {object} [options.globals] valores extras no contexto
 * @returns {*} o valor da última expressão
 */
function run(source, options = {}) {
  const code = compile(source);
  const context = createContext(options);
  const script = new vm.Script(code, {
    filename: options.filename || 'batatascript.btts',
    displayErrors: true,
  });

  return script.runInContext(context, { displayErrors: true });
}

/**
 * Lê um arquivo `.btts` (ou qualquer .js) e roda.
 *
 * @param {string} filename
 * @param {object} [options]
 * @returns {*}
 */
function runFile(filename, options = {}) {
  const abs = path.resolve(filename);
  const source = fs.readFileSync(abs, 'utf8');

  return run(source, { ...options, filename: abs });
}

module.exports = { compile, run, runFile, createContext };
