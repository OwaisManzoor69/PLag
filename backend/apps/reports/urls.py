from django.urls import path
from .views import (
    ReportListCreateView,
    ReportDetailView,
    GetAnalysisResultView,
    SimilarSourcesView,
    DownloadReportView,
    FormattingTemplateListCreateView,
    FormattingTemplateDetailView,
    ActiveTemplateView,
    AdminReportListView
)

urlpatterns = [
    path('reports/', ReportListCreateView.as_view(), name='report_list_create'),
    path('reports/<int:pk>/', ReportDetailView.as_view(), name='report_detail'),
    path('reports/<int:report_id>/analysis/', GetAnalysisResultView.as_view(), name='analysis_result'),
    path('reports/<int:report_id>/sources/', SimilarSourcesView.as_view(), name='similar_sources'),
    path('reports/<int:report_id>/download/', DownloadReportView.as_view(), name='download_report'),
    
    # Template Compliance URLs
    path('templates/', FormattingTemplateListCreateView.as_view(), name='templates_list_create'),
    path('templates/<int:pk>/', FormattingTemplateDetailView.as_view(), name='templates_detail'),
    path('templates/active/', ActiveTemplateView.as_view(), name='active_template'),
    path('admin/reports/', AdminReportListView.as_view(), name='admin_reports'),
]

