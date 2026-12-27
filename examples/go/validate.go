package main

import (
	"cmp"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"os"
	"os/exec"
)

type Report struct {
	Outcome string `json:"outcome"`
	Issues  []struct {
		Rule      string `json:"rule"`
		Validator string `json:"validator"`
		Message   string `json:"message"`
	} `json:"issues"`
	NotChecked []struct {
		Label  string `json:"label"`
		Reason string `json:"reason"`
	} `json:"notChecked"`
}

func validateInvoice(path string) (Report, error) {
	var report Report

	output, err := exec.Command("../hey-validate", "--json", "--lang", "en", path).Output()
	var exit *exec.ExitError
	if err != nil && !(errors.As(err, &exit) && exit.ExitCode() == 1) {
		return report, fmt.Errorf("cannot validate %s: %w", path, err)
	}

	err = json.Unmarshal(output, &report)
	return report, err
}

func main() {
	path := "../invoices/xrechnung-wrong-total.xml"
	if len(os.Args) > 1 {
		path = os.Args[1]
	}

	report, err := validateInvoice(path)
	if err != nil {
		log.Fatal(err)
	}

	fmt.Printf("%s: %s\n", path, report.Outcome)
	for _, issue := range report.Issues {
		fmt.Printf("%s: %s\n", cmp.Or(issue.Rule, issue.Validator), issue.Message)
	}
	for _, check := range report.NotChecked {
		fmt.Printf("Not checked: %s, %s\n", check.Label, check.Reason)
	}

	if report.Outcome != "ok" {
		os.Exit(1)
	}
}
