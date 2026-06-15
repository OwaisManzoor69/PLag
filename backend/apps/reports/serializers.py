from rest_framework import serializers
from .models import Report, AnalysisResult, MatchedSource, CorpusDocument, FormattingTemplate, FormattingComplianceResult

class CorpusDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = CorpusDocument
        fields = '__all__'

class MatchedSourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = MatchedSource
        fields = ('id', 'source_name', 'similarity_percentage', 'matched_content', 'status')

class AnalysisResultSerializer(serializers.ModelSerializer):
    matched_sources = MatchedSourceSerializer(many=True, read_only=True)

    class Meta:
        model = AnalysisResult
        fields = (
            'id', 'plagiarism_percentage', 'ai_percentage', 'human_percentage',
            'similarity_score', 'word_count', 'sentence_count', 'page_count',
            'sentence_analysis', 'created_at', 'matched_sources'
        )

class FormattingTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = FormattingTemplate
        fields = ('id', 'title', 'file', 'filename', 'is_active', 'upload_date', 'structure_data')
        read_only_fields = ('filename', 'upload_date', 'structure_data')

class FormattingComplianceResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = FormattingComplianceResult
        fields = ('id', 'compliance_percentage', 'details', 'created_at')

class ReportSerializer(serializers.ModelSerializer):
    analysis_result = AnalysisResultSerializer(read_only=True)
    compliance_result = FormattingComplianceResultSerializer(read_only=True)
    user_name = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = Report
        fields = ('id', 'filename', 'file', 'upload_date', 'user_name', 'analysis_result', 'compliance_result')
        read_only_fields = ('filename', 'upload_date')

