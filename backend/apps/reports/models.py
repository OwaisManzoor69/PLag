from django.db import models
from django.contrib.auth.models import User

class CorpusDocument(models.Model):
    """
    Stored reference documents used as a comparison corpus for plagiarism checks.
    """
    title = models.CharField(max_length=255)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

class Report(models.Model):
    """
    User uploaded report files.
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reports')
    file = models.FileField(upload_to='reports/')
    filename = models.CharField(max_length=255)
    raw_text = models.TextField(blank=True, null=True)
    upload_date = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.filename} - {self.user.username}"

class AnalysisResult(models.Model):
    """
    Metrics and structural evaluations resulting from text analysis.
    """
    report = models.OneToOneField(Report, on_delete=models.CASCADE, related_name='analysis_result')
    plagiarism_percentage = models.FloatField()
    ai_percentage = models.FloatField()
    human_percentage = models.FloatField()
    similarity_score = models.FloatField()
    word_count = models.IntegerField(default=0)
    sentence_count = models.IntegerField(default=0)
    page_count = models.IntegerField(default=1)
    
    # Stores sentence-by-sentence analysis lists for visual frontend highlighting
    sentence_analysis = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Result: {self.report.filename} (Plag: {self.plagiarism_percentage}%, AI: {self.ai_percentage}%)"

class MatchedSource(models.Model):
    """
    Matched source listings showing matching percentages and snippets.
    """
    analysis_result = models.ForeignKey(AnalysisResult, on_delete=models.CASCADE, related_name='matched_sources')
    source_name = models.CharField(max_length=255)
    similarity_percentage = models.FloatField()
    matched_content = models.TextField(default='')
    status = models.CharField(max_length=50, default='Low Match')

    def __str__(self):
        return f"{self.source_name} - {self.similarity_percentage}%"

class FormattingTemplate(models.Model):
    """
    Templates uploaded by the admin to define formatting standards.
    """
    title = models.CharField(max_length=255)
    file = models.FileField(upload_to='templates/')
    filename = models.CharField(max_length=255)
    is_active = models.BooleanField(default=True)
    upload_date = models.DateTimeField(auto_now_add=True)
    structure_data = models.JSONField(default=dict, blank=True)

    def save(self, *args, **kwargs):
        if self.is_active:
            # Mark all other templates as inactive
            FormattingTemplate.objects.filter(is_active=True).exclude(pk=self.pk).update(is_active=False)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.title} (Active: {self.is_active})"

class FormattingComplianceResult(models.Model):
    """
    Detailed validation results mapping a report against the active formatting template.
    """
    report = models.OneToOneField(Report, on_delete=models.CASCADE, related_name='compliance_result')
    template = models.ForeignKey(FormattingTemplate, on_delete=models.SET_NULL, null=True, blank=True)
    compliance_percentage = models.FloatField(default=0.0)
    details = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Compliance: {self.report.filename} ({self.compliance_percentage}%)"

