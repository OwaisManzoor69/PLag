from rest_framework import serializers
from .models import Report, AnalysisResult, MatchedSource, CorpusDocument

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

class ReportSerializer(serializers.ModelSerializer):
    analysis_result = AnalysisResultSerializer(read_only=True)
    user_name = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = Report
        fields = ('id', 'filename', 'file', 'upload_date', 'user_name', 'analysis_result')
        read_only_fields = ('filename', 'upload_date')
