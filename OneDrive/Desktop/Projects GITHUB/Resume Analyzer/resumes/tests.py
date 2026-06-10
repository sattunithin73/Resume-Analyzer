from django.test import TestCase, Client
from django.contrib.auth.models import User
from resumes.models import Resume, AnalysisResult
import uuid


class ResumeUploadTestCase(TestCase):
    def setUp(self):
        self.client = Client()

    def test_upload_page_loads(self):
        response = self.client.get('/')
        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'upload.html')

    def test_api_list_resumes_empty(self):
        response = self.client.get('/api/resumes/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 0)


class ResumeModelTestCase(TestCase):
    def setUp(self):
        self.resume = Resume.objects.create(
            original_filename='test.pdf',
            status='pending'
        )

    def test_resume_creation(self):
        self.assertTrue(Resume.objects.filter(original_filename='test.pdf').exists())
        self.assertEqual(self.resume.status, 'pending')

    def test_resume_status_update(self):
        self.resume.status = 'completed'
        self.resume.save()
        refreshed = Resume.objects.get(id=self.resume.id)
        self.assertEqual(refreshed.status, 'completed')


class AnalysisResultTestCase(TestCase):
    def setUp(self):
        self.resume = Resume.objects.create(
            original_filename='test.pdf',
            status='completed'
        )
        self.analysis = AnalysisResult.objects.create(
            resume=self.resume,
            ats_score=85,
            summary='Test summary',
            strengths=['Strength 1'],
            weaknesses=['Weakness 1'],
            missing_keywords=['Keyword1'],
            suggestions=['Suggestion 1'],
            section_scores={
                'experience': 90,
                'skills': 85,
                'education': 80,
                'formatting': 75
            }
        )

    def test_analysis_creation(self):
        self.assertTrue(AnalysisResult.objects.filter(ats_score=85).exists())
        self.assertEqual(self.analysis.ats_score, 85)

    def test_analysis_relationship(self):
        self.assertEqual(self.analysis.resume, self.resume)
