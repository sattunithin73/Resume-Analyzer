# Resume Analyzer - Complete Project

A full-stack Django application for analyzing resumes using AI (GPT-4o), extracting key information, and providing ATS scores with actionable feedback.

## Features

- 📤 **Drag-and-Drop Upload**: Easy PDF resume upload with visual feedback
- 🤖 **AI-Powered Analysis**: GPT-4o integration for intelligent resume review
- 📊 **ATS Score**: Get an overall ATS (Applicant Tracking System) score (0-100)
- 📈 **Detailed Breakdown**: Section scores for Experience, Skills, Education, and Formatting
- ✨ **Smart Insights**: 
  - Strengths identification
  - Weaknesses detection
  - Missing keywords
  - Actionable suggestions
- 🚀 **Async Processing**: Celery + Redis for background task processing
- 🔄 **Real-time Status**: Live polling updates during analysis
- 📱 **Responsive Design**: Bootstrap 5 UI that works on all devices
- 🔐 **Secure**: JWT authentication ready, CORS configured
- 📚 **REST API**: Full-featured API for programmatic access

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Backend | Django 5.0 + Django REST Framework 3.15 |
| Database | PostgreSQL with psycopg2 |
| AI | OpenAI GPT-4o via openai==1.30 |
| PDF Processing | pdfplumber 0.11 |
| Task Queue | Celery 5.4 + Redis 5.0 |
| Frontend | Django Templates + Bootstrap 5 |
| Auth | JWT (djangorestframework-simplejwt) |

## Architecture

```
┌─────────────────┐
│   Web Browser   │
└────────┬────────┘
         │ HTTP
         ↓
┌─────────────────────────────────┐
│   Django Application            │
│  ├─ API Views (DRF)            │
│  ├─ Template Views (HTML)       │
│  └─ Admin Panel                │
└────────────┬────────────────────┘
             │
        ┌────┴─────┬──────────┐
        ↓          ↓          ↓
    ┌────────┐ ┌─────────┐ ┌──────┐
    │  PostgreSQL │ │  Redis  │ │ File  │
    │  Database   │ │ (Cache)  │ │Storage│
    └────────┘ └─────────┘ └──────┘
        ↑
    ┌─────────────────┐
    │ Celery Worker   │
    ├─ PDF Extract   │
    ├─ GPT Analysis  │
    └─ Store Result  │
        ↓
    OpenAI API (GPT-4o)
```

## Quick Start

### Prerequisites
- Python 3.10+
- PostgreSQL 12+
- Redis 6+
- OpenAI API key

### Installation

1. **Clone the repository**
   ```bash
   cd "Resume Analyzer"
   ```

2. **Create virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment**
   ```bash
   # Edit .env with your settings
   DEBUG=True
   DB_NAME=resume_analyzer_db
   DB_USER=postgres
   DB_PASSWORD=your_password
   OPENAI_API_KEY=sk-your-key-here
   REDIS_URL=redis://localhost:6379/0
   ```

5. **Setup database**
   ```bash
   python manage.py migrate
   python manage.py createsuperuser
   ```

6. **Run development server**
   ```bash
   # Terminal 1
   python manage.py runserver
   
   # Terminal 2
   celery -A core worker -l info
   
   # Terminal 3 (ensure Redis is running)
   redis-server
   ```

7. **Access application**
   - Web: http://localhost:8000
   - Admin: http://localhost:8000/admin

## Usage

### Web Interface

1. Visit http://localhost:8000
2. Drag and drop or click to upload a PDF resume
3. (Optional) Paste job description for role-specific analysis
4. Click "Analyze Resume"
5. Wait for analysis to complete (real-time progress shown)
6. View detailed results with ATS score and insights

### API Usage

**Upload Resume**
```bash
curl -X POST http://localhost:8000/api/resumes/upload/ \
  -F "pdf_file=@resume.pdf" \
  -F "job_description=Software Engineer job description"

# Response:
# {
#   "id": "550e8400-e29b-41d4-a716-446655440000",
#   "status": "pending",
#   "message": "Resume uploaded. Analysis started."
# }
```

**Get Analysis Result**
```bash
curl http://localhost:8000/api/resumes/550e8400-e29b-41d4-a716-446655440000/result/

# Response:
# {
#   "id": "550e8400-e29b-41d4-a716-446655440000",
#   "status": "completed",
#   "analysis_result": {
#     "ats_score": 85,
#     "summary": "...",
#     "strengths": [...],
#     "weaknesses": [...],
#     "missing_keywords": [...],
#     "suggestions": [...],
#     "section_scores": {...}
#   }
# }
```

**List All Resumes**
```bash
curl http://localhost:8000/api/resumes/
```

**Delete Resume**
```bash
curl -X DELETE http://localhost:8000/api/resumes/550e8400-e29b-41d4-a716-446655440000/
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Upload page |
| GET | `/loading/<id>/` | Loading page |
| GET | `/results/<id>/` | Results page |
| POST | `/api/resumes/upload/` | Upload resume |
| GET | `/api/resumes/` | List resumes |
| GET | `/api/resumes/<id>/result/` | Get analysis result |
| DELETE | `/api/resumes/<id>/` | Delete resume |

## Project Structure

```
resume_analyzer/
├── core/                           # Django configuration
│   ├── __init__.py
│   ├── settings.py                 # Main settings
│   ├── urls.py                     # URL routing
│   ├── celery.py                   # Celery config
│   └── wsgi.py                     # WSGI application
│
├── resumes/                        # Main application
│   ├── migrations/                 # Database migrations
│   ├── services/                   # Business logic
│   │   ├── pdf_extractor.py       # PDF text extraction
│   │   └── gpt_service.py         # GPT-4o analysis
│   ├── __init__.py
│   ├── admin.py                    # Admin configuration
│   ├── apps.py                     # App configuration
│   ├── models.py                   # Database models
│   ├── serializers.py              # DRF serializers
│   ├── signals.py                  # Django signals
│   ├── tasks.py                    # Celery tasks
│   ├── tests.py                    # Unit tests
│   ├── urls.py                     # App URL routing
│   └── views.py                    # API and template views
│
├── templates/                      # HTML templates
│   ├── base.html                   # Base template
│   ├── upload.html                 # Upload page
│   ├── loading.html                # Loading page
│   └── results.html                # Results page
│
├── media/                          # Uploaded files (gitignored)
├── staticfiles/                    # Collected static files
├── manage.py                       # Django management
├── requirements.txt                # Python dependencies
├── .env                            # Environment variables (gitignored)
├── .gitignore                      # Git ignore rules
├── README.md                       # This file
└── DEPLOYMENT.md                   # Production deployment guide
```

## Models

### Resume
```python
- id: UUID (primary key)
- pdf_file: FileField (upload_to='resumes/')
- original_filename: CharField(255)
- extracted_text: TextField
- job_description: TextField (optional)
- status: CharField(choices: pending/processing/completed/failed)
- created_at: DateTimeField (auto_now_add)
- updated_at: DateTimeField (auto_now)
```

### AnalysisResult
```python
- id: UUID (primary key)
- resume: OneToOneField → Resume (CASCADE)
- ats_score: IntegerField (0-100)
- summary: TextField
- strengths: JSONField (list)
- weaknesses: JSONField (list)
- missing_keywords: JSONField (list)
- suggestions: JSONField (list)
- section_scores: JSONField (dict)
- created_at: DateTimeField (auto_now_add)
```

## Configuration

### Environment Variables (.env)

```env
# Django
SECRET_KEY=your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Database
DB_NAME=resume_analyzer_db
DB_USER=postgres
DB_PASSWORD=your-db-password
DB_HOST=localhost
DB_PORT=5432

# AI
OPENAI_API_KEY=sk-your-openai-api-key

# Cache & Tasks
REDIS_URL=redis://localhost:6379/0
```

## ATS Score Calculation

The AI analyzes resumes across multiple dimensions:

- **Experience** (25%): Relevance and depth of work history
- **Skills** (25%): Technical and soft skills alignment
- **Education** (20%): Degrees and certifications
- **Formatting** (20%): Structure, clarity, readability
- **Keywords** (10%): Presence of industry keywords

**Score Ranges:**
- 0-50: Needs improvement
- 50-74: Good, with room for enhancement
- 75-100: Excellent, highly ATS-friendly

## Performance

- Average analysis time: 10-30 seconds
- Supports PDFs up to 10MB
- Asynchronous processing via Celery
- PostgreSQL indexing for fast queries
- Redis caching support

## Testing

```bash
# Run all tests
python manage.py test

# Run specific test class
python manage.py test resumes.tests.ResumeUploadTestCase

# With coverage
coverage run --source='.' manage.py test
coverage report
```

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for complete production setup including:
- Gunicorn WSGI server
- Nginx reverse proxy
- SSL/TLS configuration
- PostgreSQL optimization
- Celery systemd service
- Monitoring and backups

## Security

✅ CSRF protection
✅ XSS prevention
✅ SQL injection protection (ORM)
✅ CORS configured
✅ Environment secrets management
✅ File upload validation
✅ API rate limiting ready
✅ Authentication framework ready

## Troubleshooting

### Celery tasks not processing
```bash
# Check Redis connection
redis-cli ping

# Check Celery worker
ps aux | grep celery

# Monitor Celery
celery -A core events
```

### PDF extraction fails
- Verify PDF is not corrupted
- Check file permissions
- Ensure pdfplumber is installed

### GPT API errors
- Verify OPENAI_API_KEY in .env
- Check API quota at platform.openai.com
- Ensure gpt-4o model access

### Database connection error
- Verify PostgreSQL is running
- Check credentials in .env
- Test connection: `psql -U postgres -d resume_analyzer_db`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

This project is open source and available under the MIT License.

## Support

For issues, questions, or contributions:
- 📧 Email: support@resumeanalyzer.com
- 🐛 Issues: GitHub Issues
- 💬 Discussions: GitHub Discussions

## Roadmap

- [ ] Resume comparison (multiple resumes)
- [ ] Interview preparation module
- [ ] Resume templates library
- [ ] Cover letter generation
- [ ] Job matching algorithm
- [ ] Subscription tiers
- [ ] Mobile app
- [ ] LinkedIn integration
- [ ] Export to multiple formats
- [ ] Batch upload processing

## Changelog

### v1.0.0 (Current)
- ✅ Initial release
- ✅ Basic resume upload and analysis
- ✅ ATS score calculation
- ✅ REST API
- ✅ Admin panel
- ✅ Async processing with Celery

---

**Built with ❤️ using Django, OpenAI, and modern web technologies.**
