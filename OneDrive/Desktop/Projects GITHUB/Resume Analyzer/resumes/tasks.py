from celery import shared_task
from django.core.files.storage import default_storage
from resumes.models import Resume, AnalysisResult
from resumes.services.pdf_extractor import extract_text_from_pdf
from resumes.services.gpt_service import analyze_resume


@shared_task(bind=True)
def analyze_resume_task(self, resume_id: str):
    """
    Celery task to analyze resume asynchronously.
    
    Args:
        resume_id (str): UUID of the Resume object
        
    Raises:
        Exception: Re-raises exceptions after setting status to FAILED
    """
    try:
        resume = Resume.objects.get(id=resume_id)
        
        # Update status to PROCESSING
        resume.status = 'processing'
        resume.save()
        
        # Extract text from PDF
        pdf_file = resume.pdf_file.open('rb')
        try:
            extracted_text = extract_text_from_pdf(pdf_file)
        finally:
            pdf_file.close()
        
        # Save extracted text
        resume.extracted_text = extracted_text
        resume.save()
        
        # Analyze resume with GPT-4o
        analysis_data = analyze_resume(
            extracted_text=extracted_text,
            job_description=resume.job_description
        )
        
        # Create AnalysisResult
        AnalysisResult.objects.create(
            resume=resume,
            ats_score=analysis_data['ats_score'],
            summary=analysis_data['summary'],
            strengths=analysis_data['strengths'],
            weaknesses=analysis_data['weaknesses'],
            missing_keywords=analysis_data['missing_keywords'],
            suggestions=analysis_data['suggestions'],
            section_scores=analysis_data['section_scores']
        )
        
        # Update status to COMPLETED
        resume.status = 'completed'
        resume.save()
        
    except Resume.DoesNotExist:
        raise Exception(f"Resume with id {resume_id} not found")
    except Exception as e:
        try:
            resume = Resume.objects.get(id=resume_id)
            resume.status = 'failed'
            resume.save()
        except Resume.DoesNotExist:
            pass
        raise e
