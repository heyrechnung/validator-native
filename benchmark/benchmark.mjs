import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { cpus, totalmem } from 'node:os'
import { join } from 'node:path'
import { createValidator } from '@heyrechnung/validator/node'

const version = process.argv[2]
const DOCUMENTS = 'work/documents'
const PROCESS_RUNS = 5
const WARMUP_ROUNDS = 20
const MEASURED_ROUNDS = 20

// From the official XRechnung test suite, each in UBL and CII.
const EXAMPLES = ['01.01a', '01.10a', '01.15a', '02.01a', '03.01a']
  .flatMap(name => [`${name}-INVOICE_ubl`, `${name}-INVOICE_uncefact`])

// Each change makes one invalid copy of an example.
const CHANGES = {
  'no buyer reference': [/<(\w+:BuyerReference)>[^<]*<\/\1>/, ''],
  'unknown currency': [/<(\w+:(?:DocumentCurrencyCode|InvoiceCurrencyCode))>[^<]*</, '<$1>XXZ<'],
  'wrong amount due': [/<(\w+:(?:PayableAmount|DuePayableAmount)[^>]*)>[^<]*</, '<$1>1.23<'],
  'wrong tax rate': [/<(\w+:(?:Percent|RateApplicablePercent))>[^<]*</, '<$1>3<'],
}

const median = values => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = sorted.length >> 1
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

mkdirSync(DOCUMENTS, { recursive: true })
for (const example of EXAMPLES) {
  const xml = readFileSync(`work/testsuite/instances/standard/${example}.xml`, 'utf8')
  writeFileSync(join(DOCUMENTS, `${example}.xml`), xml)
  for (const [change, [pattern, replacement]] of Object.entries(CHANGES)) {
    const copy = xml.replace(pattern, replacement)
    if (copy === xml) throw new Error(`"${change}" does not change ${example}`)
    writeFileSync(join(DOCUMENTS, `${example}, ${change}.xml`), copy)
  }
}

const timeProcess = (command, args) => {
  const start = performance.now()
  const { status, stderr } = spawnSync(command, args, { encoding: 'utf8' })
  const time = performance.now() - start
  if (status !== 0) throw new Error(`${command} ended with ${status}: ${stderr}`)
  return time
}
const invoice = join(DOCUMENTS, `${EXAMPLES[0]}.xml`)
const processTimes = { kosit: [], hey: [] }
for (let run = 0; run <= PROCESS_RUNS; run++) {
  const kosit = timeProcess('java', ['-jar', 'work/kosit.jar', '-s', 'work/configuration/scenarios.xml',
    '-r', 'work/configuration', '-o', 'work/kosit-reports', invoice])
  const hey = timeProcess('work/cli/hey-validate', ['--json', invoice])
  // The first run fills the disk cache.
  if (run > 0) {
    processTimes.kosit.push(kosit)
    processTimes.hey.push(hey)
  }
}

// Without its log, so that writing the log does not count as validation time.
execFileSync('java', ['-Dorg.slf4j.simpleLogger.defaultLogLevel=error', '-cp', 'work/kosit.jar',
  'KositBenchmark.java', 'work/configuration', DOCUMENTS, 'work/kosit.tsv',
  String(WARMUP_ROUNDS), String(MEASURED_ROUNDS)], { stdio: 'inherit' })
const kositTimes = [], kositResults = new Map()
for (const line of readFileSync('work/kosit.tsv', 'utf8').trimEnd().split('\n')) {
  const [kind, ...fields] = line.split('\t')
  if (kind === 'time') kositTimes.push(Number(fields[0]))
  else kositResults.set(fields[0], { verdict: fields[1], rules: fields[2] })
}

const validator = await createValidator()
const heyTimes = [], heyResults = new Map()
for (let round = 0; round < WARMUP_ROUNDS + MEASURED_ROUNDS; round++) {
  for (const file of readdirSync(DOCUMENTS)) {
    const document = readFileSync(join(DOCUMENTS, file))
    const start = performance.now()
    const { outcome, issues } = await validator.validate(document)
    const time = performance.now() - start
    if (round >= WARMUP_ROUNDS) heyTimes.push(time)
    if (round > 0) continue
    const failed = issues.filter(i => i.validator === 'schematron' && i.severity === 'error').map(i => i.rule)
    heyResults.set(file, { verdict: outcome === 'ok' ? 'valid' : outcome, rules: [...new Set(failed)].sort().join(',') })
  }
}

const rows = [...kositResults].sort(([a], [b]) => a < b ? -1 : 1).map(([file, kosit]) => {
  const hey = heyResults.get(file)
  return { file, kosit, hey, same: kosit.verdict === hey.verdict && kosit.rules === hey.rules }
})
const same = rows.filter(row => row.same).length
const table = (head, body) => [head, head.map(() => '---'), ...body].map(row => `| ${row.join(' | ')} |`).join('\n')
const ms = value => value < 10 ? `${value.toFixed(1)} ms` : `${Math.round(value).toLocaleString('en')} ms`
const timeRow = (name, kosit, hey) => [name, ms(kosit), ms(hey), `${(kosit / hey).toFixed(1)}x`]
const result = ({ verdict, rules }) => [verdict, rules.replaceAll(',', ', ')].filter(Boolean).join(': ')
const java = spawnSync('java', ['-version'], { encoding: 'utf8' }).stderr.split('\n')[1]

const report = `# heyrechnung ${version} and KoSIT validator 1.6.3

${new Date().toISOString().slice(0, 10)}, ${cpus()[0].model.trim()}, ${cpus().length} cores, ${Math.round(totalmem() / 2 ** 30)} GB memory, ${process.platform} ${process.arch}, ${java}, Node.js ${process.version}

## Time per invoice

${table(['', 'KoSIT validator', 'heyrechnung', 'Ratio'], [
  timeRow('New process for one invoice', median(processTimes.kosit), median(processTimes.hey)),
  timeRow('Running process', median(kositTimes), median(heyTimes)),
])}

## Results

Same verdict and same failed rules for ${same} of ${rows.length} documents.

${table(['Document', 'KoSIT validator', 'heyrechnung', 'Same'],
  rows.map(({ file, kosit, hey, same }) => [file.replace('.xml', ''), result(kosit), result(hey), same ? 'yes' : '**no**']))}
`
writeFileSync('work/report.md', report)
console.log(report)
if (same !== rows.length) process.exitCode = 1
