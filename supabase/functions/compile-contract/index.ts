import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { solidityCode, contractName } = await req.json();
    
    if (!solidityCode) {
      throw new Error("Solidity code is required");
    }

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

    console.log("Compiling contract:", contractNameToUse);

    // Extract Solidity version from pragma
    const pragmaMatch = solidityCode.match(/pragma\s+solidity\s+([^;]+);/);
    const solcVersion = pragmaMatch ? pragmaMatch[1].trim().replace(/[\^>=<]/g, "") : "0.8.20";
    
    // Use Solidity compiler via a web service
    // Using a compiler service that supports multiple Solidity versions
    const compilerResponse = await fetch("https://compiler.remixproject.org/compile", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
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
      }),
    });

    if (!compilerResponse.ok) {
      const errorText = await compilerResponse.text();
      console.error("Compiler error:", errorText);
      throw new Error(`Compilation failed: ${errorText}`);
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
    const contracts = compilerData.contracts[`${contractNameToUse}.sol`];
    if (!contracts || !contracts[contractNameToUse]) {
      throw new Error("Contract not found in compilation output");
    }

    const contractData = contracts[contractNameToUse];
    const bytecode = contractData.evm.bytecode.object;
    const abi = contractData.abi;

    if (!bytecode || !abi) {
      throw new Error("Failed to extract bytecode or ABI from compilation");
    }

    console.log("Contract compiled successfully");

    return new Response(
      JSON.stringify({ 
        bytecode: bytecode,
        abi: abi,
        contractName: contractNameToUse,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in compile-contract function:", error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : "Unknown error occurred" 
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

