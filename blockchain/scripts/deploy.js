const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Deploying FairHousingLedger contract...");
  const FairHousingLedger = await hre.ethers.getContractFactory("FairHousingLedger");
  const ledger = await FairHousingLedger.deploy();
  await ledger.waitForDeployment();

  const contractAddress = await ledger.getAddress();
  console.log(`FairHousingLedger deployed to: ${contractAddress}`);

  const deployedData = {
    address: contractAddress,
    network: hre.network.name,
    deployedAt: new Date().toISOString(),
  };

  const outputDir = path.join(__dirname, "../deployed");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(
    path.join(outputDir, "contract-address.json"),
    JSON.stringify(deployedData, null, 2)
  );

  const artifactPath = path.join(
    __dirname,
    "../artifacts/contracts/FairHousingLedger.sol/FairHousingLedger.json"
  );
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    fs.writeFileSync(
      path.join(outputDir, "FairHousingLedger.json"),
      JSON.stringify({ abi: artifact.abi }, null, 2)
    );
  }

  console.log("Deployment metadata saved successfully to blockchain/deployed/");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
