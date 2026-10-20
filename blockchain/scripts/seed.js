const hre = require("hardhat");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function sha256(data) {
  return crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
}

async function main() {
  const addressFile = path.join(__dirname, "../deployed/contract-address.json");
  if (!fs.existsSync(addressFile)) {
    throw new Error("Contract address file not found. Run deploy script first.");
  }
  const { address } = JSON.parse(fs.readFileSync(addressFile, "utf8"));

  const FairHousingLedger = await hre.ethers.getContractFactory("FairHousingLedger");
  const ledger = FairHousingLedger.attach(address);

  console.log(`Seeding sample records into contract at ${address}...`);

  const initialRecords = [
    {
      recordId: "PROP001",
      recordType: "PROPERTY",
      data: { id: "PROP001", address: "101 Green Street", owner: "LAND001" },
      actor: "ADMIN",
    },
    {
      recordId: "LEASE001",
      recordType: "LEASE",
      data: { leaseId: "LEASE001", tenantId: "TEN001", propertyId: "PROP001", rent: 1200 },
      actor: "ADMIN",
    },
    {
      recordId: "LEASE002",
      recordType: "LEASE",
      data: { leaseId: "LEASE002", tenantId: "TEN002", propertyId: "PROP002", rent: 1500 },
      actor: "ADMIN",
    },
    {
      recordId: "DOC001",
      recordType: "DOCUMENT",
      data: { docId: "DOC001", filename: "Standard_Lease_Agreement_PROP001.pdf" },
      actor: "LANDLORD",
    },
  ];

  for (const item of initialRecords) {
    const hash = sha256(item.data);
    const tx = await ledger.addRecord(item.recordId, item.recordType, hash, item.actor);
    await tx.wait();
    console.log(`Committed ${item.recordId} (${item.recordType}) with hash ${hash.substring(0, 16)}...`);
  }

  const count = await ledger.getRecordCount();
  console.log(`Seeding complete. Total records on-chain: ${count.toString()}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
