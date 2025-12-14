// Test script for LLM API
import { invokeLLM } from './server/_core/llm';

async function testLLM() {
  console.log("=== Testing invokeLLM ===\n");

  try {
    console.log("Test 1: Simple message");
    const response1 = await invokeLLM({
      messages: [
        { role: "system", content: "You are a helpful assistant." },
        { role: "user", content: "Say hello in one sentence." }
      ]
    });
    
    console.log("Response structure:", {
      hasChoices: !!response1.choices,
      choicesLength: response1.choices?.length,
      firstChoice: response1.choices?.[0] ? "exists" : "missing"
    });
    
    if (response1.choices && response1.choices[0]) {
      console.log("Content:", response1.choices[0].message.content);
    }
    console.log("\n✅ Test 1 passed\n");

    console.log("Test 2: JSON schema response");
    const response2 = await invokeLLM({
      messages: [
        { role: "system", content: "You are a helpful assistant designed to output JSON." },
        { role: "user", content: "Create a simple video title about AI" }
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "simple_test",
          strict: true,
          schema: {
            type: "object",
            properties: {
              title: { type: "string" }
            },
            required: ["title"],
            additionalProperties: false
          }
        }
      }
    });

    console.log("Response structure:", {
      hasChoices: !!response2.choices,
      choicesLength: response2.choices?.length,
      firstChoice: response2.choices?.[0] ? "exists" : "missing"
    });
    
    if (response2.choices && response2.choices[0]) {
      console.log("Content:", response2.choices[0].message.content);
      const parsed = JSON.parse(response2.choices[0].message.content || "{}");
      console.log("Parsed:", parsed);
    }
    console.log("\n✅ Test 2 passed\n");

  } catch (error) {
    console.error("❌ Error:", error);
    if (error instanceof Error) {
      console.error("Message:", error.message);
      console.error("Stack:", error.stack);
    }
  }
}

testLLM();
