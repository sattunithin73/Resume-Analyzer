# ResumeAI | AI-Powered Resume Analyzer

An AI-powered resume analysis platform that helps job seekers evaluate their resumes, identify missing skills, compare job descriptions and receive personalized improvement suggestions.

Built using Python, Django REST Framework, JavaScript and AI-powered coaching, with support for browser-based analysis and a local Django workspace.

**[Live Demo](https://sattunithin73.github.io/Resume-Analyzer/)** |
**[GitHub Repository](https://github.com/sattunithin73/Resume-Analyzer)** |
**[Portfolio](https://nithin-portfolio-gules.vercel.app/)**

---

## Project Overview

ResumeAI helps candidates improve their resumes before applying for jobs by providing structured feedback, keyword analysis and actionable recommendations.

The application combines rule-based resume evaluation with AI-powered coaching to help users understand their strengths and areas for improvement.

The project supports two editions:

- **Browser Edition** – A publicly accessible application that processes resumes directly in the browser.
- **Django Edition** – A backend-powered application with user accounts, persistent reports and local AI inference.

## Key Features

- PDF resume upload and text extraction.
- ATS-style resume scoring.
- Job description matching.
- Missing keyword identification.
- Resume strengths and improvement suggestions.
- Interactive AI-powered resume coaching.
- Interview question practice.
- Resume analysis history and score comparison.
- Classic and Modern resume templates.
- Downloadable PDF analysis reports.
- Resume PDF generation.
- User authentication in the Django edition.
- Privacy-focused browser processing.
- Sample reports for exploring the application.

## Tech Stack

| Category | Technologies |
|----------|--------------|
| Programming Languages | Python, JavaScript |
| Frontend | HTML5, CSS3, JavaScript, Bootstrap 5 |
| Backend | Django 6, Django REST Framework |
| Database | SQLite, PostgreSQL |
| AI & LLM | Qwen2.5-1.5B-Instruct, Cloudflare Workers AI |
| Local AI Inference | llama.cpp |
| PDF Processing | pdfplumber, PDF.js |
| Background Processing | Celery, Redis |
| API Development | REST APIs |
| Version Control | Git, GitHub |
| Deployment | GitHub Pages (Browser Edition) |
| AI Development Assistant | OpenAI Codex |

## System Architecture

```mermaid
flowchart TD
    A[User] --> B[Resume Upload]
    B --> C[PDF Text Extraction]
    C --> D[Resume Analysis Engine]
    E[Job Description] --> D
    D --> F[Score Calculation]
    D --> G[Keyword Matching]
    F --> H[Analysis Dashboard]
    G --> H
    H --> I[AI Resume Coach]
    H --> J[PDF Report]
    H --> K[Analysis History]
```

## How It Works

1. Upload a searchable PDF resume.
2. Optionally enter a job description.
3. Extract and process resume content.
4. Evaluate resume structure, readability and keyword coverage.
5. Generate a resume score and detailed feedback.
6. Review missing keywords and improvement suggestions.
7. Interact with the AI coach for personalized guidance.
8. Download the analysis report or create an updated resume.

## Resume Scoring System

The application evaluates resumes using the following criteria.

| Evaluation Criteria | Description |
|--------------------|-------------|
| Contact Information | Checks essential contact details |
| Structure | Evaluates resume organization and sections |
| Impact | Reviews achievement-oriented content |
| Readability | Evaluates content clarity and presentation |
| Keyword Matching | Compares resume keywords against a job description |

The overall score is calculated by averaging the applicable evaluation criteria.

The scoring system uses English-language heuristics and exact keyword matching. Scores are intended as guidance and do not guarantee results from an employer's ATS.

## AI Integration

### Browser Edition

- Cloudflare Workers AI integration.
- Optional AI-powered resume coaching.
- Built-in guided responses.
- Local fallback when cloud AI is unavailable.
- User-controlled sharing of resume context.

### Django Edition

- Qwen2.5-1.5B-Instruct language model.
- Local inference using llama.cpp.
- Resume-specific conversational assistance.
- Private local model execution.
- No paid API key required for local coaching.

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/sattunithin73/Resume-Analyzer.git
cd Resume-Analyzer
```

### 2. Create a Virtual Environment

Using Windows PowerShell with Python 3.13:

```powershell
py -3.13 -m venv venv
```

### 3. Install Dependencies

```powershell
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

### 4. Configure the Local AI Coach

```powershell
.\setup-coach.ps1
```

This downloads the local AI runtime and approximately 1.12 GB of model weights.

### 5. Start the Application

```powershell
.\run-local.ps1
```

Open the application at:

http://127.0.0.1:8030/

### Run Without Local AI

```powershell
.\venv\Scripts\python.exe manage.py migrate --settings=core.local
.\venv\Scripts\python.exe manage.py runserver 127.0.0.1:8030 --settings=core.local
```

## Browser Edition Setup

With Node.js, npm and Python installed, run:

```bash
npm ci --prefix browser-app --ignore-scripts
python browser-app/build.py
python -m http.server 8080 --bind 127.0.0.1 --directory browser-app/dist
```

Open the application at:

http://127.0.0.1:8080/

## REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/resumes/upload/` | Upload and analyze a resume |
| GET | `/api/resumes/` | Retrieve analysis history |
| GET | `/api/resumes/{id}/result/` | Retrieve analysis results |
| POST | `/api/resumes/{id}/chat/` | Interact with the AI coach |
| DELETE | `/api/resumes/{id}/` | Delete a resume and its report |

API requests use session-based access and CSRF protection for write operations.

## Testing

### Django Tests

```powershell
.\venv\Scripts\python.exe manage.py test --settings=core.local
```

### Browser and Cloud Coach Tests

```bash
node --test browser-app/check.mjs cloud-coach/check.mjs
```

## Privacy and Data Handling

- Browser-based PDF processing happens on the user's device.
- Browser history storage is optional.
- Cloud AI requires user consent before sharing context.
- Users can preview information shared with the cloud AI.
- Local AI coaching runs on the user's machine.
- Users can delete stored resume reports.
- Downloaded analysis reports exclude the full resume, job description and chat transcript.

## Deployment

The browser edition is deployed using GitHub Pages.

**Live Application:** https://sattunithin73.github.io/Resume-Analyzer/

The Django edition supports a production configuration using PostgreSQL, Redis and Celery.

For additional configuration, refer to:

- [Deployment Guide](DEPLOYMENT.md)
- [Cloud Coach Configuration](cloud-coach/README.md)

## Technical Highlights

- Full-stack web application development.
- RESTful API design and integration.
- PDF parsing and text extraction.
- Rule-based resume evaluation.
- Large Language Model integration.
- Local AI model inference.
- Asynchronous task processing configuration.
- Database management.
- Automated testing and debugging.
- AI-assisted software development.

## Development Approach

I developed ResumeAI using Python, Django and JavaScript, with OpenAI Codex as an AI coding assistant during development.

The project demonstrates the integration of traditional software engineering practices with modern AI-assisted development workflows.

## Author

**Sattu Nithin**

Python Full Stack Developer | Software Engineer

- [GitHub](https://github.com/sattunithin73)
- [LinkedIn](https://www.linkedin.com/in/sattu-nithin-63b00a286/)
- [Portfolio](https://nithin-portfolio-gules.vercel.app/)

## License

This project is licensed under the MIT License.

The AI models and inference runtime are distributed under their respective licenses.
