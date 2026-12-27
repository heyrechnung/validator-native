import { readFile } from 'node:fs/promises'
import { validate } from '@heyrechnung/validator/node'

const path = process.argv[2] ?? '../invoices/xrechnung-wrong-total.xml'
const report = await validate(await readFile(path), { lang: 'en' })

console.log(`${path}: ${report.outcome}`)
for (const issue of report.issues) {
  console.log(`${issue.rule ?? issue.validator}: ${issue.message}`)
}
for (const check of report.notChecked) {
  console.log(`Not checked: ${check.label}, ${check.reason}`)
}

process.exitCode = report.outcome === 'ok' ? 0 : 1
