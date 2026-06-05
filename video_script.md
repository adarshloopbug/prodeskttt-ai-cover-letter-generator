# Presentation Script: LetterCraft AI (Phase-by-Phase Walkthrough)

---

### Phase 1: Frontend Architecture & Symmetrical Layout
"Welcome! Today, I'm walking you through the system architecture and implementation of **LetterCraft AI**. 

In Phase 1, I focused on the frontend foundation. Built using **Vite** and **React**, the user interface is styled with custom, light-themed CSS designed after cover-letter-now.com. I created a responsive, side-by-side symmetrical builder layout. On the left, I capture user inputs including candidate name, target role, target company, key skills, job description, and a resume PDF file. On the right, I display a live, rendering document sheet. 

To maintain lightweight frontend bundles and optimize render performance, I avoided heavy third-party Markdown libraries. Instead, I engineered a custom, regex-based Markdown-to-HTML parser in React. This parser processes the generated letter line-by-line, dynamically converting markdown headers, bold weights, and list markers into clean DOM elements in real-time."

---

### Phase 2: Backend API & PDF Extraction Engine
"In Phase 2, I developed the Express backend and integrated my resume parsing engine. 

When a user submits the builder form, the client packages the fields and the resume file into a `multipart/form-data` request using Axios. The Node.js server intercepts this request and processes the file upload stream using **Multer** middleware. 

Once the binary file is written to temporary storage, the server uses **`pdf-parse`** to extract the raw text content. A key software engineering detail here is my implementation of robust error boundaries. The PDF parser runs inside a defensive try-catch block. If a user uploads a corrupted, encrypted, or image-only PDF, the parser catches the error, logs a warning, and safely unlinks the temporary file. The backend then proceeds using only the text form parameters, preventing server crashes and ensuring a seamless user experience."

---

### Phase 3: AI Integration & Prompt Engineering
"Phase 3 involved integrating my core AI generation engine using the official **Google Generative AI SDK**. 

The server interpolates the applicant’s details, target job context, and extracted resume text into a single structured prompt. Through prompt engineering, I establish strict rules: the AI must adopt the persona of an expert career coach, match the candidate's skills to the job description, write in a modern professional tone, and return strictly formatted markdown content without any introductory conversational noise."

---

### Phase 4: Production Resilience & Fallback Chains
"In Phase 4, I addressed production reliability, specifically routing around API rate-limits and service overloads. I implemented a triple-tiered resilience pipeline.

First is my **Multi-Model Fallback Queue**. The server sequentially tries to generate the cover letter using a rotated array of Google models. It initiates requests with `gemini-2.5-flash`. If the API returns a rate-limit error or a service unavailable error, the backend catches the exception and immediately attempts generation with `gemini-2.5-pro`, rotating down to `gemini-1.5-pro` and `gemini-2.0-flash` before giving up.

Second, if all models in the queue fail, the server triggers a simulated template fallback. It compiles a fallback letter using local variable interpolation, passing a metadata flag to the client. The frontend detects this flag and renders a transparent amber status banner warning the user that simulated data is active.

Third, if the entire backend is down or returns a network error, the client catches the Axios exception and executes a local, frontend-only fallback script to construct the letter, guaranteeing 100% application uptime."

---

### Phase 5: Export & Document Compilation
"Finally, in Phase 5, I engineered the document compilation and export engine. 

When the candidate clicks 'Download PDF', the client sends a POST request with the letter content. The backend leverages **PDFKit** to build a high-fidelity PDF document on the fly. It splits the plain text by paragraph boundaries, strips out raw markdown characters, maps headings to bold Helvetica fonts, handles list item spacing, and pipes the compiled binary stream directly back to the HTTP response. The frontend receives the stream as an application Blob, programmatically triggers the browser's native download dialog, and immediately cleans up the URL resource pointer to prevent memory leaks."
