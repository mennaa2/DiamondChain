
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

5. Configure MetaMask:

   Network Name: DiamondChain Local
   RPC URL: http://127.0.0.1:8545
   Chain ID: 31337
   Currency Symbol: ETH

6. Import Hardhat test accounts.

7. Open frontend/admin.html using Live Server.

8. Connect the dealer wallet.

## Testing

- Successful diamond registration.
- Multiple diamond registration.
- Duplicate certificate rejection.
- Invalid price rejection.
- Invalid carat rejection.
- Valid certificate verification.
- Unknown certificate rejection.
- Unauthorized registration prevention.
- Public certificate verification.

## Project Status

Registration and certification module completed and tested
on the local blockchain.

Trading and ownership management modules are developed
separately by the other team members.

## Notes

This project is intended for educational purposes.

Certificate verification confirms blockchain registration,
not the physical authenticity of a diamond.

Hardhat accounts and balances are for local testing only.
