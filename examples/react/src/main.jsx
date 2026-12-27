import { createRoot } from 'react-dom/client'
import { ValidatorProvider, useValidation } from '@heyrechnung/validator-react'

function InvoiceCheck() {
  const { validate, report, error, isReady, isValidating } = useValidation()

  return (
    <main>
      <h1>Check an e-invoice</h1>
      <input
        type="file"
        accept=".xml,.pdf"
        disabled={!isReady}
        onChange={event => {
          const file = event.target.files?.[0]
          if (file) void validate(file)
        }}
      />
      {!isReady && !error && <p>Loading the validator…</p>}
      {isValidating && <p>Checking…</p>}
      {error && <p role="alert">{error.message}</p>}
      {report && !isValidating && (
        <>
          <h2>{report.outcome}</h2>
          <ul>
            {report.issues.map((issue, index) => (
              <li key={index}>
                <strong>{issue.rule ?? issue.validator}</strong> {issue.message}
              </li>
            ))}
            {report.notChecked.map((check, index) => (
              <li key={`open-${index}`}>
                Not checked: {check.label}, {check.reason}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

createRoot(document.getElementById('root')).render(
  <ValidatorProvider options={{ lang: 'en' }}>
    <InvoiceCheck />
  </ValidatorProvider>,
)
