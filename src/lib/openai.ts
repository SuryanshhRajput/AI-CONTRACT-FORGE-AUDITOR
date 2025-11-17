// Local OpenAI API service
// Set your OpenAI API key in .env file as VITE_OPENAI_API_KEY
import type { VulnerabilityFinding } from "./vulnerabilityScanner";

const getApiKey = (): string => {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OpenAI API key not found. Please set VITE_OPENAI_API_KEY in your .env file"
    );
  }
  return apiKey;
};

export interface OpenAIResponse {
  code: string;
  briefing: string;
}

export const generateContractWithOpenAI = async (
  prompt: string
): Promise<OpenAIResponse> => {
  const apiKey = getApiKey();

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert Solidity smart contract developer and technical writer. 

Your task is to:
1. Generate a complete, production-ready Solidity smart contract based on user requirements
2. Provide a plain English briefing explaining what the contract does

For the contract, include:
- Proper SPDX license identifier
- Correct pragma version (^0.8.0 or higher)
- Security best practices (reentrancy guards, access controls, etc.)
- Clear comments
- Gas-optimized code
- Common imports (e.g., OpenZeppelin if needed)
- Proper error handling

Return your response in this EXACT format:
BRIEFING:
[Write a 2-3 paragraph plain English explanation of what this contract does, its main features, security considerations, and how users would interact with it. Make it understandable for non-developers.]

CODE:
[The complete Solidity code here]

Be precise with the format - use "BRIEFING:" and "CODE:" as section headers.`,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 4000,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    if (response.status === 401) {
      throw new Error("OpenAI API key is invalid. Please check your configuration.");
    }
    if (response.status === 429) {
      throw new Error("Rate limit exceeded. Please try again in a moment.");
    }
    throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  const fullResponse = data.choices[0].message.content;

  // Parse the response to extract briefing and code
  const briefingMatch = fullResponse.match(/BRIEFING:\s*([\s\S]*?)(?=CODE:|$)/);
  const codeMatch = fullResponse.match(/CODE:\s*([\s\S]*?)$/);

  let briefing = "";
  let code = "";

  if (briefingMatch && codeMatch) {
    briefing = briefingMatch[1].trim();
    code = codeMatch[1].trim();
  } else {
    // Fallback if parsing fails
    code = fullResponse;
    briefing = "This is a custom smart contract. Please review the code carefully before deployment.";
  }

  // Remove markdown code blocks if present
  code = code.replace(/```solidity\n?/gi, "").replace(/```\n?/g, "").trim();

  // Strip any prose preceding the real Solidity source
  const pragmaIndex = code.toLowerCase().indexOf("pragma solidity");
  if (pragmaIndex !== -1) {
    code = code.slice(pragmaIndex).trimStart();
  }

  return { code, briefing };
};

export const analyzeContractSecurity = async (
  contractCode: string,
  findings: VulnerabilityFinding[]
): Promise<string> => {
  const apiKey = getApiKey();

  const findingsSummary = findings
    .map((f, i) => `${i + 1}. ${(f.title || f.id)} (${f.severity}): ${f.description}`)
    .join("\n");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a smart contract security auditor. Analyze the provided Solidity contract and security findings to generate a comprehensive, human-readable security report.

The report should include:
1. Executive Summary - High-level overview of security posture
2. Critical Findings - Most severe vulnerabilities with explanations
3. Medium/High Findings - Important issues that should be addressed
4. Low/Info Findings - Minor issues and recommendations
5. Remediation Recommendations - Specific fixes for each finding
6. Overall Risk Assessment - Final verdict on contract security

Make the report professional, clear, and actionable.`,
        },
        {
          role: "user",
          content: `Analyze this Solidity contract and generate a security report:

\`\`\`solidity
${contractCode}
\`\`\`

Security Findings:
${findingsSummary}

Generate a comprehensive security audit report.`,
        },
      ],
      temperature: 0.3,
      max_tokens: 3000,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
};





