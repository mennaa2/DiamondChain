
const walletButton =
    document.getElementById("connectWallet");

const diamondForm =
    document.getElementById("diamondForm");

const registerButton =
    document.getElementById("registerButton");

registerButton.disabled = true;

walletButton.addEventListener("click", async () => {

    try {

        await connectWallet();

        const dealerAddress = await contract.dealer();

        const isDealer =
            currentAccount.toLowerCase() ===
            dealerAddress.toLowerCase();

        registerButton.disabled = !isDealer;

        if (isDealer) {

            showStatus(
                "Connected as Diamond Dealer.",
                "success"
            );

        } else {

            showStatus(
                "Connected as Buyer. Only the dealer can register diamonds.",
                "info"
            );
        }

        await loadDiamonds();

    } catch (error) {

        showStatus(
            getErrorMessage(error),
            "error"
        );
    }
});

async function loadDiamonds() {

    const reader = await getReadContract();

    const total = Number(
        await reader.getTotalDiamonds()
    );

    document.getElementById(
        "totalDiamonds"
    ).textContent = total;

    document.getElementById(
        "totalCertificates"
    ).textContent = total;

    const table =
        document.getElementById("diamondTable");

    table.replaceChildren();

    let available = 0;

    for (let i = 1; i <= total; i++) {

        const diamond =
            await reader.getDiamond(i);

        if (diamond.forSale) {
            available++;
        }

        const row = document.createElement("tr");

        const values = [
            diamond.id.toString(),
            diamond.name,
            formatCarat(diamond.carat),
            diamond.certificateId,
            formatPrice(diamond.price) + " ETH",
            diamond.forSale
                ? "Available"
                : "Not for Sale"
        ];

        values.forEach(value => {

            const cell =
                document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);
        });

        table.appendChild(row);
    }

    document.getElementById(
        "availableDiamonds"
    ).textContent = available;

    if (total === 0) {

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.className = "empty-state";
        cell.textContent = "No diamonds registered yet.";

        row.appendChild(cell);
        table.appendChild(row);
    }
}

diamondForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!contract) {

        showStatus(
            "Please connect your wallet first.",
            "error"
        );

        return;
    }

    try {

        registerButton.disabled = true;

        const name =
            document.getElementById("name")
            .value.trim();

        const carat =
            ethers.parseUnits(
                document.getElementById("carat").value,
                2
            );

        const color =
            document.getElementById("color")
            .value.trim();

        const clarity =
            document.getElementById("clarity").value;

        const cut =
            document.getElementById("cut").value;

        const certificateId =
            document.getElementById("certificateId")
            .value.trim();

        const price =
            BigInt(
                document.getElementById("price").value
            );

        if (!name || !color ||
            !clarity || !cut || !certificateId) {

            throw new Error(
                "Please complete all required fields."
            );
        }

        if (carat <= 0n || price <= 0n) {

            throw new Error(
                "Carat and price must be greater than zero."
            );
        }

        const dealerAddress = await contract.dealer();

        if (
            currentAccount.toLowerCase() !==
            dealerAddress.toLowerCase()
        ) {

            throw new Error(
                "Only dealer can perform this action."
            );
        }

        showStatus(
            "Waiting for wallet confirmation...",
            "info"
        );

        const transaction =
            await contract.addDiamond(
                name,
                carat,
                color,
                clarity,
                cut,
                certificateId,
                price
            );

        showStatus(
            "Transaction submitted. Waiting for confirmation...",
            "info"
        );

        await transaction.wait();

        showStatus(
            "Diamond registered successfully!",
            "success"
        );

        diamondForm.reset();

        try {
            await loadDiamonds();
        } catch (error) {
            showStatus(
                "Diamond registered, but the table could not refresh.",
                "info"
            );
        }

    } catch (error) {

        showStatus(
            getErrorMessage(error),
            "error"
        );

    } finally {

        try {

            const dealerAddress =
                await contract.dealer();

            registerButton.disabled =
                currentAccount.toLowerCase() !==
                dealerAddress.toLowerCase();

        } catch {
            registerButton.disabled = true;
        }
    }
});

loadDiamonds().catch(error => {

    showStatus(
        "Local blockchain is not connected yet.",
        "info"
    );
});
