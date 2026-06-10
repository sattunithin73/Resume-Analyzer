from django.urls import path
from resumes.views import (
    ResumeUploadView,
    ResumeListView,
    ResumeResultView,
    ResumeDeleteView,
    UploadPageView,
    LoadingPageView,
    ResultsPageView
)

app_name = 'resumes'

urlpatterns = [
    # API Endpoints
    path('api/resumes/upload/', ResumeUploadView.as_view(), name='upload'),
    path('api/resumes/', ResumeListView.as_view(), name='list'),
    path('api/resumes/<uuid:pk>/result/', ResumeResultView.as_view(), name='result'),
    path('api/resumes/<uuid:pk>/', ResumeDeleteView.as_view(), name='delete'),
    
    # Template Views
    path('', UploadPageView.as_view(), name='upload_page'),
    path('loading/<uuid:resume_id>/', LoadingPageView.as_view(), name='loading_page'),
    path('results/<uuid:resume_id>/', ResultsPageView.as_view(), name='results_page'),
]
