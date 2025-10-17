// test-invoke.js
// Run with: node test-invoke.js
import fetch from "node-fetch";

const url = process.env.LOCAL_URL || "http://localhost:8888/.netlify/functions/loelr-openai";
const payload = {
  prompt: "Reiur does not call — it listens.",
  style: "ancient poetic",
  length: "short"
};

async function run(){
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type":"application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  console.log("status:", res.status);
  console.log(JSON.stringify(data, null, 2));
}
run().catch(err => {
  console.error("invoke error:", err);
  process.exit(1);
});
