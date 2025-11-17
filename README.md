# AI Contract Forge

AI-powered smart contract generator and security auditor. Generate, compile, audit, and deploy Solidity smart contracts with AI assistance.

## Features

- 🤖 **AI Contract Generation**: Generate Solidity contracts from plain English descriptions using OpenAI
- 🔒 **Security Auditor**: Detect vulnerabilities (reentrancy, overflow, access control, etc.) with rule-based and ML-based scanning
- 📊 **Security Reports**: Generate comprehensive, human-readable security reports using AI
- ⚡ **Compilation**: Automatic Solidity compilation to bytecode and ABI
- 🚀 **Deployment**: Direct on-chain deployment via MetaMask integration

## Setup

### Prerequisites

- Node.js & npm installed
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))

### Installation

```sh
# Step 1: Clone the repository
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory
cd AI-CONTRACT-FORGE-withUI-main

# Step 3: Install dependencies
npm install

# Step 4: Create .env file
cp .env.example .env

# Step 5: Add your OpenAI API key to .env
# Edit .env and add: VITE_OPENAI_API_KEY=your_api_key_here

# Step 6: Start the development server
npm run dev
```

The application will be available at `http://localhost:8080`

### Local Solidity compiler service

The app now prefers a locally hosted Solidity compiler before falling back to the public Remix compiler. This avoids CORS errors and keeps your code private.

```sh
# Start the compiler in another terminal
cd server/compiler
npm install        # first time only
node index.js      # starts http://localhost:4000
```

Optionally, set `VITE_COMPILER_URL` to point to a remote compiler (`export VITE_COMPILER_URL=http://<host>:4000/compile`). If the env var is not provided, the UI automatically points to `http://<current-host>:4000/compile` (matching whatever hostname/IP serves the frontend) and only falls back to the Remix API if the local service is unreachable.

### Express API backend

Run the new REST API that powers compilation, security scans, and uploads:

```sh
cd server/express-api
npm install
HOST=0.0.0.0 PORT=4000 node index.js
```

Endpoints (all on `/api/*`):

- `GET /api/health` – status check
- `POST /api/compile` – compile Solidity (`{ source, filename? }`)
- `POST /api/scan` – rule-based findings (`{ source }`)
- `POST /api/upload` – multipart upload field `contract`

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/f96a2073-e866-4930-a0f6-810493c8b4d9) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## Usage

### Contract Generator
1. Navigate to the Generator page
2. Describe your contract in plain English
3. AI generates the Solidity code
4. Contract is automatically compiled
5. Connect wallet and deploy on-chain

### Contract Auditor
1. Navigate to the Auditor page
2. Upload a `.sol` file or paste contract code
3. Click "Scan Contract" to detect vulnerabilities
4. Review findings categorized by severity
5. Generate AI-powered security report

## Security Scanner Features

The auditor detects:
- **Reentrancy vulnerabilities**: External calls before state updates
- **Unchecked arithmetic**: Missing SafeMath in pre-0.8 Solidity
- **tx.origin usage**: Phishing attack vectors
- **Unsafe delegatecall**: Arbitrary code execution risks
- **Missing access control**: Public functions without guards
- **ML-based detection**: Function-level vulnerability classification

## Technologies

- **Frontend**: Vite, React, TypeScript, Tailwind CSS, shadcn-ui
- **Blockchain**: Ethers.js v6
- **AI**: OpenAI GPT-4o
- **Compiler**: Remix Solidity Compiler API

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/f96a2073-e866-4930-a0f6-810493c8b4d9) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/features/custom-domain#custom-domain)
