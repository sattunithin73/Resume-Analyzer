from django.urls import path
from . import views

app_name = 'resumes'
urlpatterns = [
    path('', views.home, name='upload_page'),
    path('login/', views.account),
    path('signup/', views.account, {'signup': True}),
    path('logout/', views.signout),
    path('sample/', views.sample),
    path('results/<uuid:resume_id>/', views.home, name='results_page'),
    path('loading/<uuid:resume_id>/', views.home, name='loading_page'),
    path('api/resumes/', views.history, name='list'),
    path('api/resumes/upload/', views.upload, name='upload'),
    path('api/resumes/<uuid:pk>/', views.remove, name='delete'),
    path('api/resumes/<uuid:pk>/result/', views.result, name='result'),
    path('api/resumes/<uuid:pk>/chat/', views.chat),
]
