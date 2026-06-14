from django.urls import path
from .views import (
    ReportListCreateView,
    ReportDetailView,
    GetAnalysisResultView,
    SimilarSourcesView,
    DownloadReportView
)

urlpatterns = [
    path('reports/', ReportListCreateView.as_view(), name='report_list_create'),
    path('reports/<int:pk>/', ReportDetailView.as_view(), name='report_detail'),
    path('reports/<int:report_id>/analysis/', GetAnalysisResultView.as_view(), name='analysis_result'),
    path('reports/<int:report_id>/sources/', SimilarSourcesView.as_view(), name='similar_sources'),
    path('reports/<int:report_id>/download/', DownloadReportView.as_view(), name='download_report'),
]
