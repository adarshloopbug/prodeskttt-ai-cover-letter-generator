const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

const doc = new PDFDocument();
const outputPath = path.join(__dirname, "..", "test-resume.pdf");
const stream = fs.createWriteStream(outputPath);

doc.pipe(stream);

doc.fontSize(20).text("Jane Miller", { align: "center" });
doc.fontSize(12).text("jane.miller@email.com | 123-456-7890\n\n", { align: "center" });

doc.fontSize(14).text("Skills:\n", { underline: true });
doc.fontSize(12).text("React, CSS, Node.js, REST APIs, Git, Agile, Docker, AWS, SQL\n\n");

doc.fontSize(14).text("Experience:\n", { underline: true });
doc.fontSize(12).text("Senior Frontend Engineer - Acme Corp (2022 - Present)\n- Built highly responsive React user interfaces with clean CSS designs.\n- Integrated multiple Node.js REST APIs for SaaS applications.\n- Deployed cloud-native applications on AWS using Docker containers.\n\nSoftware Developer - Beta Solutions (2020 - 2022)\n- Designed database schemas in SQL and implemented REST API endpoints.\n- Utilized Git for version control and worked in Agile/Scrum sprints.");

doc.end();

stream.on("finish", () => {
  console.log(`PDF generated and flushed successfully at: ${outputPath}`);
  
  // Copy to parent folder
  const parentPath = path.join(__dirname, "..", "..", "test-resume.pdf");
  fs.copyFileSync(outputPath, parentPath);
  console.log(`PDF copied successfully to workspace root: ${parentPath}`);
});
