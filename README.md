<a href="https://heyrechnung.de/en/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo-light.svg" alt="heyrechnung" height="48">
  </picture>
</a>

# heyrechnung: XRechnung, ZUGFeRD and Factur-X validator without Java

[heyrechnung](https://heyrechnung.de/en/validator-sdk/) validates e-invoices in your own
software: XRechnung, ZUGFeRD, Factur-X and EN 16931. Use it in the browser, in Node.js
and React or from PHP, Python, C#, Go, Ruby, Rust and any other language. You need no Java, no API key and no validation server. The report explains
errors in English or German and names the official rule.

**[Try it in your browser](https://heyrechnung.de/en/validator-sdk/#sdk-playground)** ·
[npm package](https://www.npmjs.com/package/@heyrechnung/validator) ·
[Command-line download](https://github.com/heyrechnung/validator-native/releases/latest) ·
[Auf Deutsch: E-Rechnung validieren ohne Java](https://heyrechnung.de/validator-sdk/)

[![heyrechnung validates an XRechnung and explains rule BR-CO-16: Amount due for payment does not add up](assets/finding.png)](https://heyrechnung.de/en/validator-sdk/#sdk-playground)

## Validate XRechnung and ZUGFeRD without Java

The common tools for checking XRechnung and PDF/A are Java programs. The heyrechnung
validator is written in Rust. It runs as WebAssembly in browsers and Node.js, and as a single
file of about 20 MB everywhere else.

| | [KoSIT validator](https://github.com/itplr-kosit/validator) and [veraPDF](https://github.com/veraPDF/veraPDF-library) | heyrechnung |
| --- | --- | --- |
| Java runtime | Required | Not needed |
| XRechnung rules | [Separate download](https://github.com/itplr-kosit/validator-configuration-xrechnung/releases) | Included |
| Invoice and PDF/A check | Two programs | One call |
| In a web page | Needs a server | Runs in the browser |
| In a Node.js project | Separate Java process or service | `npm install` |

The Linux binaries are statically linked, so a container image needs no extra
packages for them.

### Tested against Saxon, libxml2 and veraPDF

PDF/A validation uses [vera.rs](https://github.com/heyrechnung/vera.rs), our open-source
Rust port of veraPDF. The XML Schema engine is a port of libxml2, and the Schematron
engine is our own. We compare all three with established tools:

| Check | Compared with | Result |
| --- | --- | --- |
| XML Schema | libxml2 | Same result in 39,345 W3C test cases |
| Business rules | Saxon (Java) | No difference in 6,148 documents |
| PDF/A | veraPDF 1.30.4 (Java) | Same result for 3,712 PDFs at each of the 11 PDF/A levels |

[Read how we test the engines and which differences we know about](https://heyrechnung.de/en/technology/validation-engines/).

## E-invoice validation in your language

| You use | Install | Example |
| --- | --- | --- |
| Browser, TypeScript | [`@heyrechnung/validator`](https://www.npmjs.com/package/@heyrechnung/validator) | [Browser](#validate-e-invoices-in-the-browser) |
| Node.js | [`@heyrechnung/validator`](https://www.npmjs.com/package/@heyrechnung/validator) | [examples/node](examples/node) |
| React | [`@heyrechnung/validator-react`](https://www.npmjs.com/package/@heyrechnung/validator-react) | [examples/react](examples/react) |
| PHP | [`hey-validate`](#command-line) | [examples/php](examples/php) |
| Python | [`hey-validate`](#command-line) | [examples/python](examples/python) |
| C# / .NET | [`hey-validate`](#command-line) | [examples/csharp](examples/csharp) |
| Go | [`hey-validate`](#command-line) | [examples/go](examples/go) |
| Ruby | [`hey-validate`](#command-line) | [examples/ruby](examples/ruby) |
| Rust | [`hey-validate`](#command-line) | [examples/rust](examples/rust) |
| Shell, CI, other languages | [`hey-validate`](#command-line) | [Command line](#command-line) |

All of them return the same report. [examples/invoices](examples/invoices) contains
valid invoices and one with a wrong total, so you can test your integration.

## Validate e-invoices in the browser

```sh
npm install @heyrechnung/validator
```

```js
import { validate } from '@heyrechnung/validator'

// file is an XML or PDF File from a file input.
const report = await validate(file, { lang: 'en' })

console.log(report.outcome) // 'ok' | 'invalid' | 'unknown'
console.log(report.issues)  // What is wrong and where
```

Pass the file; the validator detects its format and selects the checks. Use
`{ lang: 'en' }` for English or `{ lang: 'de' }` for German. The default is German.

Everything runs locally in WebAssembly. The package sends no invoice data to a
server. Once the app and the WASM file have loaded, validation works offline.

<details>
<summary>Complete example with a file input</summary>

In a browser project with a bundler that serves WASM assets, add an input and a
place for the result:

```html
<input id="invoice" type="file" accept=".xml,.pdf" />
<pre id="result" aria-live="polite"></pre>
```

Run this in your JavaScript entry point after the elements exist:

```js
import { validate } from '@heyrechnung/validator'

const input = document.querySelector('#invoice')
const result = document.querySelector('#result')

input.onchange = async () => {
  const file = input.files?.[0]
  if (!file) return

  input.disabled = true
  result.textContent = 'Checking…'
  try {
    const report = await validate(file, { lang: 'en' })
    const status = {
      ok: 'Passed',
      invalid: 'Invalid invoice',
      unknown: 'Could not complete validation',
    }
    result.textContent = [
      status[report.outcome],
      ...report.issues.map(issue => issue.message),
      ...report.notChecked.map(check => check.reason),
    ].join('\n')
  } catch (error) {
    result.textContent = `Validation failed: ${error.message}`
  } finally {
    input.disabled = false
  }
}
```

</details>

## Validate e-invoices in Node.js

The same package has a `/node` import. It supports Node.js 18 or later.

```js
import { readFile } from 'node:fs/promises'
import { validate } from '@heyrechnung/validator/node'

const report = await validate(await readFile('invoice.pdf'), { lang: 'en' })
console.log(report.outcome)
```

In Deno, import `npm:@heyrechnung/validator/node`.

## Validate e-invoices in React

```sh
npm install @heyrechnung/validator @heyrechnung/validator-react
```

```jsx
import { ValidatorProvider, useValidation } from '@heyrechnung/validator-react'

function InvoiceUpload() {
  const { validate, report, isReady, isValidating } = useValidation()
  return <>
    <input type="file" disabled={!isReady} onChange={e => {
      const file = e.target.files?.[0]
      if (file) void validate(file)
    }} />
    <p>{isValidating ? 'Checking…' : report?.outcome}</p>
  </>
}

export function App() {
  return <ValidatorProvider options={{ lang: 'en' }}>
    <InvoiceUpload />
  </ValidatorProvider>
}
```

For an invoice editor, `useValidation(xml, { debounceMs: 300 })` checks the XML while
the user types.

## Command line

Download `hey-validate` for Linux (x64, arm64), macOS (arm64) or Windows (x64) from the
[latest release](https://github.com/heyrechnung/validator-native/releases/latest).

```sh
curl -fsSL https://github.com/heyrechnung/validator-native/releases/latest/download/hey-validate-linux-x64.tar.gz | tar -xz
./hey-validate --lang en invoice.xml
```

Add `--json` for the full report. An invalid invoice ends with exit code 1, so a CI
job fails without further code.

### Validate XRechnung and ZUGFeRD in PHP, Python, C#, Go, Ruby and Rust

Start `hey-validate` with `--json`, read its standard output and accept the exit codes 0
and 1. In PHP:

```php
$process = proc_open(['./hey-validate', '--json', '--lang', 'en', 'invoice.xml'], [1 => ['pipe', 'w']], $pipes);
$report = json_decode(stream_get_contents($pipes[1]), true);
proc_close($process);

echo $report['outcome'];
```

The complete examples for [PHP](examples/php), [Python](examples/python),
[C#](examples/csharp), [Go](examples/go), [Ruby](examples/ruby) and
[Rust](examples/rust) also handle files that cannot be read.

## Supported e-invoice formats

| Format | What is supported |
| --- | --- |
| EN 16931 | UBL and CII invoices |
| XRechnung 3.0.x | UBL and CII invoices |
| Factur-X / ZUGFeRD | MINIMUM, BASIC WL, BASIC, EN 16931 and EXTENDED profiles |
| France CTC | UBL, CII and Factur-X |

UBL credit notes are supported too. MINIMUM and BASIC WL have their own rules;
passing them does not mean passing EN 16931.

The Peppol BIS Billing 3.0 rules are not included. A Peppol invoice is checked against
EN 16931. If that finds no errors, `outcome` is `unknown` and `notChecked` names the
missing Peppol rules.

For ZUGFeRD and Factur-X PDFs, the validator extracts the attached invoice XML and
checks both the invoice and the PDF. It uses the PDF/A level declared in the file, or
PDF/A-3b if it cannot identify one.

### Official XRechnung and EN 16931 rules

The validator runs the published Schematron rule files from CEN, KoSIT and FNFE-MPE.
For XRechnung, that includes the XML schema, the EN 16931 rules, the German BR-DE
rules and the 21 Peppol rules that XRechnung adopts. Reports keep rule IDs such as
`BR-DE-15` and the original rule text.

Each release includes fixed rule versions. You choose when to update. In JavaScript,
`rulesets()` lists the included versions:

```js
import { rulesets } from '@heyrechnung/validator'

console.table(await rulesets())
```

## Error messages your users understand

Each issue includes a message you can show to the user. For example, a missing invoice
number produces these fields:

```json
{
  "severity": "error",
  "validator": "schematron",
  "rule": "BR-02",
  "ruleset": "xrechnung-ubl",
  "location": "/Invoice[1]",
  "title": "Invoice number missing or only spaces",
  "message": "Invoice number is missing, empty, or only spaces. Enter it on the invoice or the credit note.",
  "terms": [{ "id": "BT-1", "label": "Invoice number" }],
  "normative": "An Invoice shall have an Invoice number (BT-1).",
  "source": { "kind": "ours", "written": true }
}
```

Use `message` to explain the error, `terms` to identify the affected invoice field and
`normative` to show the original rule. The explanations are included in the package. No
AI service is called. If a rule has no explanation of ours, `message` contains the
original rule text and `source.kind` is `original`. XML schema errors have no `rule`
and keep their original English text.

## Validation results

| `outcome` | Exit code | Meaning | Details |
| --- | --- | --- | --- |
| `ok` | 0 | All required checks passed | `steps` and any warnings in `issues` |
| `invalid` | 1 | A check failed | `issues` |
| `unknown` | 1 | No check failed, but a required check could not be completed | `notChecked` |

`hey-validate` ends with exit code 2 and no report if it cannot read the file.

An unknown invoice profile does not count as a pass. `notChecked` explains which checks
could not run.

## More for JavaScript

List which rules passed, failed or did not apply:

```js
const report = await validate(file, { lang: 'en', rules: true })

for (const step of report.steps) {
  for (const rule of step.rules ?? []) {
    console.log(rule.id, rule.result) // 'passed' | 'failed' | 'notApplicable'
  }
}
```

Read the invoice XML from a PDF, or check edited XML together with the original PDF:

```js
import { extractInvoice, validate } from '@heyrechnung/validator'

const xml = await extractInvoice(pdfFile) // Uint8Array | undefined
const report = await validate({ file: pdfFile, invoice: editedXml }, { lang: 'en' })
```

| Import | Use it for |
| --- | --- |
| `@heyrechnung/validator` | Full browser build: XML Schema, Schematron and PDF/A |
| `@heyrechnung/validator/node` | The same checks in Node.js |
| `@heyrechnung/validator/xml` | Smaller browser build without the PDF/A engine |
| `@heyrechnung/validator-react` | `ValidatorProvider` and `useValidation` |
| `@heyrechnung/validator-core` | Shared TypeScript types |

The [npm page](https://www.npmjs.com/package/@heyrechnung/validator) also covers custom
WASM URLs and Web Workers.

## E-Rechnung validieren ohne Java

heyrechnung prüft XRechnung, ZUGFeRD und Factur-X direkt in deiner Software: im Browser,
auf dem Server oder auf der Kommandozeile. Geprüft werden das XML-Schema, die
Geschäftsregeln der EN 16931 und bei ZUGFeRD auch PDF/A. Die Rechnungen bleiben auf deinem
Rechner oder Server.

Mehr dazu steht auf der Seite
[Validator SDK: E-Rechnungen in eigener Software validieren](https://heyrechnung.de/validator-sdk/).
Für einzelne Rechnungen gibt es kostenlose Werkzeuge im Browser:

- [E-Rechnung-Validator für XRechnung und ZUGFeRD](https://heyrechnung.de/tools/e-rechnung-validator/)
- [XRechnung-Viewer: E-Rechnung öffnen und lesen](https://heyrechnung.de/tools/e-rechnung-oeffnen/)
- [E-Rechnung bearbeiten](https://heyrechnung.de/tools/e-rechnung-bearbeiten/)
- [Leitweg-ID zur XRechnung hinzufügen](https://heyrechnung.de/tools/leitweg-id-hinzufuegen/)

## About heyrechnung

[heyrechnung](https://heyrechnung.de/en/) develops software for e-invoicing and ERP. The
engines in this validator also check the e-invoices in our own product. We offer free
tools for single invoices, with no installation:

- [E-invoice validator for XRechnung and ZUGFeRD](https://heyrechnung.de/en/tools/e-invoice-validator/)
- [Create an e-invoice from a PDF](https://heyrechnung.de/en/tools/pdf-to-e-invoice/)
- [Create an XRechnung from a Word file](https://heyrechnung.de/en/tools/word-to-xrechnung/)
- [Add a Leitweg-ID to an invoice](https://heyrechnung.de/en/tools/add-leitweg-id/)

## License

Free for evaluation and development, also for companies. Production use requires a
commercial license. Write to
[hello@heyrechnung.de](mailto:hello@heyrechnung.de?subject=Validator%20SDK) or read more
on [heyrechnung.de](https://heyrechnung.de/en/validator-sdk/).

The full text of the hey SDK Validator Evaluation License 1.0 is in every download and
npm package. Independent third-party licenses remain applicable.

The PDF/A engine [vera.rs](https://github.com/heyrechnung/vera.rs) is an independent port
of [veraPDF](https://verapdf.org) under the
[Mozilla Public License 2.0](https://mozilla.org/MPL/2.0/), and its source code is public.
`THIRD_PARTY_NOTICES.md` in the download and in `@heyrechnung/validator` names the exact
version and lists all other third-party software and rules with their licenses.
