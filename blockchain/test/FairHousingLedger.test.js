const { expect } = require("chai");
const hre = require("hardhat");

describe("FairHousingLedger Smart Contract", function () {
  let ledger;
  let owner;
  let addr1;

  beforeEach(async function () {
    [owner, addr1] = await hre.ethers.getSigners();
    const FairHousingLedger = await hre.ethers.getContractFactory("FairHousingLedger");
    ledger = await FairHousingLedger.deploy();
    await ledger.waitForDeployment();
  });

  it("Should initialize with record count 0 and default genesis hash", async function () {
    expect(await ledger.getRecordCount()).to.equal(0);
    expect(await ledger.latestRecordHash()).to.include("GENESIS_BLOCK");
  });

  it("Should allow adding a new housing record and maintain chain linkage", async function () {
    const recordId = "LEASE001";
    const recordType = "LEASE";
    const recordHash = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
    const actor = "ADMIN";

    const tx = await ledger.addRecord(recordId, recordType, recordHash, actor);
    await tx.wait();

    expect(await ledger.getRecordCount()).to.equal(1);
    expect(await ledger.latestRecordHash()).to.equal(recordHash);

    const record = await ledger.getRecord(recordId);
    expect(record.recordId).to.equal(recordId);
    expect(record.recordHash).to.equal(recordHash);
    expect(record.recordType).to.equal(recordType);
    expect(record.actor).to.equal(actor);
    expect(record.previousRecordHash).to.include("GENESIS_BLOCK");
  });

  it("Should reject duplicate recordId to enforce immutability", async function () {
    const recordId = "PROP001";
    const hash = "1111222233334444555566667777888899990000aaaaabbbbbcccccdddddeeeee";
    await ledger.addRecord(recordId, "PROPERTY", hash, "ADMIN");

    await expect(
      ledger.addRecord(recordId, "PROPERTY", hash, "ADMIN")
    ).to.be.revertedWith("Record ID already committed to ledger. Immutability violation.");
  });

  it("Should verify record integrity and detect tampering correctly", async function () {
    const recordId = "LEASE002";
    const originalHash = "aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899";
    const tamperedHash = "99887766554433221100ffeeddccbbaa99887766554433221100ffeeddccbbaa";

    await ledger.addRecord(recordId, "LEASE", originalHash, "ADMIN");

    const [isValidMatch] = await ledger.verifyRecord.staticCall(recordId, originalHash);
    expect(isValidMatch).to.be.true;

    const [isTamperedMatch] = await ledger.verifyRecord.staticCall(recordId, tamperedHash);
    expect(isTamperedMatch).to.be.false;
  });
});
