<?php

declare(strict_types=1);

function validateInvoice(string $path): array
{
    $command = [__DIR__ . '/../hey-validate', '--json', '--lang', 'en', $path];
    $process = proc_open($command, [1 => ['pipe', 'w']], $pipes);
    if ($process === false) {
        throw new RuntimeException('Cannot start hey-validate');
    }

    $json = stream_get_contents($pipes[1]);
    fclose($pipes[1]);

    if (!in_array(proc_close($process), [0, 1], true)) {
        throw new RuntimeException("Cannot validate $path");
    }

    return json_decode($json, true, flags: JSON_THROW_ON_ERROR);
}

$path = $argv[1] ?? __DIR__ . '/../invoices/xrechnung-wrong-total.xml';
$report = validateInvoice($path);

echo "$path: {$report['outcome']}\n";
foreach ($report['issues'] as $issue) {
    echo $issue['rule'] ?? $issue['validator'], ": {$issue['message']}\n";
}
foreach ($report['notChecked'] as $check) {
    echo "Not checked: {$check['label']}, {$check['reason']}\n";
}

exit($report['outcome'] === 'ok' ? 0 : 1);
