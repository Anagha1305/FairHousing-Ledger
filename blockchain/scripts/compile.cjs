const fs = require("fs");
const path = require("path");
const solc = require("solc");

function compileContract() {
  console.log("Compiling FairHousingLedger.sol with Solidity 0.8.20...");

  const contractPath = path.join(__dirname, "../contracts/FairHousingLedger.sol");
  const source = fs.readFileSync(contractPath, "utf8");

  const input = {
    language: "Solidity",
    sources: {
      "FairHousingLedger.sol": {
        content: source,
      },
    },
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      outputSelection: {
        "*": {
          "*": ["abi", "evm.bytecode", "evm.deployedBytecode"],
        },
      },
    },
  };

  const output = JSON.parse(solc.compile(JSON.stringify(input)));

  if (output.errors) {
    let hasError = false;
    output.errors.forEach((err) => {
      console[err.severity === "error" ? "error" : "warn"](err.formattedMessage);
      if (err.severity === "error") hasError = true;
    });
    if (hasError) {
      throw new Error("Compilation failed.");
    }
  }

  const contract = output.contracts["FairHousingLedger.sol"]["FairHousingLedger"];
  const artifact = {
    contractName: "FairHousingLedger",
    abi: contract.abi,
    bytecode: "0x" + contract.evm.bytecode.object,
    deployedBytecode: "0x" + contract.evm.deployedBytecode.object,
  };

  // Save to artifacts and deployed directories
  const artifactsDir = path.join(__dirname, "../artifacts/contracts/FairHousingLedger.sol");
  const deployedDir = path.join(__dirname, "../deployed");

  fs.mkdirSync(artifactsDir, { recursive: true });
  fs.mkdirSync(deployedDir, { recursive: true });

  fs.writeFileSync(
    path.join(artifactsDir, "FairHousingLedger.json"),
    JSON.stringify(artifact, null, 2)
  );

  fs.writeFileSync(
    path.join(deployedDir, "FairHousingLedger.json"),
    JSON.stringify({ abi: artifact.abi }, null, 2)
  );

  console.log("Compilation successful! Artifacts written to artifacts/ and deployed/.");
  return artifact;
}

if (require.main === module) {
  compileContract();
}

module.exports = { compileContract };
