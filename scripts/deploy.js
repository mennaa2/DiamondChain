
const hre = require("hardhat");
const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

async function main() {

    const provider = new ethers.JsonRpcProvider(
        "http://127.0.0.1:8545"
    );

    const dealer = await provider.getSigner(0);

    const artifact = await hre.artifacts.readArtifact(
        "DiamondChain"
    );

    const factory = new ethers.ContractFactory(
        artifact.abi,
        artifact.bytecode,
        dealer
    );

    const contract = await factory.deploy();

    await contract.waitForDeployment();

    const address = await contract.getAddress();

    console.log("DiamondChain deployed successfully");
    console.log("Contract Address:", address);
    console.log("Diamond Dealer:", await dealer.getAddress());

    const deployment = {
        address: address,
        chainId: 31337,
        abi: artifact.abi
    };

    const outputPath = path.join(
        __dirname,
        "../frontend/deployment.json"
    );

    fs.writeFileSync(
        outputPath,
        JSON.stringify(deployment, null, 2)
    );

    console.log("deployment.json created");
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
