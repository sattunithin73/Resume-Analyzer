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
        self.assertContains(response, 'Download resume PDF')
        self.assertContains(response, 'bindResumeEditor();')
        self.assertNotContains(response, 'onclick="print()"')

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

from tempfile import TemporaryDirectory
from unittest.mock import patch
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings


class WorkspaceTests(TestCase):
    def setUp(self):
        self.client.post('/sample/')
        self.item = Resume.objects.get()
        self.url = f'/api/resumes/{self.item.pk}/'

    def test_guest_isolation(self):
        other = Client()
        self.assertEqual(other.get('/api/resumes/').json(), [])
        self.assertEqual(other.get(self.url + 'result/').status_code, 404)
        self.assertEqual(other.delete(self.url).status_code, 404)
        self.assertEqual(other.post(self.url + 'chat/').status_code, 404)
        self.assertEqual(self.client.delete(self.url).status_code, 204)

    def test_csrf(self):
        self.assertEqual(Client(enforce_csrf_checks=True).post('/api/resumes/upload/').status_code, 403)

    def test_signup_and_history(self):
        password = uuid.uuid4().hex
        self.client.post('/signup/', dict(username='tester', password1=password, password2=password))
        self.item.refresh_from_db()
        self.assertEqual(self.item.owner.username, 'tester')
        self.client.post('/logout/')
        self.assertEqual(self.client.get('/api/resumes/').json(), [])
        self.client.post('/login/', dict(username='tester', password=password))
        self.assertEqual(len(self.client.get('/api/resumes/').json()), 1)

    @patch('resumes.services.coach.httpx.Client')
    def test_context(self, mock):
        import httpx
        from pathlib import Path
        create = mock.return_value.__enter__.return_value.post
        create.return_value = httpx.Response(200, request=httpx.Request('POST','http://localhost'),
            json={'choices':[{'message':{'content':'Try a project.'}}]})
        post = lambda data: self.client.post(self.url+'chat/', data, content_type='application/json')
        self.assertEqual(post({'message':'Hi'}).status_code, 400)
        create.assert_not_called()
        with TemporaryDirectory() as folder:
            token = Path(folder)/'token'
            token.write_text('test-local')
            with self.settings(COACH_TOKEN_FILE=token):
                for question in ['What skills?', 'Why?']:
                    self.assertEqual(post({'message':question, 'consent':True}).status_code, 200)
        self.assertEqual(mock.call_args.kwargs['base_url'], 'http://127.0.0.1:8031/v1/')
        self.assertFalse(mock.call_args.kwargs['trust_env'])
        self.assertFalse(mock.call_args.kwargs['follow_redirects'])
        messages = create.call_args.kwargs['json']['messages']
        self.assertIn('Maya', messages[0]['content'])
        self.assertEqual(messages[-2]['content'], 'Try a project.')

    @override_settings(USE_QUEUE=False)
    def test_pdf(self):
        body = b'BT /F1 12 Tf 40 700 Td (Skills Python Django) Tj ET'
        objects = [b'<< /Type /Catalog /Pages 2 0 R >>',
                   b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
                   b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
                   b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
                   b'<< /Length %d >>\nstream\n'%len(body)+body+b'\nendstream']
        pdf = b'%PDF-1.4\n'
        offsets = []
        for index, obj in enumerate(objects, 1):
            offsets.append(len(pdf))
            pdf += b'%d 0 obj\n'%index + obj + b'\nendobj\n'
        start = len(pdf)
        pdf += b'xref\n0 6\n0000000000 65535 f \n'
        pdf += b''.join(b'%010d 00000 n \n'%offset for offset in offsets)
        pdf += b'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF'%start
        with TemporaryDirectory() as folder, self.settings(MEDIA_ROOT=folder):
            file = SimpleUploadedFile('cv.pdf', pdf, content_type='application/pdf')
            response = self.client.post('/api/resumes/upload/', {'pdf_file':file,'job_description':'Python Docker'})
            self.assertEqual(response.json()['status'], 'completed')
            report = Resume.objects.get(pk=response.json()['id']).analysis_result
            self.assertEqual(report.missing_keywords, ['docker'])

    @patch('resumes.views.reply')
    def test_model_recovery(self, reply):
        import httpx
        reply.side_effect = [httpx.ConnectError('offline'), httpx.ReadTimeout('slow'), 'OK']
        for expected in [503,504,200]:
            result = self.client.post(self.url+'chat/', {'message':'Hi','consent':True},
                                      content_type='application/json')
            self.assertEqual(result.status_code, expected)
        self.item.refresh_from_db()
        self.assertEqual(len(self.item.messages), 2)

    @patch('resumes.views.reply')
    def test_duplicate_submission(self, reply):
        from django.core.cache import cache
        lock = f'coach-busy:{self.item.pk}'
        cache.set(lock, True, 5)
        result = self.client.post(self.url+'chat/', {'message':'Hi','consent':True},
                                  content_type='application/json')
        self.assertEqual(result.status_code,429)
        reply.assert_not_called()
        cache.delete(lock)

    def test_sample_and_history(self):
        data = self.client.get(self.url+'result/').json()['analysis_result']
        self.assertEqual(data['ats_score'], 83)
        self.assertEqual(data['missing_keywords'], ['docker','redis'])
        self.client.post('/sample/')
        self.assertEqual(len(self.client.get('/api/resumes/').json()), 2)
        self.assertContains(self.client.get(f'/results/{self.item.pk}/'), 'Local practice guide')

    def test_report_download(self):
        url = f'/results/{self.item.pk}/'
        response = self.client.get(url)
        self.assertContains(response, 'Download report PDF')
        self.assertNotContains(response, 'onclick="print()"')
        self.assertEqual(response.context['report']['score'], 83)
        self.assertNotIn('messages', response.context['report'])
        self.assertNotIn('extracted_text', response.context['report'])
        self.assertEqual(Client().get(url).status_code, 404)

    @override_settings(USE_QUEUE=False)
    def test_invalid_upload(self):
        with TemporaryDirectory() as folder, self.settings(MEDIA_ROOT=folder):
            for content, status in [(b'fake',400),(b'%PDF-broken',201)]:
                file = SimpleUploadedFile('cv.pdf', content, content_type='application/pdf')
                result = self.client.post('/api/resumes/upload/', {'pdf_file':file})
                self.assertEqual(result.status_code, status)
            self.assertEqual(result.json()['status'], 'failed')
