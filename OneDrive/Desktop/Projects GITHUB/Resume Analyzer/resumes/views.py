from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.generics import ListAPIView, DestroyAPIView
from django.shortcuts import get_object_or_404, render
from django.views import View
from resumes.models import Resume, AnalysisResult
from resumes.serializers import (
    ResumeUploadSerializer,
    ResumeListSerializer,
    ResumeDetailSerializer
)
from resumes.tasks import analyze_resume_task


class ResumeUploadView(APIView):
    """Handle resume file upload and trigger analysis"""
    
    def post(self, request):
        serializer = ResumeUploadSerializer(data=request.data)
        if serializer.is_valid():
            resume = serializer.save()
            
            # Trigger async Celery task
            analyze_resume_task.delay(str(resume.id))
            
            return Response(
                {
                    'id': str(resume.id),
                    'status': 'pending',
                    'message': 'Resume uploaded. Analysis started.'
                },
                status=status.HTTP_202_ACCEPTED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ResumeListView(ListAPIView):
    """List all resumes"""
    queryset = Resume.objects.all()
    serializer_class = ResumeListSerializer


class ResumeResultView(APIView):
    """Get resume with analysis result"""
    
    def get(self, request, pk):
        resume = get_object_or_404(Resume, id=pk)
        
        if resume.status == 'pending' or resume.status == 'processing':
            return Response(
                {'status': 'processing'},
                status=status.HTTP_200_OK
            )
        
        if resume.status == 'failed':
            return Response(
                {
                    'status': 'failed',
                    'message': 'Analysis failed. Please try again.'
                },
                status=status.HTTP_200_OK
            )
        
        if resume.status == 'completed':
            serializer = ResumeDetailSerializer(resume)
            return Response(serializer.data, status=status.HTTP_200_OK)
        
        return Response(
            {'error': 'Unknown resume status'},
            status=status.HTTP_400_BAD_REQUEST
        )


class ResumeDeleteView(DestroyAPIView):
    """Delete resume and cascade delete analysis result"""
    queryset = Resume.objects.all()
    
    def destroy(self, request, *args, **kwargs):
        resume = self.get_object()
        
        # Delete the PDF file
        if resume.pdf_file:
            resume.pdf_file.delete()
        
        # Delete the resume (cascade will delete AnalysisResult)
        resume.delete()
        
        return Response(status=status.HTTP_204_NO_CONTENT)


# Template Views for serving HTML pages

class UploadPageView(View):
    """Render upload page"""
    
    def get(self, request):
        return render(request, 'upload.html')


class LoadingPageView(View):
    """Render loading page"""
    
    def get(self, request, resume_id):
        context = {'resume_id': resume_id}
        return render(request, 'loading.html', context)


class ResultsPageView(View):
    """Render results page"""
    
    def get(self, request, resume_id):
        resume = get_object_or_404(Resume, id=resume_id)
        context = {'resume_id': resume_id}
        return render(request, 'results.html', context)
