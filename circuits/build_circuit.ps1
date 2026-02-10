# ZK Age Verification - Circuit Build Script
# Run from the circuits/ directory

$ErrorActionPreference = "Stop"
$CIRCOM = "..\circom.exe"

Write-Host "=== ZK Age Verification Circuit Build ===" -ForegroundColor Cyan

# Step 1: Install dependencies
Write-Host "`n[1/6] Installing dependencies..." -ForegroundColor Yellow
npm install

# Step 2: Compile the circuit
Write-Host "`n[2/6] Compiling circuit..." -ForegroundColor Yellow
& $CIRCOM age_verify.circom --r1cs --wasm --sym -o .
if ($LASTEXITCODE -ne 0) { throw "Circom compilation failed" }
Write-Host "  Circuit compiled: age_verify.r1cs, age_verify_js/age_verify.wasm" -ForegroundColor Green

# Step 3: Powers of Tau ceremony (Phase 1)
Write-Host "`n[3/6] Starting Powers of Tau ceremony..." -ForegroundColor Yellow
npx snarkjs powersoftau new bn128 12 pot12_0000.ptau -v
npx snarkjs powersoftau contribute pot12_0000.ptau pot12_0001.ptau --name="First contribution" -e="random entropy for age verify"
npx snarkjs powersoftau prepare phase2 pot12_0001.ptau pot12_final.ptau -v
Write-Host "  Powers of Tau complete: pot12_final.ptau" -ForegroundColor Green

# Step 4: Generate zkey (Phase 2)
Write-Host "`n[4/6] Generating proving key..." -ForegroundColor Yellow
npx snarkjs groth16 setup age_verify.r1cs pot12_final.ptau age_verify_0000.zkey
npx snarkjs zkey contribute age_verify_0000.zkey age_verify_final.zkey --name="Age Verify" -e="age verify contribution entropy"
Write-Host "  Proving key generated: age_verify_final.zkey" -ForegroundColor Green

# Step 5: Export verification key
Write-Host "`n[5/6] Exporting verification key..." -ForegroundColor Yellow
npx snarkjs zkey export verificationkey age_verify_final.zkey verification_key.json
Write-Host "  Verification key exported: verification_key.json" -ForegroundColor Green

# Step 6: Test with sample input
Write-Host "`n[6/6] Testing circuit with sample input..." -ForegroundColor Yellow
$testInput = @{
    birthYear = 1990
    birthMonth = 5
    birthDay = 15
    currentYear = 2026
    currentMonth = 2
    currentDay = 10
    minAge = 18
} | ConvertTo-Json
$testInput | Out-File -FilePath "input.json" -Encoding UTF8

# Generate witness
node age_verify_js/generate_witness.js age_verify_js/age_verify.wasm input.json witness.wtns

# Generate proof
npx snarkjs groth16 prove age_verify_final.zkey witness.wtns proof.json public.json

# Verify proof
npx snarkjs groth16 verify verification_key.json public.json proof.json

Write-Host "`n=== Build Complete! ===" -ForegroundColor Cyan
Write-Host "Files to copy to extension:" -ForegroundColor White
Write-Host "  - age_verify_js/age_verify.wasm" -ForegroundColor White
Write-Host "  - age_verify_final.zkey" -ForegroundColor White
Write-Host "  - verification_key.json" -ForegroundColor White
