// ============================================================
// PERSON 2 - DIAMOND MARKETPLACE
// Shows every diamond that is listed for sale, handles buying
// and keeps the marketplace statistics in sync with the chain.
// ============================================================

let marketplaceReadContract;
let marketplaceDiamonds = [];
let marketplaceFilter = "for-sale";
let marketplaceSearch = "";

document.addEventListener("DOMContentLoaded", async () => {

    const connectButton = document.getElementById("connectWallet");

    connectButton.addEventListener("click", async () => {
        try {
            showMarketStatus("Connecting wallet...", "info");

            await connectWallet();

            showMarketStatus("Wallet connected successfully.", "success");

            await loadMarketplace();

        } catch (error) {
            showMarketStatus(getErrorMessage(error), "error");
        }
    });

    const searchInput = document.getElementById("searchInput");

    searchInput.addEventListener("input", () => {
        marketplaceSearch = searchInput.value.trim().toLowerCase();
        renderDiamonds();
    });

    const filterAll = document.getElementById("filterAll");
    const filterForSale = document.getElementById("filterForSale");

    filterAll.addEventListener("click", () => {
        marketplaceFilter = "all";
        filterAll.classList.add("active");
        filterForSale.classList.remove("active");
        renderDiamonds();
    });

    filterForSale.addEventListener("click", () => {
        marketplaceFilter = "for-sale";
        filterForSale.classList.add("active");
        filterAll.classList.remove("active");
        renderDiamonds();
    });

    await loadMarketplace();
});

function showMarketStatus(message, type = "info") {
    const status = document.getElementById("statusMessage");

    status.textContent = message;
    status.className = type + "-message";
}

async function loadMarketplace() {

    try {

        showMarketStatus("Loading diamonds from the blockchain...", "info");

        marketplaceReadContract = await getReadContract();

        const total = Number(
            await marketplaceReadContract.getTotalDiamonds()
        );

        const diamonds = [];

        for (let id = 1; id <= total; id++) {
            diamonds.push(
                await marketplaceReadContract.getDiamond(id)
            );
        }

        marketplaceDiamonds = diamonds;

        const activeAccount = await getActiveAccount();

        updateMarketplaceStats(diamonds, activeAccount);

        renderDiamonds();

        showMarketStatus(
            "Loaded " + total + " diamond(s) from the blockchain.",
            "success"
        );

    } catch (error) {

        console.error(error);

        showMarketStatus(
            "Could not load the marketplace: " + getErrorMessage(error),
            "error"
        );
    }
}

function updateMarketplaceStats(diamonds, activeAccount) {

    const listed = diamonds.filter(diamond => diamond.forSale).length;

    let myAssets = 0;

    if (activeAccount) {
        myAssets = diamonds.filter(
            diamond =>
                diamond.owner.toLowerCase() === activeAccount.toLowerCase()
        ).length;
    }

    document.getElementById("totalDiamonds").textContent =
        diamonds.length;

    document.getElementById("myAssets").textContent =
        activeAccount ? myAssets : "—";

    document.getElementById("listedDiamonds").textContent = listed;

    countPurchases().then(count => {
        document.getElementById("totalPurchases").textContent = count;
    });
}

// عدد عمليات الشراء المسجلة على العقد من خلال Events
async function countPurchases() {
    try {
        const events = await marketplaceReadContract.queryFilter(
            marketplaceReadContract.filters.DiamondPurchased(),
            0,
            "latest"
        );

        return events.length;

    } catch (error) {
        console.warn("Could not read purchase events:", error);
        return "—";
    }
}

function getVisibleDiamonds() {
    return marketplaceDiamonds.filter(diamond => {

        if (marketplaceFilter === "for-sale" && !diamond.forSale) {
            return false;
        }

        if (marketplaceSearch === "") {
            return true;
        }

        const haystack = [
            diamond.id.toString(),
            diamond.name,
            diamond.certificateId,
            diamond.color,
            diamond.clarity,
            diamond.cut
        ].join(" ").toLowerCase();

        return haystack.includes(marketplaceSearch);
    });
}

async function renderDiamonds() {

    const grid = document.getElementById("diamondGrid");
    const activeAccount = await getActiveAccount();
    const visible = getVisibleDiamonds();

    grid.replaceChildren();

    document.getElementById("resultCount").textContent =
        visible.length + " diamond(s) shown";

    if (visible.length === 0) {

        const empty = document.createElement("p");

        empty.className = "empty-panel";
        empty.textContent = marketplaceSearch
            ? "No diamond matches your search."
            : "No diamonds are currently available for sale.";

        grid.appendChild(empty);
        return;
    }

    for (const diamond of visible) {
        grid.appendChild(
            createDiamondCard(diamond, activeAccount)
        );
    }
}

function createDiamondCard(diamond, activeAccount) {

    const isOwner =
        activeAccount &&
        diamond.owner.toLowerCase() === activeAccount.toLowerCase();

    const card = document.createElement("article");
    card.className = "diamond-card";

    // ---------- visual ----------
    const visual = document.createElement("div");
    visual.className =
        "diamond-visual " + getDiamondVisualClass(diamond.color);

    const badge = document.createElement("span");
    badge.className = diamond.forSale ? "badge" : "badge muted";
    badge.textContent = diamond.forSale ? "For Sale" : "Not Listed";

    const idLabel = document.createElement("span");
    idLabel.className = "card-id";
    idLabel.textContent = "#" + String(diamond.id).padStart(3, "0");

    const shape = document.createElement("span");
    shape.className = "diamond-shape";

    visual.append(badge, shape, idLabel);

    // ---------- body ----------
    const body = document.createElement("div");
    body.className = "diamond-body";

    const name = document.createElement("h3");
    name.textContent = diamond.name;

    const specs = document.createElement("p");
    specs.className = "diamond-meta";
    specs.textContent =
        formatCarat(diamond.carat) + " Carat · " +
        diamond.color + " · " + diamond.clarity;

    const chipRow = document.createElement("div");
    chipRow.className = "chip-row";

    for (const text of [diamond.cut, "Cert " + diamond.certificateId]) {
        const chip = document.createElement("span");
        chip.className = "chip";
        chip.textContent = text;
        chipRow.appendChild(chip);
    }

    const owner = document.createElement("p");
    owner.className = "diamond-meta";
    owner.textContent = "Owner " + shortenAddress(diamond.owner);
    owner.title = diamond.owner;

    const price = document.createElement("p");
    price.className = "diamond-price";
    price.textContent = formatEthPrice(diamond.price) + " ETH";

    const actions = document.createElement("div");
    actions.className = "diamond-actions";

    const detailsLink = document.createElement("a");
    detailsLink.className = "ghost-btn";
    detailsLink.href = "diamond-details.html?id=" + diamond.id;
    detailsLink.textContent = "Details";

    actions.appendChild(detailsLink);

    if (isOwner) {

        const ownedButton = document.createElement("button");
        ownedButton.className = "primary-btn";
        ownedButton.disabled = true;
        ownedButton.textContent = "Your Diamond";

        actions.appendChild(ownedButton);

    } else if (diamond.forSale) {

        const buyButton = document.createElement("button");
        buyButton.className = "primary-btn";
        buyButton.textContent = "Purchase";

        buyButton.addEventListener("click", async () => {
            try {
                await performPurchase(diamond.id, {
                    button: buyButton,
                    onStatus: showMarketStatus,
                    onSuccess: loadMarketplace
                });
            } catch {
                // الرسالة ظاهرة بالفعل في statusMessage
            }
        });

        actions.appendChild(buyButton);
    }

    body.append(name, specs, chipRow, owner, price, actions);
    card.append(visual, body);

    return card;
}
