# Quick Start Guide

## Installation & Setup (5 minutes)

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Configure Environment
Copy and edit `.env`:
```
DEBUG=True
DB_NAME=resume_analyzer_db
DB_USER=postgres
DB_PASSWORD=your_password
OPENAI_API_KEY=sk-...
```

### 3. Setup Database
```bash
# Create PostgreSQL database
createdb resume_analyzer_db

# Run migrations
python manage.py migrate

# Create admin account
python manage.py createsuperuser
```

### 4. Start Services (3 terminals)

**Terminal 1 - Django Server:**
```bash
python manage.py runserver
```

**Terminal 2 - Celery Worker:**
```bash
celery -A core worker -l info
```

**Terminal 3 - Redis (if not running):**
```bash
redis-server
```

### 5. Access Application
- **Web App**: http://localhost:8000
- **Admin**: http://localhost:8000/admin
- **API**: http://localhost:8000/api/resumes/

## Features

✅ Drag-and-drop PDF upload
✅ AI-powered ATS analysis with GPT-4o
✅ Async processing with Celery + Redis
✅ Detailed scoring breakdown
✅ Missing keywords detection
✅ Actionable suggestions
✅ RESTful API
✅ Django admin panel

## File Structure
```
resume_analyzer/
├── core/                    # Django config
│   ├── settings.py
│   ├── urls.py
│   ├── celery.py
│   └── wsgi.py
├── resumes/                 # Main app
│   ├── models.py
│   ├── views.py
│   ├── serializers.py
│   ├── tasks.py
│   ├── admin.py
│   └── services/           # Business logic
│       ├── pdf_extractor.py
│       └── gpt_service.py
├── templates/              # HTML pages
│   ├── base.html
│   ├── upload.html
│   ├── loading.html
│   └── results.html
├── manage.py
├── requirements.txt
├── .env
└── DEPLOYMENT.md
```

## API Quick Reference

### Upload Resume
```bash
curl -X POST http://localhost:8000/api/resumes/upload/ \
  -F "pdf_file=@resume.pdf" \
  -F "job_description=Software Engineer role"
```

### Check Status
```bash
curl http://localhost:8000/api/resumes/{id}/result/
```

### List All
```bash
curl http://localhost:8000/api/resumes/
```

### Delete Resume
```bash
curl -X DELETE http://localhost:8000/api/resumes/{id}/
```

## Troubleshooting

**Celery tasks not running?**
- Check Redis: `redis-cli ping` → should return `PONG`
- Verify Celery worker is running
- Check for errors in Celery terminal

**PDF extraction fails?**
- Ensure PDF is valid and not corrupted
- Check file permissions
- Try a different PDF

**GPT API errors?**
- Verify OPENAI_API_KEY in .env
- Check API credits at platform.openai.com
- Ensure gpt-4o model access

**Database connection error?**
- Check PostgreSQL is running
- Verify DB credentials in .env
- Run: `psql -U postgres -d resume_analyzer_db`

## Next Steps

1. ✅ Complete setup following steps above
2. 📖 Read DEPLOYMENT.md for production setup
3. 🔒 Update .env with real credentials
4. 🚀 Deploy to your hosting platform
5. 📊 Monitor logs and performance

## Support

- Django Docs: https://docs.djangoproject.com/
- API Docs: https://www.django-rest-framework.org/
- OpenAI Docs: https://platform.openai.com/docs/

Enjoy! 🚀
