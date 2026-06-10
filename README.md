# 🚀 Resume Analyzer AI

An AI-powered Resume Analyzer built using Django, Django REST Framework, OpenAI GPT-4o, PostgreSQL, Celery, and Redis. The application allows users to upload PDF resumes, extract resume content, analyze ATS compatibility using AI, and receive detailed feedback with actionable suggestions.

---

## ✨ Features

- Upload PDF resumes
- Extract text using pdfplumber
- AI-powered ATS analysis using GPT-4o
- ATS Score generation (0-100)
- Resume strengths and weaknesses analysis
- Missing keyword detection
- Actionable improvement suggestions
- Section-wise scoring
- Job Description matching support
- Asynchronous processing with Celery & Redis
- PostgreSQL database integration
- REST API support
- Responsive Bootstrap 5 UI

---

## 🛠️ Tech Stack

### Backend
- Django 5.0
- Django REST Framework 3.15

### AI Integration
- OpenAI GPT-4o
- OpenAI SDK

### Database
- PostgreSQL
- psycopg2-binary

### Background Tasks
- Celery 5.4
- Redis

### PDF Processing
- pdfplumber

### Frontend
- Django Templates
- Bootstrap 5

### Authentication
- JWT Authentication
- djangorestframework-simplejwt

---

## 📁 Project Structure

```text
resume_analyzer/
├── manage.py
├── .env
├── requirements.txt
├── core/
│   ├── settings.py
│   ├── urls.py
│   ├── celery.py
│   └── wsgi.py
├── resumes/
│   ├── models.py
│   ├── views.py
│   ├── serializers.py
│   ├── urls.py
│   ├── tasks.py
│   ├── admin.py
│   └── services/
│       ├── pdf_extractor.py
│       └── gpt_service.py
└── templates/
    ├── base.html
    ├── upload.html
    ├── loading.html
    └── results.html
```

---

## ⚙️ Installation

### Clone Repository

```bash
git clone https://github.com/your-username/resume-analyzer.git
cd resume-analyzer
```

### Create Virtual Environment

```bash
python -m venv venv
```

### Activate Environment

#### Windows

```bash
venv\Scripts\activate
```

#### Linux/macOS

```bash
source venv/bin/activate
```

### Install Dependencies

```bash
pip install -r requirements.txt
```

---

## 🔑 Environment Variables

Create a `.env` file in the root directory.

```env
SECRET_KEY=your-secret-key
DEBUG=True

DB_NAME=resume_analyzer_db
DB_USER=postgres
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=5432

OPENAI_API_KEY=your-openai-api-key

REDIS_URL=redis://localhost:6379/0
```

---

## 🗄️ Database Setup

Create PostgreSQL database:

```sql
CREATE DATABASE resume_analyzer_db;
```

Run migrations:

```bash
python manage.py makemigrations
python manage.py migrate
```

Create admin user:

```bash
python manage.py createsuperuser
```

---

## 🚀 Running the Application

### Start Django Server

```bash
python manage.py runserver
```

### Start Redis

```bash
redis-server
```

### Start Celery Worker

```bash
celery -A core worker --loglevel=info
```

Application URL:

```text
http://127.0.0.1:8000/
```

---

## 🔄 Application Workflow

1. User uploads a PDF resume.
2. Resume is stored in PostgreSQL.
3. Celery task starts processing.
4. pdfplumber extracts resume text.
5. GPT-4o analyzes the content.
6. ATS score and feedback are generated.
7. Results are stored in PostgreSQL.
8. User views detailed analysis.

---

## 📡 API Endpoints

### Upload Resume

```http
POST /api/resumes/upload/
```

### Get Resume Analysis

```http
GET /api/resumes/<uuid>/result/
```

### List Resumes

```http
GET /api/resumes/
```

### Delete Resume

```http
DELETE /api/resumes/<uuid>/
```

---

## 📊 Analysis Output

The AI generates:

- ATS Score
- Resume Summary
- Strengths
- Weaknesses
- Missing Keywords
- Improvement Suggestions
- Section Scores

### Section Scores

- Experience
- Skills
- Education
- Formatting

---

## 🧩 Core Components

### Resume Model
- PDF File Storage
- Extracted Text
- Job Description
- Processing Status
- Timestamps

### AnalysisResult Model
- ATS Score
- Summary
- Strengths
- Weaknesses
- Missing Keywords
- Suggestions
- Section Scores

---

## 🔮 Future Enhancements

- User Authentication Dashboard
- Resume Version History
- Resume Comparison Tool
- AI Resume Rewriting
- PDF Report Export
- Job Recommendation System
- Skill Gap Analysis

---

## 👨‍💻 Author

**Nithin S**

Python Full Stack Developer

- GitHub: https://github.com/sattunithin
- LinkedIn: https://linkedin.com/in/sattu-nithin-63b00a286

---

## 📜 License

This project is licensed under the MIT License.
