import secrets
import httpx
from django.conf import settings
from django.contrib.auth import login, logout
from django.contrib.auth.forms import AuthenticationForm, UserCreationForm
from django.core.cache import cache
from django.shortcuts import get_object_or_404, redirect, render
from rest_framework.authentication import SessionAuthentication
from django.views.decorators.http import require_POST
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import Resume, AnalysisResult
from .serializers import ResumeUploadSerializer, ResumeListSerializer, ResumeDetailSerializer
from .services.coach import analyze_resume, reply
from .tasks import analyze_resume_task


def scope(request):
    if request.user.is_authenticated:
        return {'owner': request.user}
    return {'owner': None, 'guest': request.session.setdefault('guest', secrets.token_hex(24))}


def mine(request):
    return Resume.objects.filter(**scope(request)).select_related('analysis_result')


def home(request, resume_id=None):
    items = mine(request)
    item = get_object_or_404(items, pk=resume_id) if resume_id else None
    report = None
    if item and item.status == 'completed':
        result = item.analysis_result
        report = dict(name=item.original_filename, score=result.ats_score,
                      summary=result.summary, scores=result.section_scores,
                      missing=result.missing_keywords, fixes=result.suggestions,
                      strengths=result.strengths)
    return render(request, 'upload.html', dict(items=items, current=item, report=report,
                  configured=settings.COACH_TOKEN_FILE.exists()))


def account(request, signup=False):
    data = request.POST if request.method == 'POST' else None
    form = UserCreationForm(data) if signup else AuthenticationForm(request, data=data)
    if data is not None and form.is_valid():
        guest = request.session.pop('guest', None)
        user = form.save() if signup else form.get_user()
        login(request, user)
        if guest:
            Resume.objects.filter(owner=None, guest=guest).update(owner=user, guest='')
        return redirect('/')
    return render(request, 'account.html', {'form': form, 'signup': signup})


@require_POST
def signout(request):
    logout(request)
    return redirect('/')


@require_POST
def sample(request):
    text = """Maya Rao | maya@example.org | +91 9000000000
Education
BSc Computer Science
Skills
Python Django PostgreSQL Git REST
Experience
Built a Django dashboard for 500 users and reduced report generation time by 30%.
Projects
Designed a REST API for a campus library."""
    job = 'Python Django PostgreSQL REST Docker Redis'
    item = Resume.objects.create(**scope(request), original_filename='Maya Rao · Sample',
                                 extracted_text=text, job_description=job, status='completed')
    AnalysisResult.objects.create(resume=item, **analyze_resume(text, job))
    return redirect(f'/results/{item.pk}/')


@api_view(['GET'])
@permission_classes([AllowAny])
def history(request):
    return Response(ResumeListSerializer(mine(request), many=True).data)



@api_view(['POST'])
@permission_classes([AllowAny])
def upload(request):
    SessionAuthentication().enforce_csrf(request)
    form = ResumeUploadSerializer(data=request.data)
    form.is_valid(raise_exception=True)
    pdf = form.validated_data['pdf_file']
    if pdf.read(5) != b'%PDF-' or len(form.validated_data.get('job_description', '')) > 12000:
        return Response({'error':'Check your PDF and limit the job description to 12,000 characters.'}, status=400)
    pdf.seek(0)
    item = form.save(**scope(request))
    if settings.USE_QUEUE:
        try:
            analyze_resume_task.delay(str(item.pk))
        except Exception:
            item.status = 'failed'
            item.save(update_fields=['status'])
    else:
        analyze_resume_task.run(str(item.pk))
    item.refresh_from_db()
    return Response(ResumeListSerializer(item).data, status=201)


@api_view(['GET'])
@permission_classes([AllowAny])
def result(request, pk):
    return Response(ResumeDetailSerializer(get_object_or_404(mine(request), pk=pk)).data)



@api_view(['DELETE'])
@permission_classes([AllowAny])
def remove(request, pk):
    SessionAuthentication().enforce_csrf(request)
    item = get_object_or_404(mine(request), pk=pk)
    item.pdf_file.delete(save=False)
    item.delete()
    return Response(status=204)



@api_view(['POST'])
@permission_classes([AllowAny])
def chat(request, pk):
    SessionAuthentication().enforce_csrf(request)
    item = get_object_or_404(mine(request), pk=pk, status='completed')
    question = request.data.get('message')
    if not isinstance(question, str) or not 1 <= len(question.strip()) <= 2000 or request.data.get('consent') is not True:
        return Response({'error':'Confirm local processing and enter 1–2,000 characters.'}, status=400)
    key = 'coach:' + str(request.user.pk or request.session['guest'])
    cache.add(key, 0, 60)
    if cache.incr(key) > 10:
        return Response({'error':'Please wait a minute before asking again.', 'retry_after':60}, status=429)
    lock = f'coach-busy:{item.pk}'
    if not cache.add(lock, True, 180):
        return Response({'error':'A response is already being generated.', 'retry_after':5}, status=429)
    try:
        answer = reply(item, question)
        if not answer:
            raise ValueError('Empty response')
        messages = (item.messages + [{'role':'user','content':question},
                                    {'role':'assistant','content':answer}])[-60:]
        if not mine(request).filter(pk=pk).update(messages=messages):
            return Response({'error':'Report no longer exists.'}, status=404)
        return Response({'answer':answer})
    except httpx.TimeoutException:
        return Response({'error':'The local model timed out. Try a shorter question.'}, status=504)
    except (httpx.HTTPError, OSError, ValueError, KeyError, IndexError, TypeError):
        return Response({'error':'Local coach unavailable. Check run-local.ps1 or use the practice guide.'}, status=503)
    finally:
        cache.delete(lock)
