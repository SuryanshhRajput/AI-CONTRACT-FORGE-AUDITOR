import { ethers } from "ethers";
import type { InterfaceAbi, Eip1193Provider } from "ethers";
import { compileContractLocal } from "./compiler";
import type { CompilationResult } from "./compiler";
export type { CompilationResult } from "./compiler";

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export interface DeploymentEstimate {
  estimatedGas: string;
  estimatedCost: string;
  gasPrice: string;
}

export const estimateDeploymentCost = async (
  bytecode: string,
  abi: InterfaceAbi
): Promise<DeploymentEstimate> => {
  if (!window.ethereum) {
    throw new Error("MetaMask is not installed");
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

  // Create contract factory
  const factory = new ethers.ContractFactory(abi, bytecode, signer);

  // Estimate gas for deployment
  const deployTransaction = await factory.getDeployTransaction();
  const estimatedGas = await provider.estimateGas(deployTransaction);

  // Get current gas price
  const feeData = await provider.getFeeData();
  const gasPrice = feeData.gasPrice || ethers.parseUnits("20", "gwei");

  // Calculate estimated cost in ETH
  const estimatedCostWei = estimatedGas * gasPrice;
  const estimatedCostEth = ethers.formatEther(estimatedCostWei);

  return {
    estimatedGas: estimatedGas.toString(),
    estimatedCost: estimatedCostEth,
    gasPrice: ethers.formatUnits(gasPrice, "gwei"),
  };
};

export const deployContract = async (
  bytecode: string,
  abi: InterfaceAbi,
  constructorArgs: unknown[] = []
): Promise<{ address: string; transactionHash: string }> => {
  if (!window.ethereum) {
    throw new Error("MetaMask is not installed");
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

  // Create contract factory
  const factory = new ethers.ContractFactory(abi, bytecode, signer);

  // Deploy contract
  const contract = await factory.deploy(...constructorArgs);
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  const deploymentTx = contract.deploymentTransaction();

  return {
    address,
    transactionHash: deploymentTx?.hash || "",
  };
};

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export const compileContract = async (
  solidityCode: string,
  contractName?: string
): Promise<CompilationResult> => {
  try {
    return await compileContractLocal(solidityCode, contractName);
  } catch (error: unknown) {
    console.error("Compilation error:", error);
    const message = getErrorMessage(
      error,
      "Failed to compile contract. Please check your Solidity code for errors."
    );
    throw new Error(message);
  }
};
