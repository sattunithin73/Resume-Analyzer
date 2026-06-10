# Resume Analyzer - Deployment Guide

## Prerequisites
- Python 3.10+
- PostgreSQL 12+
- Redis 6+
- Git

## Local Development Setup

### 1. Clone and Navigate to Project
```bash
cd "Resume Analyzer"
```

### 2. Create Virtual Environment
```bash
python -m venv venv

# On Windows
venv\Scripts\activate

# On macOS/Linux
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables
Update `.env` with your credentials:
```
SECRET_KEY=your-secure-random-key-here
DEBUG=True
DB_NAME=resume_analyzer_db
DB_USER=postgres
DB_PASSWORD=your-postgres-password
DB_HOST=localhost
DB_PORT=5432
OPENAI_API_KEY=your-openai-api-key-here
REDIS_URL=redis://localhost:6379/0
```

### 5. Setup PostgreSQL Database
```bash
# Create database (run in PostgreSQL CLI)
createdb resume_analyzer_db

# Or in psql:
CREATE DATABASE resume_analyzer_db;
```

### 6. Setup Redis
```bash
# On Windows (if Redis is installed)
redis-server

# On macOS (with Homebrew)
brew services start redis

# On Linux
sudo systemctl start redis-server
```

### 7. Run Migrations
```bash
python manage.py migrate
```

### 8. Create Superuser (Admin Account)
```bash
python manage.py createsuperuser
```

### 9. Start Development Server
```bash
python manage.py runserver
```

Access: http://localhost:8000

### 10. Start Celery Worker (in separate terminal)
```bash
# Activate venv first
celery -A core worker -l info
```

### 11. (Optional) Start Celery Beat for Periodic Tasks
```bash
# Activate venv first
celery -A core beat -l info
```

## Project URLs

- **Web Interface**: http://localhost:8000/
- **Upload Resume**: http://localhost:8000/
- **Admin Panel**: http://localhost:8000/admin/
- **API Documentation**: See URLs below

## API Endpoints

### Upload Resume
```
POST /api/resumes/upload/
Content-Type: multipart/form-data

Body:
- pdf_file (required): PDF file
- job_description (optional): Job description text

Response (202 Accepted):
{
  "id": "uuid-here",
  "status": "pending",
  "message": "Resume uploaded. Analysis started."
}
```

### Get Analysis Result
```
GET /api/resumes/<uuid>/result/

Response (200 OK):
{
  "id": "uuid",
  "original_filename": "resume.pdf",
  "status": "completed",
  "created_at": "2024-01-01T00:00:00Z",
  "analysis_result": {
    "ats_score": 85,
    "summary": "...",
    "strengths": [...],
    "weaknesses": [...],
    "missing_keywords": [...],
    "suggestions": [...],
    "section_scores": {
      "experience": 90,
      "skills": 85,
      "education": 80,
      "formatting": 75
    }
  }
}
```

### List All Resumes
```
GET /api/resumes/

Response (200 OK):
[
  {
    "id": "uuid",
    "original_filename": "resume.pdf",
    "status": "completed",
    "ats_score": 85,
    "created_at": "2024-01-01T00:00:00Z"
  }
]
```

### Delete Resume
```
DELETE /api/resumes/<uuid>/

Response (204 No Content)
```

## Production Deployment

### 1. Update Settings
Update `.env`:
```
DEBUG=False
ALLOWED_HOSTS=your-domain.com,www.your-domain.com
SECRET_KEY=your-very-secure-random-key
```

### 2. Generate New Secret Key
```python
from django.core.management.utils import get_random_secret_key
print(get_random_secret_key())
```

### 3. Collect Static Files
```bash
python manage.py collectstatic --noinput
```

### 4. Setup PostgreSQL for Production
```bash
# Create dedicated user
CREATE USER resume_analyzer WITH PASSWORD 'strong-password';
ALTER ROLE resume_analyzer SET client_encoding TO 'utf8';
ALTER ROLE resume_analyzer SET default_transaction_isolation TO 'read committed';
ALTER ROLE resume_analyzer SET default_transaction_deferrable TO on;
ALTER ROLE resume_analyzer SET timezone TO 'UTC';

# Create database
CREATE DATABASE resume_analyzer_db OWNER resume_analyzer;
```

### 5. Deploy with Gunicorn
```bash
# Install gunicorn
pip install gunicorn

# Run with gunicorn
gunicorn core.wsgi:application --bind 0.0.0.0:8000 --workers 4
```

### 6. Setup Nginx Reverse Proxy
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /static/ {
        alias /path/to/resume-analyzer/staticfiles/;
    }

    location /media/ {
        alias /path/to/resume-analyzer/media/;
    }
}
```

### 7. Setup Systemd Service for Celery
Create `/etc/systemd/system/celery-resumeanalyzer.service`:
```ini
[Unit]
Description=Celery Service for Resume Analyzer
After=network.target

[Service]
Type=forking
User=www-data
Group=www-data
WorkingDirectory=/path/to/resume-analyzer
Environment="PATH=/path/to/resume-analyzer/venv/bin"
ExecStart=/path/to/resume-analyzer/venv/bin/celery -A core worker -l info --logfile=/var/log/celery/resumeanalyzer.log

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable celery-resumeanalyzer
sudo systemctl start celery-resumeanalyzer
```

### 8. Setup SSL with Let's Encrypt
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## Database Backup

```bash
# Backup
pg_dump resume_analyzer_db > backup.sql

# Restore
psql resume_analyzer_db < backup.sql
```

## Troubleshooting

### Redis Connection Error
```bash
# Check Redis is running
redis-cli ping
# Should return: PONG
```

### PostgreSQL Connection Error
```bash
# Test connection
psql -U postgres -h localhost -d resume_analyzer_db
```

### Celery Task Not Running
```bash
# Check if Celery worker is running
ps aux | grep celery

# Check Redis keys
redis-cli keys '*'
```

### GPT API Error
- Verify `OPENAI_API_KEY` in `.env`
- Check API key has sufficient credits at https://platform.openai.com/account/billing/overview
- Ensure `gpt-4o` model is available in your account

### PDF Extraction Issues
- Verify PDF file is valid and not corrupted
- Check file permissions
- Ensure pdfplumber is installed: `pip install pdfplumber`

## Monitoring

Check Django logs:
```bash
# In development
python manage.py runserver --verbosity 3
```

Monitor Celery tasks:
```bash
# In terminal with Celery worker running
# Watch for task execution logs
```

View database:
```bash
psql resume_analyzer_db

# List tables
\dt

# View resumes
SELECT id, original_filename, status FROM resumes_resume;
```

## Performance Optimization

1. **Database Indexing**: Already optimized via Django ORM
2. **Caching**: Add Redis caching for frequently accessed data
3. **PDF Size Limit**: Current limit is 10MB (adjust in serializers.py)
4. **API Rate Limiting**: Consider adding throttling in settings.py:
   ```python
   REST_FRAMEWORK = {
       'DEFAULT_THROTTLE_CLASSES': [
           'rest_framework.throttling.AnonRateThrottle',
           'rest_framework.throttling.UserRateThrottle'
       ],
       'DEFAULT_THROTTLE_RATES': {
           'anon': '100/hour',
           'user': '1000/hour'
       }
   }
   ```

## Security Checklist

- [ ] DEBUG=False in production
- [ ] SECRET_KEY is unique and secure
- [ ] PostgreSQL password is strong
- [ ] OPENAI_API_KEY is not committed to git
- [ ] ALLOWED_HOSTS is configured
- [ ] CORS_ALLOW_ALL_ORIGINS should be False in production
- [ ] HTTPS enabled with SSL certificate
- [ ] Regular backups scheduled
- [ ] Firewall configured to block unauthorized access
- [ ] Rate limiting enabled on API

## Support & Documentation

- Django: https://docs.djangoproject.com/
- DRF: https://www.django-rest-framework.org/
- Celery: https://docs.celeryproject.org/
- OpenAI: https://platform.openai.com/docs/
- pdfplumber: https://github.com/jsvine/pdfplumber
