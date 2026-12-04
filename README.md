![Batascript Logo](batatascript.png)
> "You harvest what you plant"

> "Do you better prefer potato or to study? I better prefer potato and to study."

**Batatascript** é uma linguagem de paradigma rural que transforma código JavaScript em código JavaScript 🥔 => 🍟

E, sendo bem honesta: **o compilador só faz eval**. Não tem AST, não tem codegen, não tem plugin.
O passo de compilação é identidade (tira shebang/BOM, normaliza quebra de linha) e quem executa é o
`vm` do Node, no mesmo processo. O que você planta é o que você colhe.

## Instalando

```bash
npm install batatascript
# ou
yarn add batatascript
```

Requer **Node 18+**. Zero dependências.

## Usando na linha de comando

```bash
# roda um arquivo .btts
batatascript hello.btts

# avalia código direto
batatascript -e "console.log(6 * 7)"

# só mostra a saída do "compilador" (o código normalizado)
batatascript --compile hello.btts

# sem argumentos: REPL
batatascript
```

`hello.btts`:

```javascript
console.log('Hello World 🍟');
```

```console
$ batatascript hello.btts
Hello World 🍟
```

Erro em runtime sai com **exit code 1** e a mensagem no stderr — dá pra usar em CI.

## Usando como biblioteca

```js
const { compile, run, runFile } = require('batatascript');

compile('console.log(1)');   // => o mesmo código, normalizado
run('1 + 1');                // => 2
runFile('./hello.btts');     // lê e roda o arquivo

// injetando valores no contexto do eval
run('batata * 2', { globals: { batata: 21 } }); // => 42
```

O contexto tem `console`, timers, `URL`, `Buffer` e um `process` enxuto. Nada de `require`
implícito: o código roda isolado do escopo do módulo.

## Por que "só eval"?

Porque a piada já era boa: um compilador que devolve o mesmo JavaScript é mais honesto do que
um que finge compilar. Aqui o contrato é explícito — `compile()` é identidade, `run()` é eval —
e os dois são testados (`npm test`, 13 casos cobrindo CLI, erro e contexto).

## Batata plugins

Nenhum. De verdade. 🥔

## Licença

ISC
