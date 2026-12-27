require 'json'
require 'open3'

def validate_invoice(path)
  binary = File.join(__dir__, '../hey-validate')
  json, error, status = Open3.capture3(binary, '--json', '--lang', 'en', path)
  raise "Cannot validate #{path}: #{error}" unless [0, 1].include?(status.exitstatus)

  JSON.parse(json.force_encoding('UTF-8'))
end

path = ARGV[0] || File.join(__dir__, '../invoices/xrechnung-wrong-total.xml')
report = validate_invoice(path)

puts "#{path}: #{report['outcome']}"
report['issues'].each do |issue|
  puts "#{issue['rule'] || issue['validator']}: #{issue['message']}"
end
report['notChecked'].each do |check|
  puts "Not checked: #{check['label']}, #{check['reason']}"
end

exit(report['outcome'] == 'ok')
