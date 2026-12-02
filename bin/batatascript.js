#!/usr/bin/env node
'use strict';

const path = require('node:path');
const readline = require('node:readline');
const { compile, run, runFile } = require('../src');

const VERSION = require('../package.json').version;

const HELP = `
batatascript v${VERSION} — compilador que só faz eval 🥔 => 🍟

Uso:
  batatascript <arquivo.btts>        roda o arquivo
  batatascript -e "<código>"         roda o código direto
  batatascript                       abre o REPL
  batatascript --compile <arquivo>   só mostra a saída do compilador (stdout)
  batatascript --version | --help

O "compilador" é identidade: ele normaliza o arquivo (shebang, BOM, CRLF) e
devolve o mesmo JavaScript. Quem executa é o eval (vm), no mesmo processo.
`.trim();

function main(argv) {
  const args = argv.slice(2);

  if (args.length === 0) return repl();

  const [first, ...rest] = args;

  if (first === '--help' || first === '-h') {
    console.log(HELP);
    return 0;
  }

  if (first === '--version' || first === '-v') {
    console.log(VERSION);
    return 0;
  }

  if (first === '--compile' || first === '-c') {
    const file = rest[0];
    if (!file) {
      console.error('batatascript: --compile precisa de um arquivo');
      return 1;
    }
    process.stdout.write(compile(require('node:fs').readFileSync(path.resolve(file), 'utf8')));
    return 0;
  }

  if (first === '-e' || first === '--eval') {
    const code = rest.join(' ');
    if (!code) {
      console.error('batatascript: -e precisa de código');
      return 1;
    }
    run(code, { filename: '[eval]' });
    return 0;
  }

  if (first.startsWith('-')) {
    console.error(`batatascript: opção desconhecida "${first}"`);
    console.error('use --help pra ver o uso');
    return 1;
  }

  runFile(first);
  return 0;
}

function repl() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '🥔 > ',
    historySize: 200,
  });

  console.log(`batatascript v${VERSION} — digite código e enter (.exit pra sair)`);
  rl.prompt();

  rl.on('line', (line) => {
    const code = line.trim();
    if (!code) return rl.prompt();
    if (code === '.exit' || code === 'exit') return rl.close();

    try {
      const result = run(line, { filename: '[repl]' });
      if (result !== undefined) console.log(result);
    } catch (err) {
      console.error(err && err.stack ? err.stack.split('\n')[0] : err);
    }

    rl.prompt();
  });

  rl.on('close', () => {
    console.log('\naté a próxima colheita 🍟');
    process.exitCode = 0;
  });

  return 0;
}

try {
  process.exitCode = main(process.argv) || 0;
} catch (err) {
  console.error(err && err.message ? err.message : err);
  if (process.env.BATATASCRIPT_DEBUG) console.error(err);
  process.exitCode = 1;
}
