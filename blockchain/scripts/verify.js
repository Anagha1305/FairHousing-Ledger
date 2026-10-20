const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const addressFile = path.join(__dirname, "../deployed/contract-address.json");
  if (!fs.existsSync(addressFile)) {
    throw new Error("Contract address file not found. Deploy first.");
  }
  const { address } = JSON.parse(fs.readFileSync(addressFile, "utf8"));
  const FairHousingLedger = await hre.ethers.getContractFactory("FairHousingLedger");
  const ledger = FairHousingLedger.attach(address);

  const count = await ledger.getRecordCount();
  console.log(`Inspecting FairHousingLedger at ${address}. Record count: ${count}`);

  for (let i = 0; i < count; i++) {
    const record = await ledger.getRecordByIndex(i);
    console.log(`\n--- Record [${i}] ---`);
    console.log(`ID:       ${record.recordId}`);
    console.log(`Type:     ${record.recordType}`);
    console.log(`Hash:     ${record.recordHash}`);
    console.log(`Actor:    ${record.actor}`);
    console.log(`PrevHash: ${record.previousRecordHash}`);
    console.log(`Block:    ${record.blockNumber.toString()}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
