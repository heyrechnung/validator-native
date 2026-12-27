# XRechnung and ZUGFeRD validation examples

These examples validate e-invoices with
[heyrechnung](https://heyrechnung.de/en/validator-sdk/), without Java. Each
example prints or shows the outcome and explains every error. Without an argument, the
scripts check `invoices/xrechnung-wrong-total.xml`.

Node.js and React install the validator from npm:

| Folder | Run in that folder |
| --- | --- |
| [node](node) | `npm install && node validate.js ../invoices/xrechnung-ubl.xml` |
| [react](react) | `npm install && npm run dev` |

The other examples call the `hey-validate` binary. Download the
[latest release](https://github.com/heyrechnung/validator-native/releases/latest) for
your platform and unpack it into this `examples` folder.

| Folder | Run in that folder |
| --- | --- |
| [php](php) | `php validate.php ../invoices/xrechnung-ubl.xml` |
| [python](python) | `python3 validate.py ../invoices/xrechnung-ubl.xml` |
| [csharp](csharp) | `dotnet run validate.cs ../invoices/xrechnung-ubl.xml` (.NET 10 or later) |
| [go](go) | `go run validate.go ../invoices/xrechnung-ubl.xml` |
| [ruby](ruby) | `ruby validate.rb ../invoices/xrechnung-ubl.xml` |
| [rust](rust) | `cargo run -- ../invoices/xrechnung-ubl.xml` |

The companies, people and tax numbers in [invoices](invoices) are fictional.
