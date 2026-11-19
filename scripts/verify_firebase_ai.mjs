import fs from "node:fs";
import { initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";

// Parse .env.local safely and strip quotes without logging secret values
const envContent = fs.readFileSync(".env.local", "utf8");
const env = {};
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const idx = trimmed.indexOf("=");
  if (idx > 0) {
    const key = trimmed.slice(0, idx).trim();
    let val = trimmed.slice(idx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1).trim();
    }
    env[key] = val;
  }
}

const firebaseConfig = {
  apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || `${env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}.firebaseapp.com`,
  projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

console.log("Firebase Project ID:", firebaseConfig.projectId);
console.log("API Key length:", firebaseConfig.apiKey?.length || 0);
console.log("App ID length:", firebaseConfig.appId?.length || 0);

async function run() {
  try {
    const app = initializeApp(firebaseConfig, "verification-app");
    console.log("Firebase App initialized successfully.");

    const ai = getAI(app, { backend: new GoogleAIBackend() });
    console.log("Firebase AI instance created successfully.");

    const modelName = env.NEXT_PUBLIC_HYBRID_CLOUD_MODEL || "gemini-3.5-flash-lite";
    console.log("Testing Cloud Model:", modelName);

    const model = getGenerativeModel(ai, { model: modelName });
    console.log("GenerativeModel instantiated successfully.");

    const testPrompt = "Return the word OK in JSON: {\"status\": \"OK\"}";
    console.log("Sending test prompt to Cloud Gemini...");

    const result = await model.generateContent(testPrompt);
    const responseText = result.response.text();
    console.log("Cloud Gemini response received successfully!");
    console.log("Response text preview:", responseText.trim().slice(0, 100));
    console.log("VERIFICATION_RESULT: SUCCESS");
  } catch (err) {
    console.error("Verification error:", err?.code || err?.name, "-", err?.message);
  }
}

run();
