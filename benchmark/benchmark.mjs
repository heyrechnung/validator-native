import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { cpus, totalmem } from 'node:os'
import { basename, join } from 'node:path'

const version = process.argv[2]
const DOCUMENTS = 'work/documents'
const HEY_VALIDATE = 'work/cli/hey-validate'
const PROCESS_RUNS = 5
const WARMUP_ROUNDS = 20
const MEASURED_ROUNDS = 50

// From the official XRechnung test suite, each in UBL and CII.
const GROUPS = {
  'without attachment': ['01.01a', '01.10a'],
  'with an attachment of 200 KB': ['01.15a', '02.01a', '03.01a'],
}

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

const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length

mkdirSync(DOCUMENTS, { recursive: true })
const createDocuments = name => ['ubl', 'uncefact'].flatMap(syntax => {
  const example = `${name}-INVOICE_${syntax}`
  const xml = readFileSync(`work/testsuite/instances/standard/${example}.xml`, 'utf8')
  const copies = Object.entries(CHANGES).map(([change, [pattern, replacement]]) => {
    const copy = xml.replace(pattern, replacement)
    if (copy === xml) throw new Error(`"${change}" does not change ${example}`)
    return [`${example}, ${change}.xml`, copy]
  })
  return [[`${example}.xml`, xml], ...copies].map(([file, content]) => {
    writeFileSync(join(DOCUMENTS, file), content)
    return file
  })
})
const groups = Object.entries(GROUPS).map(([name, examples]) => ({ name, files: examples.flatMap(createDocuments) }))

const timeProcess = (command, args) => {
  const start = performance.now()
  const { status, stderr } = spawnSync(command, args, { encoding: 'utf8' })
  const time = performance.now() - start
  if (status !== 0) throw new Error(`${command} ended with ${status}: ${stderr}`)
  return time
}
const invoice = join(DOCUMENTS, groups[0].files[0])
const processTimes = { kosit: [], hey: [] }
for (let run = 0; run <= PROCESS_RUNS; run++) {
  const kosit = timeProcess('java', ['-jar', 'work/kosit.jar', '-s', 'work/configuration/scenarios.xml',
    '-r', 'work/configuration', '-o', 'work/kosit-reports', invoice])
  const hey = timeProcess(HEY_VALIDATE, ['--json', invoice])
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
const kositTimes = new Map(), kositResults = new Map()
for (const line of readFileSync('work/kosit.tsv', 'utf8').trimEnd().split('\n')) {
  const [kind, ...fields] = line.split('\t')
  if (kind === 'time') kositTimes.set(fields[0], [...kositTimes.get(fields[0]) ?? [], Number(fields[1])])
  else kositResults.set(fields[0], { verdict: fields[1], rules: fields[2] })
}

// One process checks all documents of a group again and again and prints one line for each.
const runHeyValidate = files => new Promise((resolve, reject) => {
  const round = files.map(file => join(DOCUMENTS, file))
  const rounds = Array(WARMUP_ROUNDS + MEASURED_ROUNDS).fill(round).flat()
  const child = spawn(HEY_VALIDATE, ['--json', ...rounds], { stdio: ['ignore', 'pipe', 'inherit'] })
  const chunks = []
  let lines = 0, warm, last
  child.stdout.on('data', chunk => {
    last = performance.now()
    chunks.push(chunk)
    for (const byte of chunk) if (byte === 10) lines++
    if (!warm && lines >= WARMUP_ROUNDS * files.length) warm = { lines, time: last }
  })
  child.on('error', reject)
  child.on('close', () => {
    if (lines !== rounds.length) return reject(new Error(`${lines} reports for ${rounds.length} documents`))
    const reports = Buffer.concat(chunks).toString().split('\n', files.length).map(line => JSON.parse(line))
    resolve({ time: (last - warm.time) / (lines - warm.lines), reports })
  })
})

const heyResults = new Map()
for (const group of groups) {
  const { time, reports } = await runHeyValidate(group.files)
  group.hey = time
  group.kosit = mean(group.files.flatMap(file => kositTimes.get(file)))
  for (const { file, report: { outcome, issues } } of reports) {
    const failed = issues.filter(i => i.validator === 'schematron' && i.severity === 'error').map(i => i.rule)
    heyResults.set(basename(file), { verdict: outcome === 'ok' ? 'valid' : outcome, rules: [...new Set(failed)].sort().join(',') })
  }
}

const rows = [...kositResults].sort(([a], [b]) => a < b ? -1 : 1).map(([file, kosit]) => {
  const hey = heyResults.get(file)
  return { file, kosit, hey, same: kosit.verdict === hey.verdict && kosit.rules === hey.rules }
})
const same = rows.filter(row => row.same).length
const table = (head, body) => [head, head.map(() => '---'), ...body].map(row => `| ${row.join(' | ')} |`).join('\n')
const ms = value => value < 10 ? `${value.toFixed(2)} ms` : `${Math.round(value).toLocaleString('en')} ms`
const timeRow = (name, kosit, hey) => [name, ms(kosit), ms(hey), `${(kosit / hey).toFixed(1)} times as fast`]
const result = ({ verdict, rules }) => [verdict, rules.replaceAll(',', ', ')].filter(Boolean).join(': ')
const java = spawnSync('java', ['-version'], { encoding: 'utf8' }).stderr.split('\n')[1]

const report = `# heyrechnung ${version} and KoSIT validator 1.6.3

${new Date().toISOString().slice(0, 10)}, ${cpus()[0].model.trim()}, ${cpus().length} cores, ${Math.round(totalmem() / 2 ** 30)} GB memory, ${process.platform} ${process.arch}, ${java}, Node.js ${process.version}

## Time per invoice

${table(['', 'KoSIT validator', 'heyrechnung', 'heyrechnung is'], [
  timeRow('New process for one invoice', median(processTimes.kosit), median(processTimes.hey)),
  ...groups.map(({ name, kosit, hey }) => timeRow(`Running process, invoice ${name}`, kosit, hey)),
])}

## Results

Same verdict and same failed rules for ${same} of ${rows.length} documents.

${table(['Document', 'KoSIT validator', 'heyrechnung', 'Same'],
  rows.map(({ file, kosit, hey, same }) => [file.replace('.xml', ''), result(kosit), result(hey), same ? 'yes' : '**no**']))}
`
writeFileSync('work/report.md', report)
console.log(report)
if (same !== rows.length) process.exitCode = 1
