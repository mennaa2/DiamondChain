
const walletButton =
    document.getElementById("connectWallet");

const certificateForm =
    document.getElementById("certificateForm");

const resultPanel =
    document.getElementById("certificateResult");

walletButton.addEventListener("click", async () => {

    try {

        await connectWallet();

        showStatus(
            "Wallet connected successfully.",
            "success"
        );

    } catch (error) {

        showStatus(
            getErrorMessage(error),
            "error"
        );
    }
});

function setResult(id, value) {

    document.getElementById(id).textContent = value;
}

certificateForm.addEventListener(
    "submit",
    async (event) => {

        event.preventDefault();

        resultPanel.hidden = true;

        const verifyButton =
            certificateForm.querySelector(
                "button[type='submit']"
            );

        const certificateId =
            document.getElementById(
                "certificateInput"
            ).value.trim();

        if (!certificateId) {

            showStatus(
                "Please enter a certificate ID.",
                "error"
            );

            return;
        }

        try {

            verifyButton.disabled = true;

            showStatus(
                "Verifying certificate...",
                "info"
            );

            const reader =
                await getReadContract();

            const result =
                await reader.verifyCertificate(
                    certificateId
                );

            if (!result.exists) {

                showStatus(
                    "Certificate not found.",
                    "error"
                );

                return;
            }

            const diamond =
                await reader.getDiamond(
                    result.diamondId
                );

            setResult(
                "resultId",
                diamond.id.toString()
            );

            setResult(
                "resultName",
                diamond.name
            );

            setResult(
                "resultCarat",
                formatCarat(diamond.carat)
            );

            setResult(
                "resultColor",
                diamond.color
            );

            setResult(
                "resultClarity",
                diamond.clarity
            );

            setResult(
                "resultCut",
                diamond.cut
            );

            setResult(
                "resultCertificate",
                diamond.certificateId
            );

            setResult(
                "resultPrice",
                formatPrice(diamond.price) + " ETH"
            );

            setResult(
                "resultOwner",
                diamond.owner
            );

            setResult(
                "resultSale",
                diamond.forSale
                    ? "Available for Sale"
                    : "Not Listed for Sale"
            );

            const date = new Date(
                Number(diamond.registeredAt) * 1000
            );

            setResult(
                "resultDate",
                date.toLocaleString()
            );

            resultPanel.hidden = false;

            showStatus(
                "Certificate verified successfully.",
                "success"
            );

        } catch (error) {

            showStatus(
                getErrorMessage(error),
                "error"
            );

        } finally {

            verifyButton.disabled = false;
        }
    }
);
