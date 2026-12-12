
# DiamondChain

A blockchain-based diamond management and trading system using Ethereum and Solidity.

## Person 1 - Registration and Certification

### Implemented Features

- Diamond registration by an authorized dealer.
- Unique diamond IDs.
- Digital certificate registration.
- Duplicate certificate prevention.
- Certificate verification.
- Diamond information retrieval.
- Registration date tracking.
- Admin dashboard.
- Registered diamond statistics.
- MetaMask wallet integration.
- Role-based access control.

## Person 2 - Trading and Payments

### Implemented Features

- Marketplace page with a diamond card grid and live blockchain statistics.
- Purchase of a diamond with the exact ETH price.
- Direct payment to the current owner (the contract keeps no funds).
- Listing a diamond for resale by its owner.
- Updating the listing price.
- Cancelling a listing.
- Diamond details page (`diamond-details.html?id=N`).
- Owner controls (list / update price / cancel) on the details page.
- Search and filtering on the marketplace.
- Reentrancy protection and checks-effects-interactions in `buyDiamond()`.
- Purchase counter built from the `DiamondPurchased` events.
- Automated Hardhat test suite for the trading module.

### Person 2 Files

| File | Purpose |
|---|---|
| `contracts/DiamondChain.sol` (trading section) | Buy / list / update price / cancel listing |
| `contracts/parts/trading.sol.part` | Module fragment for merging into the shared contract |
| `frontend/marketplace.html` | Diamond marketplace |
| `frontend/diamond-details.html` | Diamond details, purchase and owner controls |
| `frontend/js/marketplace.js` | Marketplace rendering, stats, filters |
| `frontend/js/purchase.js` | Shared buying / listing / cancelling logic |
| `test/trading.test.js` | 21 trading test cases |
| `docs/Trading_Test_Cases.md` | Test case documentation |

## Technologies Used

- Solidity 0.8.20
- Ethereum
- Hardhat 2.26.3
- Ethers.js 6.13.5
- HTML
- CSS
- JavaScript
- MetaMask
- Remix IDE
- GitHub

## Smart Contract Functions

| Function | Description |
|---|---|
| addDiamond() | Registers a new diamond |
| verifyCertificate() | Checks certificate registration |
| getDiamond() | Returns diamond information |
| getTotalDiamonds() | Returns the number of registered diamonds |
| buyDiamond() | Buys a listed diamond and pays the owner |
| listDiamondForSale() | Lists an owned diamond for resale |
| updateDiamondPrice() | Updates the price of a listed diamond |
| cancelListing() | Removes a diamond from the marketplace |
| getAvailableDiamonds() | Returns every diamond that is for sale |
| dealer() | Returns the authorized dealer address |

## User Roles

- Diamond Dealer: Can register and view diamonds.
- Diamond Buyer: Can view diamonds and verify certificates.
- Another User: Can view diamonds and verify certificates.

## How to Run

1. Install project dependencies:

   npm install

2. Compile the smart contract:

   npx hardhat compile

3. Start the local blockchain:

   npx hardhat node

4. Open another terminal and deploy the contract:

   npx hardhat run scripts/deploy.js --network localhost

5. (Optional) Register demo diamonds:

   npx hardhat run scripts/seed.js --network localhost

6. Configure MetaMask:

   Network Name: DiamondChain Local
   RPC URL: http://127.0.0.1:8545
   Chain ID: 31337
   Currency Symbol: ETH

7. Import Hardhat test accounts.

8. Serve the frontend:

   npm run serve

   Then open:
   - http://localhost:8080/admin.html          (dealer dashboard)
   - http://localhost:8080/marketplace.html    (marketplace)
   - http://localhost:8080/diamond-details.html?id=1
   - http://localhost:8080/certificate.html

9. Connect the dealer wallet.

## Testing

### Registration (Person 1)

- Successful diamond registration.
- Multiple diamond registration.
- Duplicate certificate rejection.
- Invalid price rejection.
- Invalid carat rejection.
- Valid certificate verification.
- Unknown certificate rejection.
- Unauthorized registration prevention.
- Public certificate verification.

### Trading (Person 2)

Run `npx hardhat test test/trading.test.js` — 21 passing tests:

- Marketplace listing and available diamonds.
- Owner-only listing, price update and cancellation.
- Exact-payment purchase, seller payment and no funds kept by the contract.
- Wrong payment, unlisted diamond, self-purchase and unknown diamond rejections.
- Full resale cycle between two buyers.
- `DiamondPurchased`, `DiamondListed`, `DiamondPriceUpdated` and
  `DiamondListingCancelled` events.

See `docs/Trading_Test_Cases.md` for the full table and the frontend
manual test checklist.

## Project Status

Registration and certification module completed and tested
on the local blockchain.

Trading and payments module (marketplace, purchase, resale, test suite)
completed and tested on the local blockchain.

Ownership history and transfer module is developed separately by
the third team member.

## Troubleshooting

### `ECONNREFUSED 127.0.0.1:8545`

The local blockchain is not running. Keep `npx hardhat node`
(`npm run chain`) open in its own terminal, then run the deploy
and seed commands in a second terminal.

### `Nonce too high. Expected nonce to be X but got Y`

Every time the Hardhat node restarts, the chain starts from block 0
and all account nonces are reset. MetaMask still remembers the old
nonces of your account. Fix it in MetaMask:

1. Open MetaMask on the DiamondChain Local network.
2. Settings -> Advanced -> **Clear activity tab data**
   (or "Reset account" on older versions).
3. Refresh the page and send the transaction again.

Alternatively, import a fresh Hardhat account that has not sent a
transaction yet.

### `Contract call: DiamondChain#<unrecognized-selector>` or
### `Smart contract is not deployed on this network`

`frontend/deployment.json` belongs to an old run of the node.
Rebuild and redeploy:

```bash
npm run clean
npm run compile
npx hardhat node          # terminal 1
npm run deploy            # terminal 2
npm run seed
```

Then reload the page with `Ctrl + F5`.

### The marketplace shows 0 diamonds

The contract is deployed but the demo data was not registered yet.
Run `npm run seed` (does nothing if diamonds already exist), then
click "All Diamonds" or reload the page.

## Notes

This project is intended for educational purposes.

Certificate verification confirms blockchain registration,
not the physical authenticity of a diamond.

Hardhat accounts and balances are for local testing only.
