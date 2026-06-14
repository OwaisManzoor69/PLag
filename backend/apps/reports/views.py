import os
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from django.contrib.auth.models import User

from .models import Report, AnalysisResult, MatchedSource, CorpusDocument
from .serializers import ReportSerializer, AnalysisResultSerializer, MatchedSourceSerializer
from apps.analyzer.services.extractor import TextExtractor
from apps.analyzer.services.plagiarism import PlagiarismAnalyzer
from apps.analyzer.services.ai_detector import AIDetector

class ReportListCreateView(generics.ListCreateAPIView):
    """
    List previous uploads or post a new file. Publicly accessible.
    """
    serializer_class = ReportSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        # Default to the first user (Jane Doe / student) if not logged in
        user = self.request.user if self.request.user.is_authenticated else User.objects.first()
        return Report.objects.filter(user=user).order_by('-upload_date')

    def create(self, request, *args, **kwargs):
        file_obj = request.FILES.get('file')
        if not file_obj:
            return Response({"error": "No file uploaded"}, status=status.HTTP_400_BAD_REQUEST)

        # 10MB size limit
        if file_obj.size > 10 * 1024 * 1024:
            return Response({"error": "File size exceeds 10MB limit"}, status=status.HTTP_400_BAD_REQUEST)

        filename = file_obj.name
        
        # Get target user (default to seeded student)
        target_user = request.user if request.user.is_authenticated else User.objects.first()
        
        # 1. Save Report model instance
        report = Report.objects.create(
            user=target_user,
            file=file_obj,
            filename=filename
        )

        try:
            # 2. Extract text from file format
            text = TextExtractor.extract_text(report.file, filename)
            report.raw_text = text
            report.save()

            if not text.strip():
                report.delete()
                return Response({"error": "No readable text found in the file"}, status=status.HTTP_400_BAD_REQUEST)

            # 3. Pull reference corpus documents
            corpus_docs = list(CorpusDocument.objects.all().values('id', 'title', 'content'))
            
            # 4. Compute Plagiarism & Cosine similarities
            plag_result = PlagiarismAnalyzer.analyze(text, corpus_docs)

            # 5. Compute AI probabilities
            ai_result = AIDetector.analyze(text)

            # 6. Merge sentence highlights
            combined_sentences = plag_result['sentence_analysis']
            ai_sentence_flags = ai_result['ai_sentences']
            
            for i, sent in enumerate(combined_sentences):
                if i < len(ai_sentence_flags):
                    sent['is_ai'] = ai_sentence_flags[i]

            # 7. Write AnalysisResult to database
            analysis = AnalysisResult.objects.create(
                report=report,
                plagiarism_percentage=plag_result['plagiarism_percentage'],
                ai_percentage=ai_result['ai_percentage'],
                human_percentage=ai_result['human_percentage'],
                similarity_score=plag_result['similarity_score'],
                word_count=plag_result['word_count'],
                sentence_count=plag_result['sentence_count'],
                page_count=plag_result['page_count'],
                sentence_analysis=combined_sentences
            )

            # 8. Create MatchedSource rows for database
            for source in plag_result['matched_sources']:
                MatchedSource.objects.create(
                    analysis_result=analysis,
                    source_name=source['source_name'],
                    similarity_percentage=source['similarity_percentage'],
                    matched_content=source['matched_content'],
                    status=source['status']
                )

            # Return complete Report structure
            response_serializer = ReportSerializer(report)
            return Response(response_serializer.data, status=status.HTTP_201_CREATED)

        except Exception as e:
            report.delete()
            return Response({"error": f"Failed to analyze file: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ReportDetailView(generics.RetrieveDestroyAPIView):
    """
    Get or delete a single report. Publicly accessible.
    """
    serializer_class = ReportSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Report.objects.all()

class GetAnalysisResultView(APIView):
    """
    Retrieve analysis metrics. Publicly accessible.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request, report_id):
        report = get_object_or_404(Report, id=report_id)
        try:
            analysis = report.analysis_result
            serializer = AnalysisResultSerializer(analysis)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except AnalysisResult.DoesNotExist:
            return Response({"error": "Analysis metrics not found for this report"}, status=status.HTTP_404_NOT_FOUND)

class SimilarSourcesView(generics.ListAPIView):
    """
    List similar matched sources. Publicly accessible.
    """
    serializer_class = MatchedSourceSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        report_id = self.kwargs.get('report_id')
        report = get_object_or_404(Report, id=report_id)
        try:
            return report.analysis_result.matched_sources.all().order_by('-similarity_percentage')
        except AnalysisResult.DoesNotExist:
            return MatchedSource.objects.none()

class DownloadReportView(APIView):
    """
    Download report. Publicly accessible.
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request, report_id):
        report = get_object_or_404(Report, id=report_id)
        try:
            analysis = report.analysis_result
        except AnalysisResult.DoesNotExist:
            return Response({"error": "Analysis results not found"}, status=status.HTTP_404_NOT_FOUND)

        # Generate standard text report
        lines = []
        lines.append("=" * 60)
        lines.append("        AI & PLAGIARISM DETECTION SYSTEM ANALYSIS REPORT")
        lines.append("=" * 60)
        lines.append(f"File Name:     {report.filename}")
        lines.append(f"Upload Date:   {report.upload_date.strftime('%Y-%m-%d %H:%M:%S UTC')}")
        lines.append("-" * 60)
        lines.append(f"Plagiarism %:  {analysis.plagiarism_percentage}%")
        lines.append(f"AI Content %:  {analysis.ai_percentage}%")
        lines.append(f"Human Content %: {analysis.human_percentage}%")
        lines.append(f"Similarity Score: {analysis.similarity_score:.4f}")
        lines.append("-" * 60)
        lines.append(f"Word Count:    {analysis.word_count}")
        lines.append(f"Sentence Count: {analysis.sentence_count}")
        lines.append(f"Page Count:    {analysis.page_count}")
        lines.append("=" * 60)
        lines.append("\nSIMILAR SOURCES DETAILS:")
        lines.append("-" * 60)
        
        sources = analysis.matched_sources.all().order_by('-similarity_percentage')
        if sources.exists():
            for idx, src in enumerate(sources, 1):
                lines.append(f"{idx}. Source: {src.source_name}")
                lines.append(f"   Match Percentage: {src.similarity_percentage}%")
                lines.append(f"   Status:           {src.status}")
                lines.append(f"   Snippet:          \"{src.matched_content}\"")
                lines.append("-" * 60)
        else:
            lines.append("No matching database plagiarism sources detected.")
            lines.append("-" * 60)
            
        lines.append("\nEXTRACTED RAW TEXT CONTENT:")
        lines.append("=" * 60)
        lines.append(report.raw_text or "[Empty Document]")
        lines.append("=" * 60)
        
        full_text = "\n".join(lines)
        response = HttpResponse(full_text, content_type='text/plain; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="analysis_report_{report.id}.txt"'
        return response
