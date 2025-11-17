const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const fileUpload = require("express-fileupload");
const solc = require("solc");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 4000;
const HOST = process.env.HOST || "0.0.0.0";

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: "5mb" }));
app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: "/tmp",
    createParentPath: true,
  })
);

const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const buildSolcInput = (source, filename = "Contract.sol") => ({
  language: "Solidity",
  sources: {
    [filename]: {
      content: source,
    },
  },
  settings: {
    optimizer: {
      enabled: true,
      runs: 200,
    },
    outputSelection: {
      "*": {
        "*": ["abi", "evm.bytecode", "metadata", "devdoc", "userdoc"],
      },
    },
  },
});

const compileSolidity = (source, filename) => {
  const input = buildSolcInput(source, filename);
  const output = JSON.parse(solc.compile(JSON.stringify(input)));
  const errors = output.errors?.filter((err) => err.severity === "error") || [];
  const warnings = output.errors?.filter((err) => err.severity !== "error") || [];
  return { input, output, errors, warnings };
};

const summarizeFindings = (findings) => {
  const severityCount = findings.reduce(
    (acc, finding) => {
      const level = finding.severity || "info";
      acc[level] = (acc[level] || 0) + 1;
      return acc;
    },
    {}
  );

  return {
    total: findings.length,
    bySeverity: severityCount,
  };
};

const runSecurityScan = (source) => {
  const findings = [];
  const lower = source.toLowerCase();

  if (source.includes(".transfer(") && !source.includes("onlyOwner")) {
    findings.push({
      id: "TRANSFER-NO-ONLYOWNER",
      title: "transfer() without onlyOwner",
      description: "transfer() detected without an onlyOwner guard. Funds may be drained by anyone.",
      severity: "high",
      remediation: "Wrap transfer functions with onlyOwner or appropriate access control.",
    });
  }

  const callRegex = /\.call\s*\(/g;
  if (callRegex.test(source) && !lower.includes("nonreentrant") && !lower.includes("reentrancyguard")) {
    findings.push({
      id: "CALL-NO-REENTRANCY",
      title: "call() without reentrancy guard",
      description: "Low-level call() used without reentrancy protection.",
      severity: "critical",
      remediation: "Protect low-level calls with checks-effects-interactions or ReentrancyGuard.",
    });
  }

  if (source.includes(".delegatecall")) {
    findings.push({
      id: "DELEGATECALL",
      title: "delegatecall detected",
      description: "delegatecall detected. Ensure target addresses are trusted and inputs validated.",
      severity: "critical",
      remediation: "Avoid delegatecall or strictly validate target implementations.",
    });
  }

  return {
    findings,
    summary: summarizeFindings(findings),
  };
};

app.get("/api/health", (_req, res) => {
  return res.json({ ok: true, time: new Date().toISOString() });
});

app.post("/api/compile", (req, res) => {
  const { source, filename = "Contract.sol" } = req.body || {};
  if (!source || typeof source !== "string") {
    return res.status(400).json({ ok: false, error: "Missing Solidity source" });
  }

  try {
    const result = compileSolidity(source, filename);
    return res.json({
      ok: result.errors.length === 0,
      errors: result.errors,
      warnings: result.warnings,
      output: result.output,
    });
  } catch (error) {
    console.error("[compile]", error);
    return res.status(500).json({ ok: false, error: error.message || "Compilation failed" });
  }
});

app.post("/api/scan", (req, res) => {
  const { source } = req.body || {};
  if (!source || typeof source !== "string") {
    return res.status(400).json({ ok: false, error: "Missing Solidity source" });
  }

  try {
    const result = runSecurityScan(source);
    return res.json({ ok: true, ...result });
  } catch (error) {
    console.error("[scan]", error);
    return res.status(500).json({ ok: false, error: error.message || "Scan failed" });
  }
});

app.post("/api/upload", async (req, res) => {
  if (!req.files || !req.files.contract) {
    return res.status(400).json({ ok: false, error: "No contract file uploaded" });
  }

  try {
    const contractFile = req.files.contract;
    const safeName = `${Date.now()}-${contractFile.name.replace(/\s+/g, "_")}`;
    const savePath = path.join(uploadsDir, safeName);
    await contractFile.mv(savePath);

    return res.json({
      ok: true,
      filename: contractFile.name,
      path: savePath,
      publicPath: `/uploads/${safeName}`,
    });
  } catch (error) {
    console.error("[upload]", error);
    return res.status(500).json({ ok: false, error: error.message || "Upload failed" });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`Express API running on http://${HOST}:${PORT}`);
});

