import { useState, useRef } from "react";
import axios from "axios";
import "./App.css";

const API_URL =
  import.meta.env.VITE_API_URL ||
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
    ? "http://localhost:5000/api"
    : "/api");

function App() {
  const [formData, setFormData] = useState({
    name: "",
    role: "",
    company: "",
    skills: "",
    jobDescription: "",
  });

  const [resume, setResume] = useState(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [apiKey, setApiKey] = useState(
    localStorage.getItem("gemini_api_key") || ""
  );
  const [isSimulated, setIsSimulated] = useState(false);

  const fileInputRef = useRef(null);
  const builderRef = useRef(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setResume(e.target.files[0]);
    }
  };

  const clearFile = (e) => {
    e.stopPropagation();
    setResume(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleScrollToBuilder = () => {
    if (builderRef.current) {
      builderRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.role || !formData.company || !formData.skills) {
      alert("Please fill in all required fields (Name, Role, Company, and Skills).");
      return;
    }

    try {
      setLoading(true);
      setCoverLetter("");
      setCopied(false);

      const data = new FormData();
      data.append("name", formData.name);
      data.append("role", formData.role);
      data.append("company", formData.company);
      data.append("skills", formData.skills);
      data.append("jobDescription", formData.jobDescription);

      if (resume) {
        data.append("resume", resume);
      }

      const reqHeaders = {
        "Content-Type": "multipart/form-data",
      };
      if (apiKey.trim()) {
        reqHeaders["x-api-key"] = apiKey.trim();
      }

      const response = await axios.post(`${API_URL}/generate`, data, {
        headers: reqHeaders,
      });

      if (response.data && response.data.success) {
        setCoverLetter(response.data.letter);
        setIsSimulated(response.data.simulated || false);
      } else {
        throw new Error(response.data.message || "Failed to generate");
      }
    } catch (error) {
      console.error("Failed to generate cover letter:", error);
      alert("Error generating cover letter. Running client-side backup simulation.");
      runClientSimulation();
    } finally {
      setLoading(false);
    }
  };

  const runClientSimulation = () => {
    const mockLetter = `### Cover Letter for ${formData.role}

Dear Hiring Manager at ${formData.company},

I am writing to express my strong interest in the **${formData.role}** position at **${formData.company}**. With a strong background in **${formData.skills}**, I am confident that I can make a significant contribution to your engineering team.

I have built a robust foundation in utilizing my technical skills, particularly **${formData.skills}**, to resolve real-world problems and construct efficient digital products. Collaborative environments allow me to best apply my knowledge and support company growth.

${formData.jobDescription ? `Your target job description matches my profile closely, especially regarding the technical stack and project goals. I am excited to help ${formData.company} succeed in this role.` : `I am motivated by the innovative projects being built at ${formData.company}. I would love to bring my technical experience and collaborative mindset to support your ongoing sprint targets.`}

Thank you for your time and consideration. I look forward to the possibility of discussing how my skills and background meet your needs.

Sincerely,

**${formData.name}**`;
    setCoverLetter(mockLetter);
    setIsSimulated(true);
  };

  const copyToClipboard = () => {
    if (!coverLetter) return;
    navigator.clipboard.writeText(coverLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadPdf = async () => {
    if (!coverLetter) return;
    try {
      const response = await axios.post(`${API_URL}/download-pdf`, {
        letter: coverLetter
      }, {
        responseType: "blob"
      });
      
      const blob = new Blob([response.data], { type: "application/pdf" });
      const link = document.createElement("a");
      link.href = window.URL.createObjectURL(blob);
      link.download = `Cover_Letter_${formData.company.replace(/\s+/g, "_") || "Now"}.pdf`;
      link.click();
      window.URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Failed to download PDF:", error);
      alert("Error generating PDF download. Please copy to clipboard instead.");
    }
  };

  // Custom Markdown-to-HTML parser (no extra packages)
  const parseMarkdownToElements = (text) => {
    if (!text) return null;
    const lines = text.split("\n");
    const elements = [];
    let currentList = [];

    const flushList = () => {
      if (currentList.length > 0) {
        elements.push(
          <ul key={`list-${elements.length}`} className="letter-list">
            {currentList.map((item, idx) => (
              <li key={idx} dangerouslySetInnerHTML={{ __html: item }} />
            ))}
          </ul>
        );
        currentList = [];
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line === "") {
        flushList();
        continue;
      }

      // **Bold** parser
      let formattedLine = line.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

      if (line.startsWith("###")) {
        flushList();
        elements.push(
          <h4 key={i} className="letter-h4">
            {line.substring(3).trim()}
          </h4>
        );
      } else if (line.startsWith("##")) {
        flushList();
        elements.push(
          <h3 key={i} className="letter-h3">
            {line.substring(2).trim()}
          </h3>
        );
      } else if (line.startsWith("#")) {
        flushList();
        elements.push(
          <h2 key={i} className="letter-h2">
            {line.substring(1).trim()}
          </h2>
        );
      } else if (line.startsWith("- ") || line.startsWith("* ")) {
        currentList.push(formattedLine.substring(2).trim());
      } else {
        flushList();
        elements.push(
          <p key={i} className="letter-p" dangerouslySetInnerHTML={{ __html: formattedLine }} />
        );
      }
    }
    flushList();
    return elements;
  };

  return (
    <div>
      {/* Navigation Bar */}
      <nav className="navbar">
        <a href="#" className="nav-logo">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          CoverLetter Now.
        </a>
        <ul className="nav-links">
          <li><a href="#">Cover Letter</a></li>
          <li><a href="#">Resume</a></li>
          <li><a href="#">Tips</a></li>
          <li><a href="#">Contact Us</a></li>
        </ul>
        <div className="nav-actions">
          <button className="btn-login">Login</button>
          <button className="btn-signup" onClick={handleScrollToBuilder}>Free Account</button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-container">
        <div className="hero-left">
          <h1>Create a Job-Winning Cover Letter With Our Cover Letter Generator</h1>
          <p className="subtitle">Impress hiring managers and land interviews by generating structured, AI-tailored cover letters that pass ATS screenings.</p>
          
          <div className="checklist">
            <div className="checklist-item">
              <span className="checklist-icon">✓</span>
              Create a unique cover letter quickly.
            </div>
            <div className="checklist-item">
              <span className="checklist-icon">✓</span>
              Use the power of AI to tell your story.
            </div>
            <div className="checklist-item">
              <span className="checklist-icon">✓</span>
              Pass ATS screening with an organized cover letter template.
            </div>
          </div>

          <button className="btn-cta" onClick={handleScrollToBuilder}>
            Create a Cover Letter
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>

          <div className="rating-box">
            <span>Excellent</span>
            <span className="stars">★★★★★</span>
            <span>695 reviews on</span>
            <span style={{ fontWeight: '700', color: '#10b981' }}>★ Trustpilot</span>
          </div>
        </div>

        <div className="hero-right">
          <div className="mock-document-frame">
            <div className="mock-avatar-row">
              <div className="mock-avatar">AG</div>
              <div className="mock-header-lines">
                <div className="mock-line-short"></div>
                <div className="mock-line-sub"></div>
              </div>
            </div>
            <div className="mock-body-lines">
              <div className="mock-line-long"></div>
              <div className="mock-line-long" style={{ width: '92%' }}></div>
              <div className="mock-line-long" style={{ width: '85%' }}></div>
              <br />
              <div className="mock-line-long"></div>
              <div className="mock-line-long" style={{ width: '96%' }}></div>
              <div className="mock-line-long" style={{ width: '70%' }}></div>
            </div>
            
            <div className="floating-badge">
              <span className="badge-spark">✦</span>
              Smart AI Writing Help
            </div>
          </div>
        </div>
      </section>

      {/* Brand Logos */}
      <section className="logos-section">
        <h2 className="logos-title">As seen in</h2>
        <div className="logos-grid">
          <span className="logo-item">Forbes</span>
          <span className="logo-item">USA TODAY</span>
          <span className="logo-item">CNBC</span>
          <span className="logo-item">The New York Times</span>
          <span className="logo-item">CNET.com</span>
        </div>
      </section>

      {/* Interactive Builder */}
      <section className="builder-section" ref={builderRef}>
        <div className="builder-header">
          <h2>Cover Letter Builder</h2>
          <p>Provide your details below to generate your tailored cover letter instantly.</p>
        </div>

        <div className="builder-grid">
          {/* Form Card (Left Column) */}
          <div className="builder-card">
            <h3 className="builder-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z" />
              </svg>
              Details & Context
            </h3>

            <form onSubmit={handleSubmit} className="form-layout">
              <div className="form-group">
                <label htmlFor="apiKey">Google Gemini API Key (Optional)</label>
                <input
                  type="password"
                  id="apiKey"
                  name="apiKey"
                  placeholder="API Key (starts with AIzaSy...)"
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    localStorage.setItem("gemini_api_key", e.target.value);
                  }}
                />
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "2px" }}>
                  If not provided, the server will use its configured key. Get one from <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" style={{ color: "var(--primary)", textDecoration: "underline" }}>Google AI Studio</a>.
                </span>
              </div>

              <div className="form-group">
                <label htmlFor="name">Full Name *</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  placeholder="Jane Miller"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="role">Job Role *</label>
                  <input
                    type="text"
                    id="role"
                    name="role"
                    placeholder="Full Stack Developer"
                    value={formData.role}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="company">Target Company *</label>
                  <input
                    type="text"
                    id="company"
                    name="company"
                    placeholder="InnovateTech"
                    value={formData.company}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="skills">Key Skills *</label>
                <input
                  type="text"
                  id="skills"
                  name="skills"
                  placeholder="React, Node.js, Express, CSS"
                  value={formData.skills}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="jobDescription">Job Description</label>
                <textarea
                  id="jobDescription"
                  name="jobDescription"
                  placeholder="Paste the target job description here to optimize formatting..."
                  value={formData.jobDescription}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label>Upload Resume (PDF)</label>
                <div 
                  className="file-drop-zone"
                  onClick={() => fileInputRef.current && fileInputRef.current.click()}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".pdf"
                    onChange={handleFileChange}
                  />
                  {resume ? (
                    <>
                      <span className="file-active-name">{resume.name}</span>
                      <span className="file-drop-text" style={{ textDecoration: 'underline', color: '#ef4444' }} onClick={clearFile}>
                        Remove Resume
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="file-drop-text">Click to choose resume PDF</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Optional: aligns cover letter to your career history
                      </span>
                    </>
                  )}
                </div>
              </div>

              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? "Generating..." : "Generate Cover Letter"}
              </button>
            </form>
          </div>

          {/* Symmetrical Letter Preview (Right Column) */}
          <div className="builder-card">
            <h3 className="builder-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              Tailored Letter
            </h3>

            <div className="output-wrap">
              {loading ? (
                <div className="skeleton-box">
                  <div className="skeleton-bar" style={{ width: "35%" }}></div>
                  <br />
                  <div className="skeleton-bar" style={{ width: "20%" }}></div>
                  <br />
                  <div className="skeleton-bar" style={{ width: "95%" }}></div>
                  <div className="skeleton-bar" style={{ width: "90%" }}></div>
                  <div className="skeleton-bar" style={{ width: "98%" }}></div>
                  <br />
                  <div className="skeleton-bar" style={{ width: "93%" }}></div>
                  <div className="skeleton-bar" style={{ width: "96%" }}></div>
                  <div className="skeleton-bar" style={{ width: "88%" }}></div>
                  <br />
                  <div className="skeleton-bar" style={{ width: "45%" }}></div>
                  <div className="skeleton-bar" style={{ width: "20%" }}></div>
                </div>
              ) : coverLetter ? (
                <>
                  <div className="output-toolbar" style={{ display: "flex", gap: "0.75rem" }}>
                    <button onClick={copyToClipboard} className="btn-copy">
                      {copied ? "Copied!" : "Copy to Clipboard"}
                    </button>
                    <button onClick={downloadPdf} className="btn-copy" style={{ borderColor: "var(--primary)", color: "var(--primary)" }}>
                      Download PDF
                    </button>
                  </div>
                  {isSimulated && (
                    <div style={{
                      backgroundColor: "rgba(245, 158, 11, 0.08)",
                      border: "1px solid rgba(245, 158, 11, 0.2)",
                      borderRadius: "6px",
                      padding: "0.6rem 0.85rem",
                      color: "#d97706",
                      fontSize: "0.8rem",
                      fontWeight: "500",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem"
                    }}>
                      <span>⚠️</span>
                      <span>API key rate limit (429) or service overload (503) encountered. Displaying simulated backup template instead.</span>
                    </div>
                  )}
                  <div className="letter-sheet">
                    {parseMarkdownToElements(coverLetter)}
                  </div>
                </>
              ) : (
                <div className="empty-placeholder">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <line x1="10" y1="9" x2="8" y2="9" />
                  </svg>
                  <p>Provide your details on the left and click Generate to see your cover letter draft here.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer>
        <p>© 2026 CoverLetter Now. All rights reserved. Powered by advanced SaaS AI technology.</p>
      </footer>
    </div>
  );
}

export default App;