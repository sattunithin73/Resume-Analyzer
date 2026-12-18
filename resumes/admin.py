from django.contrib import admin
from resumes.models import Resume, AnalysisResult


@admin.register(Resume)
class ResumeAdmin(admin.ModelAdmin):
    list_display = ['id', 'original_filename', 'status', 'created_at']
    list_filter = ['status', 'created_at']
    search_fields = ['original_filename']
    readonly_fields = ['id', 'created_at', 'updated_at']


@admin.register(AnalysisResult)
class AnalysisResultAdmin(admin.ModelAdmin):
    list_display = ['resume', 'ats_score', 'created_at']
    list_filter = ['ats_score', 'created_at']
    search_fields = ['resume__original_filename']
    readonly_fields = ['id', 'created_at']
