# LetterCraft AI — Premium Cover Letter Generator

LetterCraft AI is a Software-as-a-Service (SaaS) utility designed to help job seekers instantly draft professional, highly tailored cover letters. It parses user inputs (Candidate Name, Target Job Role, Company, Key Skills, and Job Description) alongside an uploaded PDF resume to dynamically craft custom cover letters using advanced AI integration.

---

## ✨ Features

- **🎨 Modern Symmetrical Design**: A light-themed, professional landing page styled after the `cover-letter-now.com` reference. Features a responsive side-by-side builder layout.
- **📄 Resume PDF Parser (P1/P2)**: An integrated PDF upload zone. The backend extracts text content on-the-fly using `pdf-parse` with robust, non-blocking try-catch error boundaries.
- **🤖 Live Google Gemini AI (P1/P2)**: Integrates with the Google Generative AI SDK, utilizing the stable **`gemini-2.5-flash`** model.
- **🔄 Multi-Model Fallback Queue**: To route around API rate-limits (`429 Too Many Requests`) or high-demand spikes (`503 Service Unavailable`), the server automatically rotates through backup models (`gemini-2.5-pro`, `gemini-1.5-pro`, `gemini-2.0-flash`) in sequence.
- **⚙️ Transparent Status Banners**: Features live warnings if an API limit is hit and the app falls back to a simulated template.
- **📥 One-Click PDF Export**: Generates and downloads a clean, beautifully spaced PDF version of the cover letter directly to the user's browser via `pdfkit`.
- **📋 Copy to Clipboard**: Simple click actions to copy text.

---

## 🛠️ Technology Stack

### Frontend (Client)
- **Vite** + **React**
- **Axios** (API requests)
- **CSS3** (Curated custom light system under 200 lines)

### Backend (Server)
- **Node.js** + **Express**
- **Multer** (Multipart file upload handling)
- **pdf-parse** (Text extraction from PDF)
- **PDFKit** (On-the-fly PDF document compilation)
- **@google/generative-ai** (Gemini API integration)

---

## 📁 Project Structure

```text
ai-cover-letter-generator/
├── client/                     # React Frontend
│   ├── src/
│   │   ├── App.jsx             # Symmetrical Layout & Logic
│   │   ├── index.css           # Premium Custom Stylesheet
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── server/                     # Node.js/Express Backend
│   ├── index.js                # Server Routes & AI logic
│   ├── package.json
│   ├── .env                    # Gitignored environment keys
│   └── .gitignore
└── test-resume.pdf             # Sample Resume PDF for testing
```

---

## 🚀 Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) (v18+) installed.

### 1. Setup the Server
Navigate to the `server/` directory, install the dependencies, and configure the environment:

```bash
cd server
npm install
```

Create a `.env` file in the `server` folder:
```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here
```
> **Note:** Get a free developer API key from [Google AI Studio](https://aistudio.google.com/).

Start the server:
```bash
node index.js
```
The server will run on `http://localhost:5000/`.

### 2. Setup the Client
Navigate to the `client/` directory and install the dependencies:

```bash
cd ../client
npm install
```

Start the Vite development server:
```bash
npm run dev
```
Open [http://localhost:5173/](http://localhost:5173/) in your web browser to start using the builder!

---

## 🔒 Security Best Practices
To ensure API key security, **never commit your `.env` file to your public repository**. The backend server `.gitignore` is pre-configured to keep your API keys hidden from git.
