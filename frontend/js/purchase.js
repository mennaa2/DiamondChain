// ============================================================
// PERSON 2 - TRADING & PAYMENTS
// Shared buying / listing logic for marketplace.html
// and diamond-details.html
// ============================================================

// تحويل عنوان المحفظة لصيغة مختصرة
function shortenAddress(address) {
    if (!address) return "—";

    return address.slice(0, 6) + "..." + address.slice(-4);
}

// تحديد شكل الألماس حسب اللون (D = أبيض ... Fancy = ملون)
function getDiamondVisualClass(color) {
    const value = String(color || "").toLowerCase();

    if (value.includes("blue")) return "visual-blue";
    if (value.includes("pink") || value.includes("rose")) return "visual-rose";
    if (value.includes("yellow") || value.includes("canary")) return "visual-yellow";
    if (value.includes("green")) return "visual-green";
    if (value.includes("red")) return "visual-rose";
    if (value.includes("brown") || value.includes("champagne")) return "visual-champagne";

    const grade = value.trim().charAt(0).toUpperCase();

    if ("DE".includes(grade)) return "visual-white";
    if ("FG".includes(grade)) return "visual-ivory";
    if ("HIJ".includes(grade)) return "visual-warm";

    return "visual-champagne";
}

// سعر بالـ ETH بعدد صحيح (العقد بيستقبل السعر بالـ ETH ثم يحوله لـ Wei)
function parseWholeEthPrice(value) {
    const text = String(value ?? "").trim();

    if (text === "") {
        throw new Error("Enter a price in ETH.");
    }

    if (!/^\d+$/.test(text)) {
        throw new Error(
            "Use a whole number of ETH (for example 4). " +
            "This contract does not accept decimals."
        );
    }

    const price = BigInt(text);

    if (price <= 0n) {
        throw new Error("Price must be greater than zero.");
    }

    return price;
}

// عرض السعر من غير كسور غير ضرورية
function formatEthPrice(wei) {
    const value = ethers.formatEther(wei);

    if (!value.includes(".")) {
        return value;
    }

    return value.replace(/0+$/, "").replace(/\.$/, "");
}

// الحساب المتصل حاليًا (من غير فتح المحفظة)
async function getActiveAccount() {
    if (currentAccount) return currentAccount;

    if (!window.ethereum) return null;

    const accounts = await window.ethereum.request({
        method: "eth_accounts"
    });

    return accounts[0] || null;
}

// التأكد إن المحفظة متصلة قبل أي معاملة
async function requireWallet() {
    if (!contract || !currentAccount) {
        await connectWallet();
    }

    if (!contract || !signer) {
        throw new Error("Please connect your wallet first.");
    }

    return contract;
}

// شراء قطعة ألماس بسعرها الحالي
async function performPurchase(diamondId, options = {}) {
    const button = options.button || null;
    const onStatus = options.onStatus || showStatus;
    const onSuccess = options.onSuccess || null;
    const originalLabel = button ? button.textContent : "";

    try {
        await requireWallet();

        if (button) {
            button.disabled = true;
            button.textContent = "Processing...";
        }

        onStatus("Reading the latest diamond data...", "info");

        const diamond = await contract.getDiamond(diamondId);
        const buyer = await signer.getAddress();

        if (!diamond.forSale) {
            throw new Error("This diamond is not for sale.");
        }

        if (diamond.owner.toLowerCase() === buyer.toLowerCase()) {
            throw new Error("You already own this diamond.");
        }

        onStatus(
            "Confirm the payment of " +
            formatEthPrice(diamond.price) +
            " ETH in MetaMask...",
            "info"
        );

        // السعر بيتقرأ من العقد نفسه، مش من الصفحة
        const transaction = await contract.buyDiamond(diamondId, {
            value: diamond.price
        });

        onStatus(
            "Transaction submitted. Waiting for confirmation...",
            "info"
        );

        await transaction.wait();

        onStatus(
            "Purchase confirmed. You are now the owner of diamond #" +
            diamondId + ".",
            "success"
        );

        if (onSuccess) {
            await onSuccess();
        }

        return transaction;

    } catch (error) {
        onStatus(getErrorMessage(error), "error");
        throw error;

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = originalLabel;
        }
    }
}

// عرض القطعة للبيع أو تعديل سعرها (حسب حالتها الحالية)
async function submitDiamondSale(diamondId, priceInEth, options = {}) {
    const button = options.button || null;
    const onStatus = options.onStatus || showStatus;
    const onSuccess = options.onSuccess || null;
    const originalLabel = button ? button.textContent : "";

    try {
        await requireWallet();

        if (button) {
            button.disabled = true;
            button.textContent = "Processing...";
        }

        const price = parseWholeEthPrice(priceInEth);

        const diamond = await contract.getDiamond(diamondId);
        const owner = await signer.getAddress();

        if (diamond.owner.toLowerCase() !== owner.toLowerCase()) {
            throw new Error("Only the current owner can list this diamond.");
        }

        onStatus("Confirm the transaction in MetaMask...", "info");

        const transaction = diamond.forSale
            ? await contract.updateDiamondPrice(diamondId, price)
            : await contract.listDiamondForSale(diamondId, price);

        onStatus(
            "Transaction submitted. Waiting for confirmation...",
            "info"
        );

        await transaction.wait();

        onStatus(
            diamond.forSale
                ? "Listing price updated to " + price + " ETH."
                : "Diamond #" + diamondId + " is now listed for " + price + " ETH.",
            "success"
        );

        if (onSuccess) {
            await onSuccess();
        }

        return transaction;

    } catch (error) {
        onStatus(getErrorMessage(error), "error");
        throw error;

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = originalLabel;
        }
    }
}

// إلغاء عرض القطعة للبيع
async function cancelDiamondSale(diamondId, options = {}) {
    const button = options.button || null;
    const onStatus = options.onStatus || showStatus;
    const onSuccess = options.onSuccess || null;
    const originalLabel = button ? button.textContent : "";

    try {
        await requireWallet();

        if (button) {
            button.disabled = true;
            button.textContent = "Processing...";
        }

        onStatus("Confirm the cancellation in MetaMask...", "info");

        const transaction = await contract.cancelListing(diamondId);

        await transaction.wait();

        onStatus("The listing was cancelled.", "success");

        if (onSuccess) {
            await onSuccess();
        }

        return transaction;

    } catch (error) {
        onStatus(getErrorMessage(error), "error");
        throw error;

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = originalLabel;
        }
    }
}

// ============================================================
// DIAMOND DETAILS PAGE
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "diamond-details") {
        initialiseDiamondDetails();
    }
});

async function initialiseDiamondDetails() {
    const connectButton = document.getElementById("connectWallet");

    if (connectButton) {
        connectButton.addEventListener("click", async () => {
            try {
                await connectWallet();
                await loadDiamondDetails();
            } catch (error) {
                showStatus(getErrorMessage(error), "error");
            }
        });
    }

    const idText = new URLSearchParams(window.location.search).get("id");
    const diamondId = Number(idText);

    if (!idText || !Number.isInteger(diamondId) || diamondId <= 0) {
        document.getElementById("diamondDetails").hidden = true;

        showStatus(
            "Invalid diamond ID. Open this page from the marketplace.",
            "error"
        );

        return;
    }

    document.getElementById("diamondNumber").textContent =
        "DIAMOND #" + String(diamondId).padStart(3, "0");

    const buyButton = document.getElementById("buyButton");
    const listButton = document.getElementById("listButton");
    const cancelButton = document.getElementById("cancelButton");
    const priceInput = document.getElementById("priceInput");
    const reload = () => loadDiamondDetails();

    buyButton.addEventListener("click", async () => {
        try {
            await performPurchase(diamondId, {
                button: buyButton,
                onSuccess: reload
            });
        } catch {
            // الرسالة ظاهرة بالفعل في statusMessage
        }
    });

    listButton.addEventListener("click", async () => {
        try {
            await submitDiamondSale(diamondId, priceInput.value, {
                button: listButton,
                onSuccess: reload
            });
        } catch {
            // الرسالة ظاهرة بالفعل في statusMessage
        }
    });

    cancelButton.addEventListener("click", async () => {
        try {
            await cancelDiamondSale(diamondId, {
                button: cancelButton,
                onSuccess: reload
            });
        } catch {
            // الرسالة ظاهرة بالفعل في statusMessage
        }
    });

    await loadDiamondDetails();
}

async function loadDiamondDetails() {
    const diamondId = Number(
        new URLSearchParams(window.location.search).get("id")
    );

    try {
        showStatus("Loading diamond data from the blockchain...", "info");

        const reader = await getReadContract();
        const diamond = await reader.getDiamond(diamondId);

        renderDiamondDetails(diamond, await getActiveAccount());

        showStatus(
            "Diamond data loaded from the blockchain.",
            "success"
        );

    } catch (error) {
        showStatus(
            "Could not load this diamond: " + getErrorMessage(error),
            "error"
        );
    }
}

function renderDiamondDetails(diamond, activeAccount) {
    const visual = document.getElementById("detailsVisual");

    visual.className =
        "diamond-visual details-visual " +
        getDiamondVisualClass(diamond.color);

    document.getElementById("diamondStatus").className =
        diamond.forSale
            ? "badge status-pill"
            : "badge status-pill muted";

    document.getElementById("diamondStatus").textContent =
        diamond.forSale ? "Available for sale" : "Not listed for sale";

    document.getElementById("detailName").textContent = diamond.name;
    document.getElementById("detailPrice").textContent =
        formatEthPrice(diamond.price) + " ETH";

    document.getElementById("detailCarat").textContent =
        formatCarat(diamond.carat) + " Carat";
    document.getElementById("detailColor").textContent = diamond.color;
    document.getElementById("detailClarity").textContent = diamond.clarity;
    document.getElementById("detailCut").textContent = diamond.cut;

    document.getElementById("detailCertificate").textContent =
        diamond.certificateId;

    document.getElementById("detailOwner").textContent =
        shortenAddress(diamond.owner);

    document.getElementById("detailOwner").title = diamond.owner;

    document.getElementById("detailDate").textContent =
        new Date(Number(diamond.registeredAt) * 1000).toLocaleString();

    const isOwner =
        activeAccount &&
        diamond.owner.toLowerCase() === activeAccount.toLowerCase();

    const buySection = document.getElementById("buySection");
    const buyButton = document.getElementById("buyButton");
    const buyNote = document.getElementById("buyNote");
    const ownerPanel = document.getElementById("ownerPanel");
    const priceInput = document.getElementById("priceInput");
    const listButton = document.getElementById("listButton");
    const cancelButton = document.getElementById("cancelButton");

    // المالك الحالي: عرض / تعديل السعر أو إلغاء العرض
    ownerPanel.hidden = !isOwner;

    if (isOwner) {
        priceInput.value = formatEthPrice(diamond.price);

        listButton.textContent = diamond.forSale
            ? "Update Price"
            : "List for Sale";

        cancelButton.hidden = !diamond.forSale;
    }

    // مش المالك: زر الشراء
    buySection.hidden = isOwner;

    if (isOwner) {
        return;
    }

    if (diamond.forSale) {
        buyButton.hidden = false;

        buyButton.textContent =
            "Buy Diamond — " + formatEthPrice(diamond.price) + " ETH";

        buyNote.textContent =
            "The seller receives the payment directly. " +
            "The contract checks the exact price before transferring ownership.";

    } else {
        buyButton.hidden = true;

        buyNote.textContent =
            "This diamond is not currently for sale. " +
            "Only the owner can put it back on the marketplace.";
    }
}
