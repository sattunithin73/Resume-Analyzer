import logging
from celery import shared_task
from django.db import transaction
from .models import Resume, AnalysisResult
from .services.pdf_extractor import extract_text_from_pdf
from .services.coach import analyze_resume


@shared_task
def analyze_resume_task(resume_id):
    rows = Resume.objects.filter(pk=resume_id)
    if not rows.filter(status='pending').update(status='processing'):
        return
    try:
        item = rows.get()
        with item.pdf_file.open('rb') as stream:
            text = extract_text_from_pdf(stream)
        report = analyze_resume(text, item.job_description)
        with transaction.atomic():
            if rows.filter(status='processing').update(extracted_text=text, status='completed'):
                AnalysisResult.objects.create(resume=item, **report)
    except Exception as exc:
        rows.update(status='failed')
        logging.warning('Analysis failed: %s', type(exc).__name__)
