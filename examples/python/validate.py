import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent


def validate_invoice(path):
    process = subprocess.run(
        [HERE / "../hey-validate", "--json", "--lang", "en", path],
        capture_output=True,
        encoding="utf-8",
    )
    if process.returncode not in (0, 1):
        raise RuntimeError(process.stderr)
    return json.loads(process.stdout)


path = sys.argv[1] if len(sys.argv) > 1 else HERE / "../invoices/xrechnung-wrong-total.xml"
report = validate_invoice(path)

print(f"{path}: {report['outcome']}")
for issue in report["issues"]:
    print(f"{issue.get('rule', issue['validator'])}: {issue['message']}")
for check in report["notChecked"]:
    print(f"Not checked: {check['label']}, {check['reason']}")

sys.exit(0 if report["outcome"] == "ok" else 1)
