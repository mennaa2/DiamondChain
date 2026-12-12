# DiamondChain — Person 2 Test Cases

**Module:** Trading & Payments (Marketplace, Purchase, Resale)

**Owner:** Person 2

**Files covered:** `contracts/DiamondChain.sol` (trading section),
`frontend/marketplace.html`, `frontend/diamond-details.html`,
`frontend/js/marketplace.js`, `frontend/js/purchase.js`

---

## 1. How to run the automated tests

```bash
npm install
npx hardhat compile
npx hardhat test test/trading.test.js
```

Current result: **21 / 21 passing** on the local Hardhat network.

The tests use three Hardhat accounts:

| Account | Role |
|---|---|
| Account #0 | Diamond Dealer (contract deployer) |
| Account #1 | Buyer #1 |
| Account #2 | Buyer #2 / unauthorized user |

---

## 2. Smart contract test cases

| # | Test case | Expected result | Status |
|---|---|---|---|
| 1 | Registered diamond appears in `getAvailableDiamonds()` | Diamond returned with `forSale = true` | Passed |
| 2 | Owner lists a diamond for resale | `DiamondListed` emitted, price and `forSale` updated | Passed |
| 3 | Non-owner tries to list a diamond | Revert: `Only owner can list diamond` | Passed |
| 4 | Listing with price = 0 | Revert: `Price must be greater than zero` | Passed |
| 5 | Listing an unknown diamond ID | Revert: `Diamond not found` | Passed |
| 6 | Purchase with the exact price | Ownership changes, `DiamondPurchased` emitted, `forSale = false` | Passed |
| 7 | Seller balance after purchase | Seller receives exactly the diamond price | Passed |
| 8 | Contract balance after purchase | Contract holds 0 ETH (no funds stuck) | Passed |
| 9 | Purchase with less ETH | Revert: `Incorrect payment` | Passed |
| 10 | Purchase with more ETH | Revert: `Incorrect payment` | Passed |
| 11 | Purchase of a diamond that is not for sale | Revert: `Diamond is not for sale` | Passed |
| 12 | Owner tries to buy their own diamond | Revert: `Already the owner` | Passed |
| 13 | Purchase of an unknown diamond | Revert: `Diamond not found` | Passed |
| 14 | Full resale cycle (dealer → buyer #1 → buyer #2) | Final owner is buyer #2, listing closed | Passed |
| 15 | Owner updates the price of a listed diamond | `DiamondPriceUpdated` emitted, new price stored | Passed |
| 16 | Non-owner tries to update the price | Revert: `Only owner can update price` | Passed |
| 17 | Price update while the diamond is not listed | Revert: `Diamond is not for sale` | Passed |
| 18 | Price update to 0 | Revert: `Price must be greater than zero` | Passed |
| 19 | Owner cancels a listing | `DiamondListingCancelled` emitted, buying is rejected afterwards | Passed |
| 20 | Non-owner tries to cancel a listing | Revert: `Only owner can cancel listing` | Passed |
| 21 | Cancelling the same listing twice | Revert: `Diamond is not listed` | Passed |

---

## 3. Frontend manual test cases

Run the site with `npm run serve` and open
`http://localhost:8080/marketplace.html`.

| # | Test case | Steps | Expected result |
|---|---|---|---|
| F1 | Marketplace loads without a wallet | Open the page with MetaMask locked | Cards are rendered from the blockchain through the read-only RPC provider |
| F2 | Statistics are correct | Compare cards with registered diamonds | Total, Listed and Purchases match the chain, My Assets shows `—` until a wallet is connected |
| F3 | Wallet connection | Click **Connect Wallet** | Button shows the short address, My Assets is filled |
| F4 | Search | Type a name, colour or certificate | Only matching cards stay visible |
| F5 | Filter | Switch between **For Sale** and **All Diamonds** | Only listed diamonds, or every diamond, is shown |
| F6 | Details page | Click **Details** on a card | `diamond-details.html?id=N` shows the 4Cs, certificate, owner and registration date |
| F7 | Purchase (buyer) | Click **Purchase** and confirm in MetaMask | Payment is sent to the seller, card disappears from *For Sale*, owner becomes the buyer |
| F8 | Owner controls | Open the details page with the owner account | Purchase button is hidden, **Owner Controls** with price input appears |
| F9 | Resale | Owner enters a price and clicks **List for Sale** | Diamond returns to the marketplace with the new price |
| F10 | Update price | Owner changes the price and clicks **Update Price** | Marketplace card shows the new price |
| F11 | Cancel listing | Owner clicks **Cancel Listing** | Diamond leaves the marketplace, buying is rejected |
| F12 | Wrong amount protection | Purchase with a stale price in another tab | Revert message is displayed, no ownership change |
| F13 | Unauthorized action | Non-owner opens the details page of another diamond | No owner controls are rendered |

---

## 4. Notes

- Diamond prices in this contract are **whole ETH amounts** (`_priceInEth`).
  The UI validates the input before sending the transaction.
- The purchase sends the exact price read from the contract, not a value
  taken from the page, so a stale page cannot underpay or overpay.
- Ownership history is tracked by Person 3 and is intentionally not part
  of the Person 2 test cases.
- This is an educational simulation: certificate verification proves
  blockchain registration, not the physical authenticity of a diamond.
