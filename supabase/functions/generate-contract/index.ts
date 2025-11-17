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
    const { prompt } = await req.json();
    
    if (!prompt) {
      throw new Error("Prompt is required");
    }

    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not configured. Please set it in your Supabase project settings.");
    }

    console.log("Generating contract for prompt:", prompt);

    // Call OpenAI API
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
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
      console.error("OpenAI API error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ 
            error: "Rate limit exceeded. Please try again in a moment." 
          }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      
      if (response.status === 401) {
        return new Response(
          JSON.stringify({ 
            error: "OpenAI API key is invalid. Please check your configuration." 
          }),
          {
            status: 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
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
    code = code.replace(/```solidity\n?/g, '').replace(/```\n?/g, '').trim();

    console.log("Contract generated successfully");

    return new Response(
      JSON.stringify({ 
        code: code,
        briefing: briefing 
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in generate-contract function:", error);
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
