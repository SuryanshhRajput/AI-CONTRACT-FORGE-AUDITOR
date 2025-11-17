// Local Solidity compiler service using Remix compiler API with fallbacks

export interface CompilationResult {
  bytecode: string;
  abi: any[];
  contractName: string;
}

// Primary compiler endpoint
const PRIMARY_COMPILER = "https://compiler.remixproject.org/compile";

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

  // Extract Solidity version from pragma
  const pragmaMatch = solidityCode.match(/pragma\s+solidity\s+([^;]+);/);
  const solcVersion = pragmaMatch ? pragmaMatch[1].trim().replace(/[\^>=<]/g, "") : "0.8.20";

  const compileRequest = {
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

  try {
    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    let compilerResponse;
    try {
      compilerResponse = await fetch(PRIMARY_COMPILER, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(compileRequest),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!compilerResponse.ok) {
      const errorText = await compilerResponse.text();
      throw new Error(`HTTP ${compilerResponse.status}: ${errorText || "Compiler service unavailable"}`);
    }

    const compilerData = await compilerResponse.json();

    // Check for compilation errors
    if (compilerData.errors && compilerData.errors.length > 0) {
      const errors = compilerData.errors
        .filter((e: any) => e.severity === "error")
        .map((e: any) => e.formattedMessage || e.message)
        .join("\n");
      
      if (errors) {
        throw new Error(`Compilation errors:\n${errors}`);
      }
    }

    // Extract bytecode and ABI
    const contracts = compilerData.contracts?.[`${contractNameToUse}.sol`];
    if (!contracts || !contracts[contractNameToUse]) {
      throw new Error("Contract not found in compilation output");
    }

    const contractData = contracts[contractNameToUse];
    const bytecode = contractData.evm?.bytecode?.object;
    const abi = contractData.abi;

    if (!bytecode || !abi) {
      throw new Error("Failed to extract bytecode or ABI from compilation");
    }

    return {
      bytecode: bytecode,
      abi: abi,
      contractName: contractNameToUse,
    };
  } catch (error: any) {
    // Provide helpful error message
    if (error.name === "AbortError" || error.message?.includes("timeout")) {
      throw new Error("Compilation timeout: The compiler service took too long to respond. Please try again.");
    }
    
    if (error.message?.includes("fetch") || error.message?.includes("CORS") || error.message?.includes("Failed to fetch")) {
      throw new Error(
        "Compilation failed: Unable to reach the compiler service. This may be due to:\n" +
        "1. Network connectivity issues\n" +
        "2. CORS restrictions\n" +
        "3. Compiler service temporarily unavailable\n\n" +
        "Please check your internet connection and try again. If the issue persists, you may need to set up a local compilation service."
      );
    }
    
    // Re-throw other errors (compilation errors, etc.)
    throw error;
  }
};

