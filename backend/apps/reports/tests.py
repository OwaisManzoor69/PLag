from django.test import TestCase
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from .models import FormattingTemplate, FormattingComplianceResult, Report
from apps.analyzer.services.compliance_engine import TemplateComplianceEngine

class ComplianceEngineTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="test_student", email="test@student.com", password="password123")
        
        # Define mock template configuration
        self.template_structure = {
            "formatting": {
                "font_family": "Times New Roman",
                "font_size": 12.0,
                "alignment": "Justified",
                "line_spacing": 1.5,
                "margins": {"top": 1.0, "bottom": 1.0, "left": 1.0, "right": 1.0},
                "page_numbering": True
            },
            "structure": {
                "cover_page": True,
                "abstract": True,
                "acknowledgement": True,
                "table_of_contents": True,
                "list_of_figures": False,
                "list_of_tables": False,
                "chapters": ["Introduction", "Methodology", "Conclusion"],
                "references": True
            },
            "headings": [
                {"text": "Abstract", "style": "Heading"},
                {"text": "Introduction", "style": "Heading"},
                {"text": "Methodology", "style": "Heading"},
                {"text": "Conclusion", "style": "Heading"},
                {"text": "References", "style": "Heading"}
            ]
        }
        
        self.template = FormattingTemplate.objects.create(
            title="Standard Thesis layout",
            filename="thesis_template.docx",
            is_active=True,
            structure_data=self.template_structure
        )

    def test_compliance_engine_analysis_text(self):
        # Test standard text document compliance parsing
        text_content = (
            "UNIVERSITY THESIS REPORT\n"
            "Submitted by Jane Doe on 2026-06-15\n"
            "ABSTRACT\n"
            "This is the abstract text of the thesis.\n"
            "ACKNOWLEDGEMENTS\n"
            "Thank you everyone.\n"
            "TABLE OF CONTENTS\n"
            "1. Introduction.......................1\n"
            "2. Methodology........................5\n"
            "3. Conclusion.........................10\n"
            "INTRODUCTION\n"
            "Welcome to chapter one of the report.\n"
            "METHODOLOGY\n"
            "Here is the experimental setup.\n"
            "CONCLUSION\n"
            "Concluding remarks.\n"
            "REFERENCES\n"
            "1. Smith et al. (2020) Academic Press.\n"
        )
        
        # Test raw text info extraction
        text_file = SimpleUploadedFile("student_report.txt", text_content.encode('utf-8'), content_type="text/plain")
        info = TemplateComplianceEngine.extract_document_info(text_file, "student_report.txt")
        
        self.assertTrue(info["structure"]["cover_page"])
        self.assertTrue(info["structure"]["abstract"])
        self.assertTrue(info["structure"]["acknowledgement"])
        self.assertTrue(info["structure"]["table_of_contents"])
        self.assertTrue(info["structure"]["references"])
        
        # Test report compliance matching
        text_file.seek(0)
        analysis_res = TemplateComplianceEngine.analyze_report(text_file, "student_report.txt", self.template_structure)
        
        # Assert structure keys are generated
        self.assertIn("compliance_percentage", analysis_res)
        self.assertIn("structure", analysis_res["details"])
        self.assertIn("formatting", analysis_res["details"])
        
        # Check that it computes a numerical score
        self.assertGreaterEqual(analysis_res["compliance_percentage"], 0)
        self.assertLessEqual(analysis_res["compliance_percentage"], 100)
