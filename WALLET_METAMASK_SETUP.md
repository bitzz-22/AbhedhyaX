# AbhedyaX Wallet and MetaMask Setup

This guide explains how to connect MetaMask to the persistent local blockchain used by AbhedyaX.

The local blockchain is for development only. The private keys below are deterministic Ganache development keys. Never use them on a public network or with real funds.

The local chain uses a tiny 1 gwei gas price. MetaMask may still request transaction approval, but all ETH is simulated local Ganache ETH and has no real-world value.

## 1. Start the project

Open PowerShell in the `major_project_frontend` folder and run:

```powershell
.\launch.ps1
```

The launcher starts:

- Local blockchain: `http://127.0.0.1:8545`
- Backend: `http://localhost:5000`
- Frontend: `http://localhost:3000`

Keep the blockchain PowerShell window running while using wallet features.

## 2. Install MetaMask

Install the MetaMask browser extension using the official MetaMask website. Create a normal wallet backed by a Secret Recovery Phrase.

For this local project, avoid using a seedless Google/Apple wallet profile if it reports a locked or missing vault. A separate browser profile is recommended for development.

## 3. Add the local AbhedyaX network

In MetaMask, open the network selector and add a custom network with:

```text
Network name: AbhedyaX Local
New RPC URL: http://127.0.0.1:8545
Chain ID: 31337
Currency symbol: ETH
Block explorer URL: leave blank
```

Switch MetaMask to `AbhedyaX Local` before connecting.

## 4. Import the persistent development accounts

The local blockchain uses deterministic accounts. In MetaMask:

1. Open the account selector.
2. Choose `Add account or hardware wallet`.
3. Select `Import account`.
4. Select `Private Key`.
5. Paste the private key for the role you want to test.

### Administrator account

Address:

```text
0x90F8bf6A479f320ead074411a4B0e7944Ea8c9C1
```

Private key:

```text
4f3edf983ac636a65a842ce7c78d9aa706d3b113bce9c46f30d7d21715b23b1d
```

### Auditor account

Address:

```text
0xFFcf8FDEE72ac11b5c542428B35EEF5769C409f0
```

Private key:

```text
6cbed15c793ce57650b9877cf6fa156fbef513c4e6134f022a85b1ffdd59b2a
```

### User account

Address:

```text
0x22d491Bde2303f2f43325b2108D26f1eAbA1e32b
```

Private key:

```text
6370fd033278c143179d81c5526140625662b8daa446c22ee2d73db3707e620c
```

MetaMask may accept the key with or without the `0x` prefix. If it rejects the value, try adding `0x`.

## 5. Log in to the application

Open:

[http://localhost:3000](http://localhost:3000)

Sign in using an account provisioned in the backend SQLite database. The login role and the connected wallet role should match:

| Application role | Wallet account |
|---|---|
| Administrator | `0x90F8...a8C1` |
| Auditor | `0xFFcf...09f0` |
| User | `0x22d4...1e32` |

## 6. Connect the wallet

After reaching the role dashboard:

1. Click `Connect wallet`.
2. Approve the connection request in MetaMask.
3. Confirm that MetaMask is using the `AbhedyaX Local` network.
4. Confirm that the connected address matches the role you logged in with.

The dashboard should show the connected address, network, and wallet status.

## 7. Link meaning in the current implementation

At this stage, application login and wallet connection are separate steps:

- SQLite authenticates the application username and password.
- MetaMask proves control of a blockchain account.
- The smart contracts determine the wallet's on-chain role.
- The DID is derived from the wallet address and is a public identity reference.

The frontend currently does not silently bind an arbitrary new MetaMask account to an existing SQLite user. Use the matching seeded wallet while testing. Explicit database wallet-linking will be added in the identity integration phase.

## 8. Disconnect the wallet

Use the `Disconnect wallet` button in the dashboard. This clears the application's wallet state.

Websites cannot forcibly remove an account from MetaMask. To remove an imported account from MetaMask, use MetaMask's account menu and remove the imported account. The deterministic local account will still exist the next time the project blockchain starts.

## 9. Troubleshooting

### “MetaMask is not installed”

Install the browser extension and refresh the frontend.

### “Wrong network”

Switch MetaMask to:

```text
AbhedyaX Local — Chain ID 31337
```

### “The account has no role”

You are probably using a newly created MetaMask account instead of one of the seeded local accounts. Import the appropriate development account from this guide.

### “Cannot unlock without a previous vault”

The MetaMask seedless profile is locked or incomplete. Use a normal Secret Recovery Phrase wallet in a separate browser profile.

### The connection request does nothing

Check that:

1. MetaMask is unlocked.
2. The local chain is running.
3. The frontend was opened at `http://localhost:3000`.
4. MetaMask is on chain ID `31337`.
5. The browser has permission to connect to the current site.

## Security warning

The development private keys in this file are public test keys. They are safe only for the local Ganache chain. Never import them into a wallet that holds real assets, and never use them on Polygon mainnet or another public network.
