# AbhedyaX Frontend Change Log

## Purpose

This document records the frontend-only changes made while preparing the SIH26125 prototype for later backend and API reintegration.

The current folder is intentionally standalone. It is meant to launch and present the product experience without requiring the backend, API server, blockchain node, or contract deployment to be running.

## Changes completed

### 1. Product rename: AbhedyaX → AbhedyaX

- Updated the browser title and meta description.
- Updated visible product branding, flash-news copy, wallet error text, contract/service labels, and frontend package naming.
- Updated internal frontend references and contract JSON labels where the old product name appeared.
- SIH26125, Bharat Electronics Limited, Ministry of Defence, identity, access-control, asset-management, verification, audit, W3C DID, ERC-721, IPFS, and Polygon terminology was retained because it remains part of the problem context and prototype scope.

### 2. Frontend visual redesign

- Introduced a restrained government-enterprise visual system using navy, institutional blue, saffron, white, and soft blue-grey surfaces.
- Added a thin saffron/blue identity rule below the government header.
- Reworked shared cards, form inputs, buttons, badges, spacing, shadows, borders, and focus states for a cleaner rounded layout.
- Kept the existing navigation, screens, workflows, and SIH26125 information architecture intact so the redesign remains a visual refactor rather than a change to the problem statement.
- Renamed shared CSS utility classes from `decentra-*` to `abhedya-*`.

## Backend/API reintegration notes

When functionality is restored, the integration work should be done against these existing frontend boundaries:

- `src/services/api.ts` — REST calls for authentication challenges, metadata upload/read, audit logging, audit-log queries, and system health.
- `src/services/contractService.ts` — blockchain contract reads and writes for identities, roles, assets, access evaluation, and audit logging.
- `src/hooks/useWeb3.ts` — wallet connection, network state, account state, and role loading.
- `src/contracts/contract-abis.json` and `src/contracts/deployed-contracts.json` — replace prototype/development contract configuration with the final deployment configuration.
- `src/pages/*` — reconnect submit and verification actions to the service layer; preserve the current visual states and loading/error presentation.

Before integration, confirm:

1. The API base URL and CORS policy are configured for the frontend host.
2. The deployed contract addresses, chain ID, RPC URL, and explorer URL are correct.
3. IPFS gateway/upload credentials are handled by the backend rather than exposed in the browser.
4. Authentication challenge/verification and audit-log calls are enabled again.
5. Error states are tested with the backend unavailable, wallet unavailable, wrong network, and rejected transactions.

## Verification

- The frontend production build passes with `npm run build`.
- The one-click launcher remains `launch_frontend.bat`.
- No backend process is started by the launcher.

## Mock login and route structure

- `/` is now a public project overview with a sign-in button, problem explanation, architecture summary, role descriptions, and developer credits.
- `/login` provides mock credentials for `admin`, `auditor`, and `user`. Every demo account uses the password `123123123`.
- Successful sign-in stores the selected role in `localStorage` under `abhedyax.mockRole`.
- Role dashboards are available at `/admin`, `/auditor`, and `/user`.
- Dashboard actions open dedicated routes such as `/admin/identity`, `/auditor/verify`, and `/user/assets`.
- Action pages include a back-to-dashboard control that uses the stored role.
- The manager role was removed from the frontend role model and mock login flow. Its previous responsibilities—asset creation and allocation—are now administrator responsibilities in this prototype. The original backend/contract layer may still contain legacy manager ABI identifiers; those should be reconciled during backend reintegration.
- Legacy organization/event branding was removed from the frontend presentation and metadata. Decorative visuals are local CSS/SVG-based shapes so the guest page remains standalone.

## Backend authentication implementation

- Removed the frontend hardcoded usernames and password.
- Added a SQLite-backed account store at `sih_2026/backend/storage/auth.sqlite`.
- Passwords are salted and hashed with Node's built-in `scrypt`; plaintext passwords are never stored.
- Added session-token endpoints: `POST /api/auth/login`, `GET /api/auth/me`, and `POST /api/auth/logout`.
- The frontend stores only the returned session token and assigned role in local storage for route continuity.
- Added `npm run auth:seed -- <username> <password> <ADMIN|AUDITOR|USER> [display name]` for account provisioning.
- DID remains a public identifier/credential reference. It is not used as a secret. Wallet signature authentication remains available as a separate cryptographic login option, while username/password authentication is backed by SQLite.
- The manager role is not accepted by the account store; administrator, auditor, and user are the supported application roles.

## Project structure

- `major_project_frontend` is the working project root.
- The integrated backend now lives in `major_project_frontend/backend`.
- `sih_2026` remains reference-only and is not required to launch the integrated project.
- Use `major_project_frontend/launch.ps1` to start both the backend and frontend.

## Blockchain implementation phase

- Added `major_project_frontend/blockchain` for a persistent local EVM database.
- Added `major_project_frontend/contracts` as the working Solidity project copied from the reference implementation.
- The local chain will use chain ID `31337`, deterministic accounts, and `blockchain/chain-data` for persisted blocks and state.
- Contract deployment will be made idempotent: deploy once, save addresses, and reuse them on future launches.

## Phase 2 — Wallet and contract integration

- Added a wallet connection action to each role dashboard.
- Updated contract service calls to match the deployed contract methods (`revokeUserRole` and `auditAsset`).
- Corrected asset mapping for on-chain creator and last-update timestamps.
- Synced the deployed local contract addresses and ABI aliases into `src/contracts`.
- The next implementation step is to exercise each page action end-to-end with MetaMask connected to the persistent local chain.

## Phase 2.1 — Wallet disconnect and registration

- Added an application-level `Disconnect wallet` control to the role dashboards. This clears the app's wallet state; MetaMask itself cannot be forcibly disconnected by a website.
- Added `/register` with backend-backed account creation.
- Public registration creates a `USER` account only; `ADMIN` and `AUDITOR` accounts remain administrator-provisioned.
- Added `POST /api/auth/register` and removed the remaining frontend dependency on hardcoded login credentials.

## Local transaction fees

- Configured Ganache with a tiny `--miner.defaultGasPrice 1000000000` value so persisted EIP-1559 base fees do not reject transactions after restart.
- MetaMask may still display a confirmation dialog because each state-changing transaction must be signed. This uses simulated local ETH, not real network funds.

## Phase 3 — Role synchronization fix

- Role assignment now revokes the target account's previous application roles before granting the new role.
- Added an on-chain identity-role update so the Identity Registry and Access Control contract remain synchronized.
- Role changes now update the identity records displayed in the frontend.
- Removed the duplicate `ADMIN` selection from DID identity registration.
- Redeployed the updated contract set and synced the new addresses and ABIs into `src/contracts`.

## Phase 4 — Managed user wallets

- Normal users no longer see a MetaMask connect option.
- Registration now creates a backend-managed user wallet and returns only its public address.
- The managed private key is encrypted at rest in the backend and is never sent to the frontend.
- Admin and auditor dashboards retain MetaMask connection controls for direct signed operations.
- User write operations will use the backend relayer in the next service-integration step.

## Phase 5 — First backend-relayed user operation

- Added encrypted managed-wallet retrieval on the backend.
- Added `POST /api/relay/user-audit` for authenticated USER accounts.
- The relayer signs an on-chain audit acknowledgement using the user's backend-managed wallet.
- Admin and auditor transaction paths remain direct MetaMask-signed operations.
- Asset minting, role changes, and identity mutations remain unavailable to USER relaying by design.

## Phase 6 — User relayer action in the frontend

- Added a user-dashboard action for recording a backend-relayed workspace acknowledgement.
- The action uses the authenticated SQLite session and managed wallet; it does not open MetaMask.
- Added success/error feedback with the resulting transaction hash.

## Phases 7–9 — Identity, assets, and auditor integration

- Registration now exposes the managed user's public wallet address while keeping the private key encrypted and backend-only.
- Login sessions now carry the managed wallet address for future identity linking.
- Identity registration and role updates use the deployed Identity Registry and Access Control contracts.
- Asset minting, custody allocation, asset auditing, metadata retrieval, and asset verification use the deployed Asset NFT contract.
- Auditor verification supports identity, asset, and access-policy checks against live chain state.
- Audit Trail now combines backend audit records with recent on-chain audit records from the Audit Logger contract.

## Audit detail enhancement

- Role assignment and revocation events now include the account name, wallet address, previous role, new role, operator wallet, and identity synchronization result.
- Audit rows remain compact and include a `Details` button.
- The button opens a separate audit-event panel containing the full event metadata and detailed description.
- Existing historical events retain their original text; newly generated events use the expanded format.
