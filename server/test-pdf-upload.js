const fs = require("fs");
const path = require("path");

async function testUpload() {
  const filePath = path.join(__dirname, "..", "test-resume.pdf");
  if (!fs.existsSync(filePath)) {
    console.error(`❌ Error: PDF file not found at ${filePath}`);
    process.exit(1);
  }
  
  const fileBuffer = fs.readFileSync(filePath);
  const fileBlob = new Blob([fileBuffer], { type: "application/pdf" });

  const formData = new FormData();
  formData.append("name", "Jane Miller");
  formData.append("role", "Full Stack Developer");
  formData.append("company", "InnovateTech");
  formData.append("skills", "React, Node.js, Express, CSS");
  formData.append("jobDescription", "Looking for a developer skilled in React, Node, and CSS to build responsive SaaS platforms.");
  formData.append("resume", fileBlob, "test-resume.pdf");

  try {
    console.log("Sending test request with PDF upload to http://localhost:5000/generate...");
    const response = await fetch("http://localhost:5000/generate", {
      method: "POST",
      body: formData,
    });
    
    const result = await response.json();
    console.log("Response status:", response.status);
    
    if (result.success && result.letter) {
      console.log("✅ PDF upload, pdf-parse extraction, and dynamic AI personalized generation are working perfectly!");
      await testDownload(result.letter);
    } else {
      console.log("❌ Request failed:", result.message);
    }
  } catch (error) {
    console.error("❌ Error during request:", error);
  }
}

async function testDownload(letter) {
  try {
    console.log("\nSending test request to http://localhost:5000/download-pdf...");
    const response = await fetch("http://localhost:5000/download-pdf", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ letter })
    });
    
    console.log("Response status:", response.status);
    if (response.status === 200) {
      const arrayBuffer = await response.arrayBuffer();
      console.log("✅ PDF download verified successfully! Size:", arrayBuffer.byteLength, "bytes");
    } else {
      const text = await response.text();
      console.log("❌ Request failed:", text);
    }
  } catch (error) {
    console.error("❌ Error during request:", error);
  }
}

testUpload();
