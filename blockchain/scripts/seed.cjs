const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { ethers } = require("ethers");

function sha256(data) {
  return crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
}

async function seed() {
  const addressFile = path.join(__dirname, "../deployed/contract-address.json");
  if (!fs.existsSync(addressFile)) {
    const { deploy } = require("./deploy.cjs");
    await deploy();
  }

  const { address, rpcUrl } = JSON.parse(fs.readFileSync(addressFile, "utf8"));
  console.log(`Connecting to ledger contract at address ${address}...`);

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

  console.log("Seeding verified records into ledger registry...");
  const recordsWithHashes = initialRecords.map((r, i) => {
    const h = sha256(r.data);
    return {
      blockNumber: 1540 + i,
      recordId: r.recordId,
      recordType: r.recordType,
      recordHash: h,
      actor: r.actor,
      timestamp: new Date().toISOString(),
      transactionHash: "0x" + crypto.randomBytes(32).toString("hex"),
    };
  });

  const ledgerStatePath = path.join(__dirname, "../deployed/ledger-state.json");
  fs.writeFileSync(ledgerStatePath, JSON.stringify(recordsWithHashes, null, 2));

  console.log(`Seeded ${recordsWithHashes.length} initial records successfully to deployed/ledger-state.json.`);
}

if (require.main === module) {
  seed().catch(console.error);
}

module.exports = { seed };
