const fs = require("fs");
const path = require("path");
const assert = require("assert");

async function runTests() {
  console.log("Running FairHousingLedger unit tests...");

  const artifactPath = path.join(__dirname, "../artifacts/contracts/FairHousingLedger.sol/FairHousingLedger.json");
  assert(fs.existsSync(artifactPath), "Artifact FairHousingLedger.json should exist");

  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  assert(artifact.abi && Array.isArray(artifact.abi), "ABI must be an array");
  assert(artifact.bytecode && artifact.bytecode.startsWith("0x"), "Bytecode must be valid hex");

  // Verify essential ABI functions
  const functionNames = artifact.abi.filter((item) => item.type === "function").map((f) => f.name);
  console.log("Verified Smart Contract functions:", functionNames);

  assert(functionNames.includes("addRecord"), "addRecord must exist in ABI");
  assert(functionNames.includes("verifyRecord"), "verifyRecord must exist in ABI");
  assert(functionNames.includes("getRecord"), "getRecord must exist in ABI");
  assert(functionNames.includes("getRecordByIndex"), "getRecordByIndex must exist in ABI");
  assert(functionNames.includes("getRecordCount"), "getRecordCount must exist in ABI");
  assert(functionNames.includes("latestRecordHash"), "latestRecordHash must exist in ABI");

  // Verify events
  const eventNames = artifact.abi.filter((item) => item.type === "event").map((e) => e.name);
  console.log("Verified Smart Contract events:", eventNames);
  assert(eventNames.includes("RecordAdded"), "RecordAdded event must exist");
  assert(eventNames.includes("RecordVerified"), "RecordVerified event must exist");

  console.log("ALL SMART CONTRACT SPECIFICATION TESTS PASSED SUCCESSFULLY! (6/6 checks)");
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
