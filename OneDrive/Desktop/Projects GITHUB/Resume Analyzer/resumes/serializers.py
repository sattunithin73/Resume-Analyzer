from rest_framework import serializers
from resumes.models import Resume, AnalysisResult


class AnalysisResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnalysisResult
        fields = [
            'id',
            'ats_score',
            'summary',
            'strengths',
            'weaknesses',
            'missing_keywords',
            'suggestions',
            'section_scores',
            'created_at'
        ]


class ResumeUploadSerializer(serializers.ModelSerializer):
    pdf_file = serializers.FileField(write_only=True)
    job_description = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = Resume
        fields = ['pdf_file', 'job_description']

    def validate_pdf_file(self, value):
        """Validate that uploaded file is a PDF"""
        # Check file extension
        if not value.name.lower().endswith('.pdf'):
            raise serializers.ValidationError("Only PDF files are allowed.")
        
        # Check MIME type
        if value.content_type not in ['application/pdf', 'application/x-pdf']:
            raise serializers.ValidationError("File must be a valid PDF.")
        
        # Check file size (max 10MB)
        if value.size > 10 * 1024 * 1024:
            raise serializers.ValidationError("File size must not exceed 10MB.")
        
        return value

    def create(self, validated_data):
        pdf_file = validated_data.pop('pdf_file')
        job_description = validated_data.get('job_description', '')
        
        resume = Resume.objects.create(
            pdf_file=pdf_file,
            original_filename=pdf_file.name,
            job_description=job_description,
            **validated_data
        )
        return resume


class ResumeListSerializer(serializers.ModelSerializer):
    ats_score = serializers.SerializerMethodField()

    class Meta:
        model = Resume
        fields = [
            'id',
            'original_filename',
            'status',
            'ats_score',
            'created_at'
        ]

    def get_ats_score(self, obj):
        """Return ats_score if analysis is completed"""
        try:
            return obj.analysis_result.ats_score
        except AnalysisResult.DoesNotExist:
            return None


class ResumeDetailSerializer(serializers.ModelSerializer):
    analysis_result = AnalysisResultSerializer(read_only=True)

    class Meta:
        model = Resume
        fields = [
            'id',
            'original_filename',
            'status',
            'created_at',
            'updated_at',
            'analysis_result'
        ]
