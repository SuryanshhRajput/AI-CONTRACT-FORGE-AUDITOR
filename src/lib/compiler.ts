import type { InterfaceAbi } from "ethers";
import { API_BASE } from "@/config";

const COMPILE_ENDPOINT = `${API_BASE}/api/compile`;

export interface CompilationResult {
  bytecode: string;
  abi: InterfaceAbi;
  contractName: string;
  warnings?: string[];
}

type BackendCompileResponse = {
  ok: boolean;
  errors?: Array<{ formattedMessage?: string; message?: string }>;
  warnings?: Array<{ formattedMessage?: string; message?: string }>;
  output?: {
    contracts?: Record<string, Record<string, { abi?: InterfaceAbi; evm?: { bytecode?: { object?: string } } }>>;
  };
  error?: string;
};

const extractContractName = (code: string, fallback?: string) => {
  if (fallback) return fallback;
  const match = code.match(/contract\s+(\w+)/);
  if (match) {
    return match[1];
  }
  throw new Error("Could not determine contract name. Please include the `contract` keyword.");
};

const collectMessages = (items: Array<{ formattedMessage?: string; message?: string }> = []) =>
  items
    .map((item) => item.formattedMessage || item.message)
    .filter(Boolean) as string[];

export const compileContractLocal = async (
  solidityCode: string,
  contractName?: string
): Promise<CompilationResult> => {
  const contractNameToUse = extractContractName(solidityCode, contractName);
  const filename = `${contractNameToUse}.sol`;

  const response = await fetch(COMPILE_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ source: solidityCode, filename }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "Compilation service unavailable");
  }

  const data: BackendCompileResponse = await response.json();
  if (!data.ok) {
    const messages = collectMessages(data.errors);
    throw new Error(messages.join("\n") || data.error || "Compilation failed");
  }

  const contracts = data.output?.contracts?.[filename];
  if (!contracts || !contracts[contractNameToUse]) {
    throw new Error("Compiled contract not found in response");
  }

  const compiled = contracts[contractNameToUse];
  const bytecode = compiled.evm?.bytecode?.object;
  const abi = compiled.abi;

  if (!bytecode || !abi) {
    throw new Error("Missing ABI or bytecode in compiler output");
  }

  return {
    bytecode,
    abi,
    contractName: contractNameToUse,
    warnings: collectMessages(data.warnings),
  };
};

