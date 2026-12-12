// ============================================================
// PERSON 2 - TRADING & PAYMENTS TEST CASES
// Run with:  npx hardhat test test/trading.test.js
// ============================================================

const assert = require("node:assert/strict");
const hre = require("hardhat");
const { ethers } = require("ethers");

const PRICE = ethers.parseEther("3");
const RESALE_PRICE = ethers.parseEther("4");

describe("DiamondChain - Trading & Payments (Person 2)", function () {

    this.timeout(180000);

    let provider;
    let dealer;
    let buyer;
    let other;
    let dealerAddress;
    let buyerAddress;
    let otherAddress;
    let contract;

    before(async () => {
        provider = new ethers.BrowserProvider(
            hre.network.provider,
            undefined,
            { cacheTimeout: -1 }
        );

        const accounts = await provider.listAccounts();

        dealer = accounts[0];
        buyer = accounts[1];
        other = accounts[2];

        dealerAddress = await dealer.getAddress();
        buyerAddress = await buyer.getAddress();
        otherAddress = await other.getAddress();
    });

    // عقد جديد + قطعة ألماس واحدة قبل كل اختبار
    beforeEach(async () => {
        const artifact = await hre.artifacts.readArtifact("DiamondChain");

        const factory = new ethers.ContractFactory(
            artifact.abi,
            artifact.bytecode,
            dealer
        );

        contract = await factory.deploy();
        await contract.waitForDeployment();

        const tx = await contract.addDiamond(
            "Royal Brilliant",
            150n,            // 1.50 carat
            "D",
            "VVS1",
            "Excellent",
            "DIA-2026-001",
            3n               // 3 ETH
        );

        await tx.wait();
    });

    function findEvent(receipt, eventName) {
        for (const log of receipt.logs) {
            try {
                const parsed = contract.interface.parseLog(log);

                if (parsed && parsed.name === eventName) {
                    return parsed;
                }
            } catch {
                // log from another contract - ignore
            }
        }

        return null;
    }

    async function buyDiamond(id, signer, value) {
        const tx = await contract.connect(signer).buyDiamond(id, {
            value: value
        });

        return tx.wait();
    }

    describe("Marketplace listing", () => {

        it("returns the registered diamond in getAvailableDiamonds()", async () => {
            const available = await contract.getAvailableDiamonds();

            assert.equal(available.length, 1);
            assert.equal(available[0].name, "Royal Brilliant");
            assert.equal(available[0].forSale, true);
        });

        it("lets the owner list a diamond for resale", async () => {
            await buyDiamond(1, buyer, PRICE);

            const receipt = await (
                await contract.connect(buyer).listDiamondForSale(1, 4n)
            ).wait();

            const diamond = await contract.getDiamond(1);

            assert.equal(diamond.forSale, true);
            assert.equal(diamond.price, RESALE_PRICE);

            const event = findEvent(receipt, "DiamondListed");

            assert.ok(event, "DiamondListed event was not emitted");
            assert.equal(
                event.args.owner.toLowerCase(),
                buyerAddress.toLowerCase()
            );

            assert.equal(event.args.price, RESALE_PRICE);

            const available = await contract.getAvailableDiamonds();

            assert.equal(available.length, 1);
            assert.equal(
                available[0].owner.toLowerCase(),
                buyerAddress.toLowerCase()
            );
        });

        it("rejects a listing from a non-owner", async () => {
            await buyDiamond(1, buyer, PRICE);

            await assert.rejects(
                contract.connect(other).listDiamondForSale(1, 5n),
                /Only owner can list diamond/
            );
        });

        it("rejects a listing with a zero price", async () => {
            await assert.rejects(
                contract.connect(dealer).listDiamondForSale(1, 0n),
                /Price must be greater than zero/
            );
        });

        it("rejects a listing for an unknown diamond", async () => {
            await assert.rejects(
                contract.connect(dealer).listDiamondForSale(99, 4n),
                /Diamond not found/
            );
        });
    });

    describe("Purchasing a diamond", () => {

        it("transfers ownership and the exact payment to the seller", async () => {
            const contractAddress = await contract.getAddress();

            const sellerBefore = await provider.getBalance(dealerAddress);
            const contractBefore = await provider.getBalance(contractAddress);

            const receipt = await buyDiamond(1, buyer, PRICE);

            const sellerAfter = await provider.getBalance(dealerAddress);
            const contractAfter = await provider.getBalance(contractAddress);

            // البائع بياخد السعر كامل بدون أي رسوم
            assert.equal(sellerAfter - sellerBefore, PRICE);

            // العقد مش بيحتفظ بأي أموال
            assert.equal(contractAfter, contractBefore);

            const diamond = await contract.getDiamond(1);

            assert.equal(
                diamond.owner.toLowerCase(),
                buyerAddress.toLowerCase()
            );
            assert.equal(diamond.forSale, false);

            const event = findEvent(receipt, "DiamondPurchased");

            assert.ok(event, "DiamondPurchased event was not emitted");
            assert.equal(
                event.args.seller.toLowerCase(),
                dealerAddress.toLowerCase()
            );

            assert.equal(
                event.args.buyer.toLowerCase(),
                buyerAddress.toLowerCase()
            );
            assert.equal(event.args.price, PRICE);
        });

        it("removes the diamond from the marketplace after purchase", async () => {
            await buyDiamond(1, buyer, PRICE);

            const available = await contract.getAvailableDiamonds();

            assert.equal(available.length, 0);
        });

        it("rejects a purchase with the wrong amount", async () => {
            await assert.rejects(
                contract.connect(buyer).buyDiamond(1, {
                    value: PRICE - 1n
                }),
                /Incorrect payment/
            );

            await assert.rejects(
                contract.connect(buyer).buyDiamond(1, {
                    value: PRICE + 1n
                }),
                /Incorrect payment/
            );
        });

        it("rejects a purchase of a diamond that is not for sale", async () => {
            await buyDiamond(1, buyer, PRICE);

            await assert.rejects(
                contract.connect(other).buyDiamond(1, { value: PRICE }),
                /Diamond is not for sale/
            );
        });

        it("rejects the owner buying their own diamond", async () => {
            await assert.rejects(
                contract.connect(dealer).buyDiamond(1, { value: PRICE }),
                /Already the owner/
            );
        });

        it("rejects a purchase of an unknown diamond", async () => {
            await assert.rejects(
                contract.connect(buyer).buyDiamond(99, { value: PRICE }),
                /Diamond not found/
            );
        });

        it("supports a full resale cycle between two buyers", async () => {
            await buyDiamond(1, buyer, PRICE);

            await (
                await contract.connect(buyer).listDiamondForSale(1, 4n)
            ).wait();

            await buyDiamond(1, other, RESALE_PRICE);

            const diamond = await contract.getDiamond(1);

            assert.equal(
                diamond.owner.toLowerCase(),
                otherAddress.toLowerCase()
            );
            assert.equal(diamond.forSale, false);
            assert.equal(diamond.price, RESALE_PRICE);
        });
    });

    describe("Price management", () => {

        it("lets the owner update the price of a listed diamond", async () => {
            await buyDiamond(1, buyer, PRICE);

            await (
                await contract.connect(buyer).listDiamondForSale(1, 4n)
            ).wait();

            const receipt = await (
                await contract.connect(buyer).updateDiamondPrice(1, 5n)
            ).wait();

            const diamond = await contract.getDiamond(1);

            assert.equal(diamond.price, ethers.parseEther("5"));

            const event = findEvent(receipt, "DiamondPriceUpdated");

            assert.ok(event, "DiamondPriceUpdated event was not emitted");
            assert.equal(event.args.oldPrice, RESALE_PRICE);
            assert.equal(event.args.newPrice, ethers.parseEther("5"));
        });

        it("rejects a price update from a non-owner", async () => {
            await buyDiamond(1, buyer, PRICE);

            await (
                await contract.connect(buyer).listDiamondForSale(1, 4n)
            ).wait();

            await assert.rejects(
                contract.connect(other).updateDiamondPrice(1, 1n),
                /Only owner can update price/
            );
        });

        it("rejects a price update while the diamond is not listed", async () => {
            await buyDiamond(1, buyer, PRICE);

            await assert.rejects(
                contract.connect(buyer).updateDiamondPrice(1, 5n),
                /Diamond is not for sale/
            );
        });

        it("rejects a zero price update", async () => {
            await buyDiamond(1, buyer, PRICE);

            await (
                await contract.connect(buyer).listDiamondForSale(1, 4n)
            ).wait();

            await assert.rejects(
                contract.connect(buyer).updateDiamondPrice(1, 0n),
                /Price must be greater than zero/
            );
        });
    });

    describe("Cancelling a listing", () => {

        it("lets the owner cancel a listing", async () => {
            await buyDiamond(1, buyer, PRICE);

            await (
                await contract.connect(buyer).listDiamondForSale(1, 4n)
            ).wait();

            const receipt = await (
                await contract.connect(buyer).cancelListing(1)
            ).wait();

            const diamond = await contract.getDiamond(1);

            assert.equal(diamond.forSale, false);
            assert.ok(findEvent(receipt, "DiamondListingCancelled"));

            await assert.rejects(
                contract.connect(other).buyDiamond(1, {
                    value: RESALE_PRICE
                }),
                /Diamond is not for sale/
            );
        });

        it("rejects a cancellation from a non-owner", async () => {
            await buyDiamond(1, buyer, PRICE);

            await (
                await contract.connect(buyer).listDiamondForSale(1, 4n)
            ).wait();

            await assert.rejects(
                contract.connect(other).cancelListing(1),
                /Only owner can cancel listing/
            );
        });

        it("rejects cancelling a listing twice", async () => {
            await buyDiamond(1, buyer, PRICE);

            await (
                await contract.connect(buyer).listDiamondForSale(1, 4n)
            ).wait();

            await (await contract.connect(buyer).cancelListing(1)).wait();

            await assert.rejects(
                contract.connect(buyer).cancelListing(1),
                /Diamond is not listed/
            );
        });
    });

    describe("Marketplace overview", () => {

        it("only returns diamonds that are currently for sale", async () => {
            await (
                await contract.addDiamond(
                    "Azure Princess",
                    200n,
                    "Blue",
                    "VS1",
                    "Excellent",
                    "DIA-2026-002",
                    5n
                )
            ).wait();

            let available = await contract.getAvailableDiamonds();

            assert.equal(available.length, 2);

            await buyDiamond(1, buyer, PRICE);

            available = await contract.getAvailableDiamonds();

            assert.equal(available.length, 1);
            assert.equal(available[0].id, 2n);
        });

        it("keeps the diamond price unchanged when the owner changes", async () => {
            await buyDiamond(1, buyer, PRICE);

            const diamond = await contract.getDiamond(1);

            assert.equal(diamond.price, PRICE);
        });
    });
});
