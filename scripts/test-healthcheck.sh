#!/bin/sh

# Test script to verify healthcheck works without wget
# This simulates what Docker healthcheck will do

echo "Testing Node.js-based healthcheck..."

# Test 1: Check if Node.js can make HTTP request
node -e "
require('http').get('http://localhost:3000/api/health', (res) => {
  console.log('Status:', res.statusCode);
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log('Response:', data);
    process.exit(res.statusCode === 200 ? 0 : 1);
  });
}).on('error', (err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
"

if [ $? -eq 0 ]; then
  echo "✓ Healthcheck passed"
else
  echo "✗ Healthcheck failed"
  exit 1
fi
