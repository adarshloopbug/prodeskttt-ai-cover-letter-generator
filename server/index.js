const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const PDFDocument = require("pdfkit");
const fs = require("fs");
const os = require("os");
const { GoogleGenerativeAI } = require("@google/generative-ai");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Set up upload directory (using os.tmpdir() on Vercel)
const uploadDir = process.env.VERCEL ? os.tmpdir() : "./uploads";
if (!process.env.VERCEL && !fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}
const upload = multer({ dest: uploadDir });

// Initialize Gemini API
let genAI = null;
if (process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes("YOUR_KEY")) {
  try {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  } catch (error) {
    console.error("Failed to initialize Google Generative AI:", error.message);
  }
}

// Simulated data template fallback
const generateSimulatedLetter = (name, role, company, skills, jobDescription) => {
  return `### Cover Letter for ${role}

Dear Hiring Manager at ${company},

I am writing to enthusiastically apply for the **${role}** position at **${company}**. Based on my experience and background in **${skills}**, I am confident that I can make a significant contribution to your team.

I have honed a diverse set of professional capabilities, including my core strengths in **${skills}**. I thrive in environments that challenge me to apply these skills to solve practical problems and drive project success. 

${jobDescription ? `Reviewing your job description, I was excited to see how closely your team's objectives align with my expertise. I am eager to help ${company} achieve its goals for the ${role} role by leveraging my background and quick learning abilities.` : `I am motivated by the innovative work being done at ${company}. I would love to bring my technical skills and collaborative mindset to support your ongoing initiatives.`}

Thank you for your time and consideration of my application. I look forward to the opportunity of discussing my candidacy further.

Sincerely,

**${name}**`;
};

app.get(["/", "/api"], (req, res) => {
  res.send("AI Cover Letter Generator Server is Running!");
});

app.post(["/generate", "/api/generate"], upload.single("resume"), async (req, res) => {
  let tempFilePath = null;
  try {
    const { name, role, company, skills, jobDescription } = req.body;

    if (!name || !role || !company || !skills) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields: name, role, company, and skills are required.",
      });
    }

    let resumeText = "";
    if (req.file) {
      tempFilePath = req.file.path;
      try {
        const dataBuffer = fs.readFileSync(tempFilePath);
        const pdfData = await pdfParse(dataBuffer);
        resumeText = pdfData.text || "";
      } catch (pdfError) {
        console.warn("Failed to parse PDF resume text, proceeding with form data:", pdfError.message);
      } finally {
        try {
          if (fs.existsSync(tempFilePath)) {
            fs.unlinkSync(tempFilePath);
          }
        } catch (unlinkError) {
          console.error("Failed to delete temp upload file:", unlinkError.message);
        }
        tempFilePath = null;
      }
    }

    // Check if client passed their own Gemini key in the headers
    const clientApiKey = req.headers["x-api-key"];
    let activeGenAI = genAI;

    if (clientApiKey && clientApiKey.trim()) {
      try {
        activeGenAI = new GoogleGenerativeAI(clientApiKey.trim());
      } catch (err) {
        console.error("Failed to initialize client-provided API key:", err.message);
      }
    }

    // Check if we should use live Gemini API or simulation
    if (activeGenAI) {
      const modelsToTry = [
        "gemini-3.5-flash",
        "gemini-3.1-pro",
        "gemini-2.5-flash",
        "gemini-2.5-pro",
        "gemini-2.0-flash",
        "gemini-1.5-pro",
        "gemini-1.5-flash"
      ];
      const prompt = `
You are an expert career coach and professional writer. Write a tailored, persuasive, and modern cover letter.

Candidate Details:
- Name: ${name}
- Target Job: ${role}
- Target Company: ${company}
- Key Skills: ${skills}
- Job Description: ${jobDescription || "Not provided"}

${resumeText ? `Candidate Resume Content:\n${resumeText}\n` : ""}

Writing Guidelines:
1. Write in a professional, polite, and modern tone. Avoid cliché phrases like "I am writing to express my interest".
2. Match the candidate's key skills (${skills}) and any relevant experience from their resume to the target job role and description.
3. Keep the output relatively concise (around 3-4 body paragraphs).
4. Return ONLY the cover letter content using Markdown formatting (e.g. bolding key terms, using bullet points or headers if appropriate). Do not include any introductory or concluding comments. Start directly with the greeting or subject.
`;

      for (const modelName of modelsToTry) {
        try {
          console.log(`Attempting generation with model: ${modelName}...`);
          const model = activeGenAI.getGenerativeModel({ model: modelName });
          const result = await model.generateContent(prompt);
          const responseText = result.response.text();
          
          if (responseText && responseText.trim()) {
            console.log(`✅ Generation succeeded with model: ${modelName}`);
            return res.json({
              success: true,
              letter: responseText.trim(),
              simulated: false,
              modelUsed: modelName
            });
          }
        } catch (apiError) {
          console.error(`Gemini API Error for model ${modelName}:`, apiError.message);
        }
      }
    }

    // Fallback/Simulation if API is missing or fails
    const simulatedLetter = generateSimulatedLetter(name, role, company, skills, jobDescription);
    return res.json({
      success: true,
      letter: simulatedLetter,
      simulated: true,
    });

  } catch (error) {
    console.error("Error generating cover letter:", error);
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try { fs.unlinkSync(tempFilePath); } catch (e) {}
    }
    res.status(500).json({
      success: false,
      message: "An internal server error occurred while generating the cover letter.",
    });
  }
});

app.post(["/download-pdf", "/api/download-pdf"], (req, res) => {
  try {
    const { letter } = req.body;
    if (!letter) {
      return res.status(400).json({ success: false, message: "Letter content is required." });
    }

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="Cover_Letter.pdf"');

    doc.pipe(res);

    // Split letter content into paragraphs
    const paragraphs = letter.split("\n\n");
    paragraphs.forEach((p, idx) => {
      const text = p.trim();
      if (!text) return;

      if (text.startsWith("###")) {
        const headerText = text.replace(/###/g, "").trim();
        doc.font("Helvetica-Bold").fontSize(13).text(headerText);
        doc.moveDown(0.4);
      } else if (text.startsWith("##")) {
        const headerText = text.replace(/##/g, "").trim();
        doc.font("Helvetica-Bold").fontSize(15).text(headerText);
        doc.moveDown(0.4);
      } else if (text.startsWith("#")) {
        const headerText = text.replace(/#/g, "").trim();
        doc.font("Helvetica-Bold").fontSize(18).text(headerText);
        doc.moveDown(0.5);
      } else {
        // Strip markdown bold **text** for plain PDF text rendering
        let cleanText = text.replace(/\*\*/g, "");

        // Process lists
        if (cleanText.includes("\n- ") || cleanText.includes("\n* ")) {
          const lines = cleanText.split("\n");
          lines.forEach(line => {
            const trimmedLine = line.trim();
            if (trimmedLine.startsWith("- ") || trimmedLine.startsWith("* ")) {
              doc.font("Helvetica").fontSize(11).lineGap(3).text(`•  ${trimmedLine.substring(2)}`, { indent: 15 });
            } else {
              doc.font("Helvetica").fontSize(11).lineGap(3).text(trimmedLine);
            }
          });
        } else {
          doc.font("Helvetica").fontSize(11).lineGap(4).text(cleanText);
        }
        doc.moveDown(0.8);
      }
    });

    doc.end();
  } catch (error) {
    console.error("Failed to generate PDF download:", error);
    res.status(500).json({ success: false, message: "Error generating PDF download." });
  }
});


const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;