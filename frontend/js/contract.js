
const CHAIN_ID = 31337;
const RPC_URL = "http://127.0.0.1:8545";

let provider;
let signer;
let contract;
let currentAccount;
let deployment;

async function loadDeployment() {
    const response = await fetch("deployment.json", {
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error("Deploy the smart contract first.");
    }

    deployment = await response.json();

    return deployment;
}

async function getReadContract() {
    await loadDeployment();

    const readProvider =
        new ethers.JsonRpcProvider(RPC_URL);

    const code = await readProvider.getCode(
        deployment.address
    );

    if (code === "0x") {
        throw new Error("Smart contract is not deployed.");
    }

    return new ethers.Contract(
        deployment.address,
        deployment.abi,
        readProvider
    );
}

async function connectWallet() {

    if (!window.ethereum) {
        throw new Error("Please install MetaMask.");
    }

    await window.ethereum.request({
        method: "eth_requestAccounts"
    });

    try {
        await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: "0x7a69" }]
        });
    } catch (error) {

        if (error.code === 4902) {

            await window.ethereum.request({
                method: "wallet_addEthereumChain",
                params: [{
                    chainId: "0x7a69",
                    chainName: "DiamondChain Local",
                    rpcUrls: [RPC_URL],
                    nativeCurrency: {
                        name: "Ether",
                        symbol: "ETH",
                        decimals: 18
                    }
                }]
            });

            await window.ethereum.request({
                method: "wallet_switchEthereumChain",
                params: [{ chainId: "0x7a69" }]
            });

        } else {
            throw error;
        }
    }

    provider = new ethers.BrowserProvider(
        window.ethereum
    );

    const network = await provider.getNetwork();

    if (network.chainId !== BigInt(CHAIN_ID)) {
        throw new Error("Please select the local network.");
    }

    await loadDeployment();

    const code = await provider.getCode(
        deployment.address
    );

    if (code === "0x") {
        throw new Error("Smart contract is not deployed.");
    }

    signer = await provider.getSigner();

    currentAccount = await signer.getAddress();

    contract = new ethers.Contract(
        deployment.address,
        deployment.abi,
        signer
    );

    const walletButton =
        document.getElementById("connectWallet");

    walletButton.textContent =
        currentAccount.slice(0, 6) + "..." +
        currentAccount.slice(-4);

    return contract;
}

function formatCarat(value) {
    const weight = BigInt(value);

    return String(weight / 100n) + "." +
        String(weight % 100n).padStart(2, "0");
}

function formatPrice(value) {
    return ethers.formatEther(value);
}

function showStatus(message, type = "info") {

    const status =
        document.getElementById("statusMessage");

    status.textContent = message;
    status.className = type + "-message";
}

function getErrorMessage(error) {

    return error.reason ||
           error.revert?.args?.[0] ||
           error.info?.error?.data?.message ||
           error.shortMessage ||
           error.message ||
           "An unexpected error occurred.";
}

if (window.ethereum) {

    window.ethereum.on("accountsChanged", () => {
        window.location.reload();
    });

    window.ethereum.on("chainChanged", () => {
        window.location.reload();
    });
}
