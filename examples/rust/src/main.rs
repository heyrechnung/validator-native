use std::error::Error;
use std::process::{Command, ExitCode};

use serde::Deserialize;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Report {
    outcome: String,
    issues: Vec<Issue>,
    not_checked: Vec<OpenCheck>,
}

#[derive(Deserialize)]
struct Issue {
    rule: Option<String>,
    validator: String,
    message: String,
}

#[derive(Deserialize)]
struct OpenCheck {
    label: String,
    reason: String,
}

fn validate_invoice(path: &str) -> Result<Report, Box<dyn Error>> {
    let output = Command::new("../hey-validate")
        .args(["--json", "--lang", "en", path])
        .output()?;

    match output.status.code() {
        Some(0 | 1) => Ok(serde_json::from_slice(&output.stdout)?),
        _ => Err(String::from_utf8_lossy(&output.stderr).into()),
    }
}

fn main() -> Result<ExitCode, Box<dyn Error>> {
    let path = std::env::args()
        .nth(1)
        .unwrap_or_else(|| "../invoices/xrechnung-wrong-total.xml".into());
    let report = validate_invoice(&path)?;

    println!("{path}: {}", report.outcome);
    for issue in &report.issues {
        let source = issue.rule.as_ref().unwrap_or(&issue.validator);
        println!("{source}: {}", issue.message);
    }
    for check in &report.not_checked {
        println!("Not checked: {}, {}", check.label, check.reason);
    }

    Ok(if report.outcome == "ok" {
        ExitCode::SUCCESS
    } else {
        ExitCode::FAILURE
    })
}
