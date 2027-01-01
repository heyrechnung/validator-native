# Benchmark: heyrechnung and the KoSIT validator

This benchmark checks the same XRechnung documents with heyrechnung and with the
[KoSIT validator](https://github.com/itplr-kosit/validator), the reference
implementation in Java. It compares the results and the time.

Every release runs it on a GitHub-hosted runner. The
[workflow runs](https://github.com/heyrechnung/validator-native/actions/workflows/benchmark.yml)
show the report and the hardware.

## Run it yourself

You need Java 17 or later, Node.js 18 or later, `curl` and `unzip`, on Linux or on a Mac
with Apple silicon.

```sh
./run.sh         # latest version
./run.sh 0.1.3   # a specific version
```

The script downloads everything into `work` and verifies the checksums. The report is in
`work/report.md`. The script ends with exit code 1 if a result differs.

## Documents

The script takes five invoices from the official
[XRechnung test suite](https://github.com/itplr-kosit/xrechnung-testsuite) of 2026-08-31
(Apache 2.0), each in UBL and CII. For each of these ten files it adds four copies with one
mistake: no buyer reference, an unknown currency, a wrong amount due and a wrong tax rate.
Together these are 50 documents.

## Results

The KoSIT validator 1.6.3 uses its official
[XRechnung configuration](https://github.com/itplr-kosit/validator-configuration-xrechnung)
of 2026-08-31. For each document the script compares the verdict and the IDs of the failed
business rules.

## Time

| Case | KoSIT validator | heyrechnung |
| --- | --- | --- |
| New process | `java -jar validator-1.6.3-standalone.jar` with one invoice | `hey-validate --json` with the same invoice |
| Running process | Java API, one thread, log off | `hey-validate --json` with many invoices, one thread |

A new process is what a shell script or a CI job starts. The KoSIT validator loads the
rules of all its scenarios at every start, and this takes most of the time.

A running process is what a server does. Both tools have loaded their rules and have
checked all documents 20 times before the measurement starts. Then they check all documents
another 50 times. The report shows the average time per document, separately for the 20
documents without an attachment and the 30 documents with an attachment of about 200 KB.
Our time includes reading the file and writing the report as JSON.

The time for a new process is the median of five runs. Both tools create their normal
report. PDF/A is not part of the benchmark because the KoSIT validator does not check PDF
files.
