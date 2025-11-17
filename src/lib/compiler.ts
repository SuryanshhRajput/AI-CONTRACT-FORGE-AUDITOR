// Local Solidity compiler service using Remix compiler API with fallbacks
import type { InterfaceAbi } from "ethers";

export interface CompilationResult {
  bytecode: string;
  abi: InterfaceAbi;
  contractName: string;
}

const REMOTE_COMPILER = "https://compiler.remixproject.org/compile";

type SolcSource = {
  content: string;
};

type SolcStandardInput = {
  language: "Solidity";
  sources: Record<string, SolcSource>;
  settings: {
    outputSelection: Record<string, Record<string, string[]>>;
    optimizer?: {
      enabled: boolean;
      runs: number;
    };
    evmVersion?: string;
  };
};

type SolcError = {
  severity?: string;
  formattedMessage?: string;
  message?: string;
};

type SolcContractOutput = {
  abi?: unknown[];
  evm?: {
    bytecode?: {
      object?: string;
    };
  };
};

type SolcOutput = {
  contracts?: Record<string, Record<string, SolcContractOutput>>;
  errors?: SolcError[];
};

const isNonEmptyString = (value: string | undefined | null): value is string =>
  typeof value === "string" && value.trim().length > 0;

class CompilerFetchError extends Error {
  public readonly endpoint: string;

  constructor(endpoint: string, message: string) {
    super(message);
    this.name = "CompilerFetchError";
    this.endpoint = endpoint;
  }
}

const normalizeEndpoint = (endpoint: string) => {
  const trimmed = endpoint.trim().replace(/\/+$/, "");
  if (trimmed.endsWith("/compile")) {
    return trimmed;
  }

  return `${trimmed}/compile`;
};

const resolveLocalCompilerEndpoint = () => {
  if (typeof window === "undefined") {
    return "http://localhost:4000/compile";
  }

  const protocol = window.location.protocol === "https:" ? "https:" : "http:";
  const hostname = window.location.hostname || "localhost";
  return `${protocol}//${hostname}:4000/compile`;
};

const getCompilerEndpoints = () => {
  const customEndpoint = import.meta.env.VITE_COMPILER_URL;
  const localEndpoint = resolveLocalCompilerEndpoint();

  return Array.from(
    new Set(
      [customEndpoint, localEndpoint, REMOTE_COMPILER]
        .filter(isNonEmptyString)
        .map((endpoint) => normalizeEndpoint(endpoint))
    )
  );
};

export const compileContractLocal = async (
  solidityCode: string,
  contractName?: string
): Promise<CompilationResult> => {
  // Extract contract name from code if not provided
  let contractNameToUse = contractName;
  if (!contractNameToUse) {
    const contractMatch = solidityCode.match(/contract\s+(\w+)/);
    if (contractMatch) {
      contractNameToUse = contractMatch[1];
    } else {
      throw new Error("Could not determine contract name. Please provide it explicitly.");
    }
  }

  const compileRequest: SolcStandardInput = {
    language: "Solidity",
    sources: {
      [`${contractNameToUse}.sol`]: {
        content: solidityCode,
      },
    },
    settings: {
      outputSelection: {
        "*": {
          "*": ["abi", "evm.bytecode"],
        },
      },
      optimizer: {
        enabled: true,
        runs: 200,
      },
      evmVersion: "london",
    },
  };

  const compilerEndpoints = getCompilerEndpoints();
  if (compilerEndpoints.length === 0) {
    throw new Error("No compiler endpoints are configured. Please set VITE_COMPILER_URL or run the local compiler.");
  }

  let lastNetworkError: CompilerFetchError | null = null;

  for (const endpoint of compilerEndpoints) {
    try {
      const compilerData = await fetchCompilerOutput(endpoint, compileRequest);
      return extractCompilationResult(compilerData, contractNameToUse);
    } catch (error) {
      if (error instanceof CompilerFetchError) {
        console.warn(`Compiler endpoint ${endpoint} failed:`, error.message);
        lastNetworkError = error;
        continue;
      }

      throw handleCompilationError(error);
    }
  }

  throw new Error(
    lastNetworkError
      ? `Compilation failed: Unable to reach any compiler service. Last error from ${lastNetworkError.endpoint}: ${lastNetworkError.message}`
      : "Compilation failed: Unable to reach any compiler service."
  );
};

const isErrorWithMessage = (error: unknown): error is { name?: string; message?: string } =>
  typeof error === "object" && error !== null && ("message" in error || "name" in error);

const fetchCompilerOutput = async (
  endpoint: string,
  compileRequest: SolcStandardInput
): Promise<SolcOutput> => {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 30000);

  try {
    const compilerResponse = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(compileRequest),
      signal: controller.signal,
    });

    if (!compilerResponse.ok) {
      const errorText = await compilerResponse.text();
      throw new CompilerFetchError(
        endpoint,
        `HTTP ${compilerResponse.status}: ${errorText || "Compiler service unavailable"}`
      );
    }

    return compilerResponse.json();
  } catch (error: unknown) {
    if (isErrorWithMessage(error) && (error.name === "AbortError" || error.message?.includes("timeout"))) {
      throw new CompilerFetchError(endpoint, "Request timed out");
    }

    if (
      error instanceof TypeError ||
      (isErrorWithMessage(error) &&
        (error.message?.includes("fetch") ||
          error.message?.includes("CORS") ||
          error.message?.includes("Failed to fetch")))
    ) {
      const message = isErrorWithMessage(error) ? error.message : "Network error";
      throw new CompilerFetchError(endpoint, message || "Network error");
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

const extractCompilationResult = (compilerData: SolcOutput, contractName: string): CompilationResult => {
  if (compilerData.errors && compilerData.errors.length > 0) {
    const errors = compilerData.errors
      .filter((e) => e.severity === "error")
      .map((e) => e.formattedMessage || e.message)
      .join("\n");

    if (errors) {
      throw new Error(`Compilation errors:\n${errors}`);
    }
  }

  const contracts = compilerData.contracts?.[`${contractName}.sol`];
  if (!contracts || !contracts[contractName]) {
    throw new Error("Contract not found in compilation output");
  }

  const contractData = contracts[contractName];
  const bytecode = contractData?.evm?.bytecode?.object;
  const abi = contractData?.abi as InterfaceAbi | undefined;

  if (!bytecode || !abi) {
    throw new Error("Failed to extract bytecode or ABI from compilation");
  }

  return {
    bytecode,
    abi,
    contractName,
  };
};

const handleCompilationError = (error: unknown) => {
  if (
    isErrorWithMessage(error) &&
    (error.name === "AbortError" || (error.message && error.message.includes("timeout")))
  ) {
    return new Error("Compilation timeout: The compiler service took too long to respond. Please try again.");
  }

  return error;
};

