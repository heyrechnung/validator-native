<a href="https://heyrechnung.de/en/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo-light.svg" alt="heyrechnung" height="48">
  </picture>
</a>

# heyrechnung: XRechnung, ZUGFeRD and Factur-X validator without Java

[heyrechnung](https://heyrechnung.de/en/validator-sdk/) validates XRechnung, ZUGFeRD,
Factur-X and EN 16931 invoices in your own software. You need no Java, no API key and no
validation server. Use it in the browser, in Node.js and React or from PHP, Python, C#,
Go, Ruby, Rust and any other language. The report explains errors in English or German
and names the official rule.

**[Try it in your browser](https://heyrechnung.de/en/validator-sdk/#sdk-playground)** ·
[npm package](https://www.npmjs.com/package/@heyrechnung/validator) ·
[Command-line download](https://github.com/heyrechnung/validator-native/releases/latest)

## Faster than Saxon and the KoSIT validator

We checked the same XRechnung invoices with `hey-validate` and the KoSIT validator, both
with XML Schema and all business rules:

| XRechnung | KoSIT validator 1.6.3 | heyrechnung | heyrechnung is |
| --- | --- | --- | --- |
| Start the program and check one invoice | 3,240 ms | 37 ms | **87 times as fast** |
| Running program | 3.81 ms | 0.61 ms | **6.2 times as fast** |
| Running program, 200 KB attachment | 8.50 ms | 1.75 ms | **4.9 times as fast** |

The KoSIT validator runs its rules with Saxon, a Java engine. Our native engine alone is up
to 3.9 times as fast as Saxon:

| EN 16931 rules | Saxon-HE 12.8 | heyrechnung | heyrechnung is |
| --- | --- | --- | --- |
| Small invoice | 1.46 ms | 0.40 ms | **3.6 times as fast** |
| 100 invoice lines | 17.8 ms | 4.5 ms | **3.9 times as fast** |
| 500 invoice lines | 82.4 ms | 22.1 ms | **3.7 times as fast** |
| Loading the rules | 892 ms | 13 ms | **68 times as fast** |

With KoSIT's additional XRechnung rules it is 1.4 to 2.4 times as fast.
[All times](#speed)

## Same results as KoSIT, Saxon, libxml2 and veraPDF

| Check | Compared with | Result |
| --- | --- | --- |
| XRechnung | KoSIT validator 1.6.3 (Java) | Same verdict for 1,011 documents |
| Business rules | Saxon-HE 12.8 (Java) | No difference in 6,553 documents |
| PDF/A | veraPDF 1.30.4 (Java) | No difference in 16,712 PDFs |
| XML Schema | libxml2 | No difference in 39,345 W3C test cases |

These numbers include 5,115 XML documents and 13,000 PDFs that we changed at random.
[All results](#comparisons-and-fuzzing)

For every release, a
[public GitHub Actions job](https://github.com/heyrechnung/validator-native/actions/workflows/benchmark.yml)
checks 50 XRechnung documents with heyrechnung and the KoSIT validator and compares results
and time.

PDF/A validation uses [vera.rs](https://github.com/heyrechnung/vera.rs), our open-source
Rust port of veraPDF. The XML Schema engine is a port of libxml2, and the Schematron
engine is our own.
[Read how we test the engines and which differences we know about](https://heyrechnung.de/en/technology/validation-engines/).

## Validate XRechnung and ZUGFeRD without Java

[![heyrechnung validates an XRechnung and explains rule BR-CO-16: Amount due for payment does not add up](assets/finding.png)](https://heyrechnung.de/en/validator-sdk/#sdk-playground)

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

To check many invoices, pass all files in one call. The program loads the rules only once.
`--json` then prints one line per file:

```sh
./hey-validate --json invoices/*.xml
```

```json
{"file":"invoices/1.xml","report":{"outcome":"ok"}}
{"file":"invoices/2.xml","error":"Permission denied (os error 13)"}
```

`report` is shortened here. The exit code is the highest one of all files.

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
  "about": "Invoice number identifies the invoice or the credit note.",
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

`hey-validate` ends with exit code 2 if it cannot read a file.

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

## Test and benchmark results

### Speed

We measured `hey-validate` 0.1.3 and the KoSIT validator on an Apple M1 Max on 2027-01-01,
with five official XRechnung examples in UBL and CII and four invalid copies of each. The
time to start and check one invoice is the median of five runs. The other times are averages
after 20 warm-up rounds. The script is in [benchmark](benchmark).

Native engine and Saxon-HE 12.8 on an Apple M1 Max, 2026-12-30:

| | EN 16931, Saxon | EN 16931, heyrechnung | XRechnung, Saxon | XRechnung, heyrechnung |
| --- | --- | --- | --- | --- |
| Small invoice | 1.46 ms | 0.40 ms | 0.34 ms | 0.14 ms |
| 100 lines | 17.8 ms | 4.5 ms | 2.9 ms | 1.8 ms |
| 500 lines | 82.4 ms | 22.1 ms | 13.2 ms | 8.9 ms |
| 8,000 lines | 1,281 ms | 381 ms | 204 ms | 149 ms |
| Loading the rules | 892 ms | 13 ms | 584 ms | 1.9 ms |

The invoices are UBL. Each time is the median CPU time to parse the invoice, check it and
write the result in a running process. Both engines checked 979 EN 16931 rules. Of KoSIT's
additional XRechnung rules, heyrechnung checked 76 and Saxon 55. We measured loading once,
in a new process. It does not include starting Java or converting the rules to XSLT for
Saxon.

`@heyrechnung/validator` as WebAssembly in Node.js 24.3 on the same computer, 2027-01-01:

| File | First check | Each further check |
| --- | --- | --- |
| XRechnung, UBL | 144 ms | 0.9 ms |
| XRechnung, CII | 115 ms | 1.3 ms |
| ZUGFeRD PDF, including PDF/A | 107 ms | 2.1 ms |

The first check also compiles the schema and the rules. Loading the WebAssembly file takes
another 25 ms.

### Comparisons and fuzzing

| Compared with | Files | Source | Differences | Date |
| --- | --- | --- | --- | --- |
| KoSIT validator 1.6.3 | 1,011 XRechnung documents | KoSIT | 0 | 2026-12-31 |
| Saxon-HE 12.8 | 1,203 EN 16931 documents | CEN | 0 | 2027-01-01 |
| Saxon-HE 12.8 | 86 XRechnung documents | KoSIT | 0 | 2027-01-01 |
| Saxon-HE 12.8 | 149 Factur-X invoices | ZUGFeRD corpus | 0 | 2027-01-01 |
| Saxon-HE 12.8, fuzzing | 1,083 EN 16931 documents | CEN | 0 | 2026-12-30 |
| Saxon-HE 12.8, fuzzing | 576 XRechnung documents | KoSIT | 0 | 2026-12-30 |
| Saxon-HE 12.8, fuzzing | 3,456 French CTC documents | FNFE | 0 | 2026-12-30 |
| veraPDF 1.30.4 | 3,712 PDFs at 11 PDF/A levels | PDF corpora | 0 | 2026-12-31 |
| veraPDF 1.30.4, fuzzing | 13,000 PDFs at 5 PDF/A levels | PDF corpora | 0 | 2026-12-27 |
| libxml2 | 39,345 XSD 1.0 cases | W3C | 0 | 2026-12-31 |

**KoSIT.** We compare the verdict. The files are the 86 documents of the official test suite
and 925 copies with one change each. KoSIT rejects 881 of them. You can repeat a smaller
comparison with the script in [benchmark](benchmark).

**Saxon.** We compare rule IDs, locations and messages. The fuzzer changes one place in each
document, for example `220.00` to `20.00`. In 303 of these documents a rule stops with an
error in both engines. Saxon cannot read the encoding of one more ZUGFeRD invoice.

**veraPDF.** We compare the result of every rule. The fuzzer changes bytes, objects, page
content, fonts and metadata. veraPDF gives no result for about 2,200 of the changed PDFs at
each level.

**libxml2.** In 588 cases libxml2 returns a different result than the W3C suite expects, and so
does our engine.

**XPath.** Our engine passes 14,926 of the 14,968 XPath 2.0 cases in the
[W3C test suite](https://github.com/w3c/qt3tests). We skip 36 cases. In 6 cases it accepts
functions that only exist in XSLT, because real rule files use them.

The invoices come from [CEN](https://github.com/ConnectingEurope/eInvoicing-EN16931)
(EUPL 1.2), [KoSIT](https://github.com/itplr-kosit/xrechnung-testsuite) (Apache 2.0),
[FNFE](https://github.com/fnfempe/France_RFE) (Apache 2.0) and the
[ZUGFeRD corpus](https://github.com/ZUGFeRD/corpus) (Apache 2.0). The PDFs come from the
[veraPDF corpus](https://github.com/veraPDF/veraPDF-corpus) (CC BY 4.0), the
[veraPDF regression tests](https://github.com/veraPDF/veraPDF-regression-tests) (CC0 1.0), the
ZUGFeRD corpus and
[pdf-differences](https://github.com/pdf-association/pdf-differences) (Apache 2.0). The
packages do not contain any test files.

### Size

| Download | Size |
| --- | --- |
| WebAssembly file, brotli-compressed | 2.31 MB |
| WebAssembly file without PDF/A, brotli-compressed | 1.61 MB |
| `hey-validate`, compressed | 5 MB |
| `hey-validate`, unpacked | 18 to 21 MB |

## About heyrechnung

[heyrechnung](https://heyrechnung.de/en/) develops software for e-invoicing and ERP. We
use the engines of this validator in our own products:

- [Hey Craft](https://heyrechnung.de/en/hey-craft/): quotes, invoices and accounting for
  trades and freelancers
- [heyrechnung IDE](https://heyrechnung.de/en/tools/): opens, edits and validates
  XRechnung and ZUGFeRD invoices in the browser and on macOS

<a href="https://heyrechnung.de/en/tools/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/ide-dark.webp">
    <img src="assets/ide-light.webp" alt="The heyrechnung IDE explains rule BR-CO-15 in an invoice with a wrong total">
  </picture>
</a>

We also offer free tools for single invoices, with no installation:

- [E-invoice validator for XRechnung and ZUGFeRD](https://heyrechnung.de/en/tools/e-invoice-validator/)
- [Create an e-invoice from a PDF](https://heyrechnung.de/en/tools/pdf-to-e-invoice/)
- [Create an XRechnung from a Word file](https://heyrechnung.de/en/tools/word-to-xrechnung/)
- [Add a Leitweg-ID to an invoice](https://heyrechnung.de/en/tools/add-leitweg-id/)

## License

Free for evaluation and development, also for companies. Production use requires a
commercial license, which is available on request. Write to
[hello@heyrechnung.de](mailto:hello@heyrechnung.de?subject=Validator%20SDK) or read more
on [heyrechnung.de](https://heyrechnung.de/en/validator-sdk/).

The full text of the hey SDK Validator Evaluation License 1.0 is in every download and
npm package. Independent third-party licenses remain applicable.

The PDF/A engine [vera.rs](https://github.com/heyrechnung/vera.rs) is an independent port
of [veraPDF](https://verapdf.org) under the
[Mozilla Public License 2.0](https://mozilla.org/MPL/2.0/), and its source code is public.
`THIRD_PARTY_NOTICES.md` in the download and in `@heyrechnung/validator` names the exact
version and lists all other third-party software and rules with their licenses.
