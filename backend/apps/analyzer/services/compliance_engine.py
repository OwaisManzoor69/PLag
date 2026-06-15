import os
import docx
from pypdf import PdfReader
from collections import Counter

class TemplateComplianceEngine:
    @staticmethod
    def extract_document_info(file_obj, filename):
        """
        Parses a document (DOCX or PDF) to extract text, structure, headings, and formatting metrics.
        """
        ext = os.path.splitext(filename)[1].lower()
        if ext == '.pdf':
            return TemplateComplianceEngine._parse_pdf(file_obj)
        elif ext in ['.docx', '.doc']:
            return TemplateComplianceEngine._parse_docx(file_obj)
        elif ext == '.txt':
            return TemplateComplianceEngine._parse_txt(file_obj)
        else:
            raise ValueError(f"Unsupported file format: {ext}")

    @staticmethod
    def _parse_docx(file_obj):
        try:
            file_obj.seek(0)
        except Exception:
            pass
        doc = docx.Document(file_obj)

        headings = []
        fonts = []
        sizes = []
        alignments = []
        line_spacings = []
        text_lines = []

        for p in doc.paragraphs:
            text = p.text.strip()
            if not text:
                continue

            text_lines.append(text)

            # Determine alignment (0=Left, 1=Center, 2=Right, 3=Justify)
            align = "Left"
            if p.alignment == 1:
                align = "Center"
            elif p.alignment == 2:
                align = "Right"
            elif p.alignment == 3:
                align = "Justified"
            elif p.style and hasattr(p.style, 'paragraph_format') and p.style.paragraph_format.alignment == 1:
                align = "Center"
            elif p.style and hasattr(p.style, 'paragraph_format') and p.style.paragraph_format.alignment == 2:
                align = "Right"
            elif p.style and hasattr(p.style, 'paragraph_format') and p.style.paragraph_format.alignment == 3:
                align = "Justified"
            alignments.append(align)

            # Determine line spacing
            spacing = 1.15
            if p.paragraph_format and p.paragraph_format.line_spacing:
                if isinstance(p.paragraph_format.line_spacing, float):
                    spacing = p.paragraph_format.line_spacing
            elif p.style and hasattr(p.style, 'paragraph_format') and p.style.paragraph_format.line_spacing:
                if isinstance(p.style.paragraph_format.line_spacing, float):
                    spacing = p.style.paragraph_format.line_spacing
            line_spacings.append(spacing)

            # Is it a heading?
            style_name = p.style.name if p.style else ""
            is_heading = False
            if style_name.startswith("Heading"):
                is_heading = True
            elif len(text) < 100 and style_name in ["Title", "Subtitle", "Heading 1", "Heading 2", "Heading 3"]:
                is_heading = True
            elif len(text) < 80 and text.isupper():
                is_heading = True

            if is_heading:
                headings.append({
                    "text": text,
                    "style": style_name
                })

            # Fonts & Sizes
            for run in p.runs:
                if run.text.strip():
                    if run.font.name:
                        fonts.append(run.font.name)
                    elif p.style and p.style.font.name:
                        fonts.append(p.style.font.name)

                    if run.font.size:
                        sizes.append(run.font.size.pt)
                    elif p.style and p.style.font.size:
                        sizes.append(p.style.font.size.pt)

        # Default fallbacks
        if not fonts:
            fonts.append("Calibri")
        if not sizes:
            sizes.append(11.0)
        if not alignments:
            alignments.append("Left")
        if not line_spacings:
            line_spacings.append(1.15)

        dominant_font = Counter(fonts).most_common(1)[0][0]
        dominant_size = Counter(sizes).most_common(1)[0][0]
        dominant_align = Counter(alignments).most_common(1)[0][0]
        dominant_spacing = Counter(line_spacings).most_common(1)[0][0]

        dominant_size = round(float(dominant_size), 1)
        dominant_spacing = round(float(dominant_spacing), 2)

        # Margins extraction
        margins = {"top": 1.0, "bottom": 1.0, "left": 1.0, "right": 1.0}
        if doc.sections:
            sec = doc.sections[0]
            margins = {
                "top": round(sec.top_margin.inches, 2) if sec.top_margin else 1.0,
                "bottom": round(sec.bottom_margin.inches, 2) if sec.bottom_margin else 1.0,
                "left": round(sec.left_margin.inches, 2) if sec.left_margin else 1.0,
                "right": round(sec.right_margin.inches, 2) if sec.right_margin else 1.0
            }

        # Page numbering
        has_page_num = False
        for sec in doc.sections:
            footer = sec.footer
            if footer:
                for footer_p in footer.paragraphs:
                    foot_txt = footer_p.text.lower()
                    if "page" in foot_txt or any(c.isdigit() for c in foot_txt):
                        has_page_num = True
                        break
            if has_page_num:
                break

        full_text = "\n".join(text_lines)
        structure = TemplateComplianceEngine._analyze_structure_text(full_text, text_lines)

        return {
            "text": full_text,
            "headings": headings,
            "structure": structure,
            "formatting": {
                "font_family": dominant_font,
                "font_size": dominant_size,
                "alignment": dominant_align,
                "line_spacing": dominant_spacing,
                "margins": margins,
                "page_numbering": has_page_num
            }
        }

    @staticmethod
    def _parse_pdf(file_obj):
        try:
            file_obj.seek(0)
        except Exception:
            pass
        reader = PdfReader(file_obj)

        text_parts = []
        fonts = []

        for page in reader.pages:
            text = page.extract_text()
            if text:
                text_parts.append(text)

            # Extract font info from resources
            if '/Resources' in page and '/Font' in page['/Resources']:
                fonts_dict = page['/Resources']['/Font']
                for f_key in fonts_dict:
                    f_obj = fonts_dict[f_key]
                    if '/BaseFont' in f_obj:
                        base_font = f_obj['/BaseFont']
                        clean_name = base_font.split('+')[-1].replace('/', '')
                        fonts.append(clean_name)

        full_text = "\n".join(text_parts)
        text_lines = [line.strip() for line in full_text.split('\n') if line.strip()]

        clean_fonts = []
        for f in fonts:
            f_lower = f.lower()
            if "times" in f_lower or "roman" in f_lower:
                clean_fonts.append("Times New Roman")
            elif "arial" in f_lower:
                clean_fonts.append("Arial")
            elif "calibri" in f_lower:
                clean_fonts.append("Calibri")
            elif "helvetica" in f_lower:
                clean_fonts.append("Helvetica")
            elif "cambria" in f_lower:
                clean_fonts.append("Cambria")
            else:
                clean_fonts.append(f)

        dominant_font = Counter(clean_fonts).most_common(1)[0][0] if clean_fonts else "Times New Roman"

        margins = {"top": 1.0, "bottom": 1.0, "left": 1.0, "right": 1.0}
        
        # Heading Extraction from PDF
        headings = []
        chapter_keywords = ["chapter", "abstract", "acknowledg", "references", "table of contents"]
        for line in text_lines:
            if len(line) < 80 and (line.isupper() or any(line.lower().startswith(ck) for ck in chapter_keywords)):
                headings.append({"text": line, "style": "Heading"})

        # Page numbering check
        has_page_num = False
        for page in reader.pages:
            lines = page.extract_text().split('\n')
            if lines:
                footer_lines = [l.strip().lower() for l in lines[-2:] if l.strip()]
                for f_line in footer_lines:
                    if f_line.isdigit() or "page" in f_line or "pg" in f_line:
                        has_page_num = True
                        break
            if has_page_num:
                break

        structure = TemplateComplianceEngine._analyze_structure_text(full_text, text_lines)

        return {
            "text": full_text,
            "headings": headings,
            "structure": structure,
            "formatting": {
                "font_family": dominant_font,
                "font_size": 12.0,  # PDF fallback default
                "alignment": "Justified",  # PDF fallback default
                "line_spacing": 1.5,  # PDF fallback default
                "margins": margins,
                "page_numbering": has_page_num
            }
        }

    @staticmethod
    def _parse_txt(file_obj):
        try:
            file_obj.seek(0)
            content = file_obj.read()
            if not isinstance(content, str):
                content = content.decode('utf-8', errors='ignore')
        except Exception:
            content = ""

        text_lines = [line.strip() for line in content.split('\n') if line.strip()]
        structure = TemplateComplianceEngine._analyze_structure_text(content, text_lines)

        headings = []
        for line in text_lines:
            if len(line) < 80 and line.isupper():
                headings.append({"text": line, "style": "Heading"})

        return {
            "text": content,
            "headings": headings,
            "structure": structure,
            "formatting": {
                "font_family": "Calibri",
                "font_size": 11.0,
                "alignment": "Left",
                "line_spacing": 1.0,
                "margins": {"top": 1.0, "bottom": 1.0, "left": 1.0, "right": 1.0},
                "page_numbering": False
            }
        }

    @staticmethod
    def _analyze_structure_text(full_text, text_lines):
        lower_text = full_text.lower()

        # Cover Page heuristics
        cover_page = False
        first_part = full_text[:800].lower()
        cover_keywords = ['university', 'report', 'student', 'submitted', 'department', 'course', 'roll', 'date', 'semester', 'session', 'faculty']
        if len(first_part.strip()) > 30:
            if any(k in first_part for k in cover_keywords) or len(text_lines) > 20:
                cover_page = True

        # Abstract
        abstract = any(line.strip().lower() in ["abstract", "abstract."] or line.strip().lower().startswith("abstract ") or line.strip().lower().startswith("executive summary") for line in text_lines[:50])
        if not abstract:
            abstract = "abstract" in lower_text[:4000]

        # Acknowledgement
        acknowledgement = any("acknowledg" in line.lower() for line in text_lines[:60])

        # Table of Contents
        table_of_contents = any("table of contents" in line.lower() or line.strip().lower() in ["contents", "table of contents."] for line in text_lines[:80])

        # List of Figures & Tables
        list_of_figures = "list of figures" in lower_text or "list of illustrations" in lower_text
        list_of_tables = "list of tables" in lower_text

        # Chapters
        chapters = []
        chapter_keywords = ["chapter 1", "chapter 2", "chapter 3", "chapter 4", "chapter 5", "introduction", "methodology", "literature review", "results", "discussion", "conclusion"]
        for line in text_lines[:150]:
            line_lower = line.lower().strip()
            if any(line_lower.startswith(ck) for ck in chapter_keywords) and len(line) < 60:
                cleaned_line = line.strip()
                if cleaned_line not in chapters and len(chapters) < 6:
                    chapters.append(cleaned_line)

        # References
        references = any("reference" in line.lower() or "bibliography" in line.lower() or "works cited" in line.lower() for line in text_lines[-50:])
        if not references:
            references = "references" in lower_text[-3000:] or "bibliography" in lower_text[-3000:]

        return {
            "cover_page": cover_page,
            "abstract": bool(abstract),
            "acknowledgement": bool(acknowledgement),
            "table_of_contents": bool(table_of_contents),
            "list_of_figures": bool(list_of_figures),
            "list_of_tables": bool(list_of_tables),
            "chapters": chapters,
            "references": bool(references)
        }

    @staticmethod
    def analyze_report(report_file, filename, template_data):
        """
        Compares the student's report against the active template formatting standards.
        """
        report_info = TemplateComplianceEngine.extract_document_info(report_file, filename)
        
        checks = []
        total_checks = 0
        passed_checks = 0

        def add_check(category, name, passed, expected, actual, details):
            nonlocal total_checks, passed_checks
            total_checks += 1
            if passed:
                passed_checks += 1
            checks.append({
                "category": category,
                "name": name,
                "passed": passed,
                "expected": expected,
                "actual": actual,
                "details": details
            })

        # --- A. Structure Validation ---
        tmpl_struct = template_data.get("structure", {})
        rpt_struct = report_info.get("structure", {})

        # 1. Cover Page
        if tmpl_struct.get("cover_page", True):
            passed = rpt_struct.get("cover_page", False)
            add_check("structure", "Cover Page", passed, "Exists", "Found" if passed else "Missing", "Cover Page is present" if passed else "Cover Page was not found at the start of document")
        
        # 2. Abstract
        if tmpl_struct.get("abstract", True):
            passed = rpt_struct.get("abstract", False)
            add_check("structure", "Abstract", passed, "Exists", "Found" if passed else "Missing", "Abstract is present" if passed else "Abstract section is missing")

        # 3. Acknowledgement
        if tmpl_struct.get("acknowledgement", True):
            passed = rpt_struct.get("acknowledgement", False)
            add_check("structure", "Acknowledgement", passed, "Exists", "Found" if passed else "Missing", "Acknowledgement section is present" if passed else "Acknowledgement section is missing")

        # 4. Table of Contents
        if tmpl_struct.get("table_of_contents", True):
            passed = rpt_struct.get("table_of_contents", False)
            add_check("structure", "Table of Contents", passed, "Exists", "Found" if passed else "Missing", "Table of Contents section is present" if passed else "Table of Contents is missing")

        # 5. List of Figures
        if tmpl_struct.get("list_of_figures", False):
            passed = rpt_struct.get("list_of_figures", False)
            add_check("structure", "List of Figures", passed, "Exists", "Found" if passed else "Missing", "List of Figures section is present" if passed else "List of Figures is missing")

        # 6. List of Tables
        if tmpl_struct.get("list_of_tables", False):
            passed = rpt_struct.get("list_of_tables", False)
            add_check("structure", "List of Tables", passed, "Exists", "Found" if passed else "Missing", "List of Tables section is present" if passed else "List of Tables is missing")

        # 7. Required Chapters
        tmpl_chapters = tmpl_struct.get("chapters", [])
        if tmpl_chapters:
            rpt_chapters = rpt_struct.get("chapters", [])
            # Check if all required chapters exist in some form
            missing_chapters = []
            for tc in tmpl_chapters:
                tc_found = False
                for rc in rpt_chapters:
                    if tc.lower().strip() in rc.lower().strip() or rc.lower().strip() in tc.lower().strip():
                        tc_found = True
                        break
                if not tc_found:
                    missing_chapters.append(tc)
            
            passed = len(missing_chapters) == 0
            add_check(
                "structure", 
                "Required Chapters", 
                passed, 
                f"Chapters: {', '.join(tmpl_chapters)}", 
                f"Found {len(rpt_chapters)} chapters",
                "All template chapters are present" if passed else f"Missing chapters: {', '.join(missing_chapters)}"
            )

        # 8. References
        if tmpl_struct.get("references", True):
            passed = rpt_struct.get("references", False)
            add_check("structure", "References Section", passed, "Exists", "Found" if passed else "Missing", "References section is present" if passed else "References/Bibliography section is missing")

        # --- B. Heading Validation ---
        tmpl_headings = [h["text"] for h in template_data.get("headings", [])]
        rpt_headings = [h["text"] for h in report_info.get("headings", [])]
        
        headings_checklist = []
        headings_passed = 0
        for th in tmpl_headings:
            found = False
            for rh in rpt_headings:
                if th.lower().strip() in rh.lower().strip() or rh.lower().strip() in th.lower().strip():
                    found = True
                    break
            headings_checklist.append({"heading": th, "passed": found, "details": "Found" if found else "Missing"})
            if found:
                headings_passed += 1
        
        # Group heading checks into a single score check
        headings_percentage = int((headings_passed / len(tmpl_headings) * 100)) if tmpl_headings else 100
        add_check(
            "heading", 
            "Required Headings Validation", 
            headings_percentage >= 80, 
            "Matches template headings (>=80%)", 
            f"Matched {headings_passed}/{len(tmpl_headings)} ({headings_percentage}%)",
            "Required headings matched guidelines" if headings_percentage >= 80 else f"Failed to match required headings: {headings_passed}/{len(tmpl_headings)} found."
        )

        # --- C. Section Order Validation ---
        # Look at the sequence of matched headings in the report
        matched_indices = []
        for th in tmpl_headings:
            for idx, rh in enumerate(rpt_headings):
                if th.lower().strip() in rh.lower().strip():
                    matched_indices.append((th, idx))
                    break
        
        # Check if matched_indices is sorted by index
        is_ordered = True
        for i in range(len(matched_indices) - 1):
            if matched_indices[i][1] > matched_indices[i+1][1]:
                is_ordered = False
                break
        
        add_check(
            "section_order", 
            "Section Order Sequence", 
            is_ordered, 
            "Appear in template sequence", 
            "Sequence matches" if is_ordered else "Sequence mismatch detected",
            "Sections are organized in the correct template order" if is_ordered else "Headings appear in an incorrect order compared to the template"
        )

        # --- D. Formatting Validation ---
        tmpl_fmt = template_data.get("formatting", {})
        rpt_fmt = report_info.get("formatting", {})

        # Helper to compare case insensitively
        # 1. Font Family
        exp_font = tmpl_fmt.get("font_family", "Times New Roman")
        act_font = rpt_fmt.get("font_family", "Times New Roman")
        passed_font = exp_font.lower().replace(" ", "") == act_font.lower().replace(" ", "")
        add_check("formatting", "Font Family", passed_font, exp_font, act_font, "Font family complies with template" if passed_font else f"Font '{act_font}' does not match expected '{exp_font}'")

        # 2. Font Size (tolerance within 1.0pt)
        exp_size = float(tmpl_fmt.get("font_size", 12.0))
        act_size = float(rpt_fmt.get("font_size", 12.0))
        passed_size = abs(exp_size - act_size) <= 1.0
        add_check("formatting", "Font Size", passed_size, f"{exp_size} pt", f"{act_size} pt", "Font size is correct" if passed_size else f"Font size is {act_size} pt, expected {exp_size} pt (within 1pt tolerance)")

        # 3. Alignment
        exp_align = tmpl_fmt.get("alignment", "Justified")
        act_align = rpt_fmt.get("alignment", "Justified")
        passed_align = exp_align.lower() == act_align.lower()
        add_check("formatting", "Paragraph Alignment", passed_align, exp_align, act_align, "Paragraph alignment matches" if passed_align else f"Alignment is {act_align}, expected {exp_align}")

        # 4. Line Spacing (tolerance within 0.2)
        exp_space = float(tmpl_fmt.get("line_spacing", 1.5))
        act_space = float(rpt_fmt.get("line_spacing", 1.5))
        passed_space = abs(exp_space - act_space) <= 0.2
        add_check("formatting", "Line Spacing", passed_space, f"{exp_space}x", f"{act_space}x", "Line spacing is compliant" if passed_space else f"Line spacing is {act_space}x, expected {exp_space}x")

        # 5. Margins (tolerance within 0.15 inch)
        exp_margin = tmpl_fmt.get("margins", {"top": 1.0, "bottom": 1.0, "left": 1.0, "right": 1.0})
        act_margin = rpt_fmt.get("margins", {"top": 1.0, "bottom": 1.0, "left": 1.0, "right": 1.0})
        
        passed_margin = True
        for side in ["top", "bottom", "left", "right"]:
            if abs(float(exp_margin.get(side, 1.0)) - float(act_margin.get(side, 1.0))) > 0.15:
                passed_margin = False
                break
        
        exp_margin_str = f"T:{exp_margin.get('top')}\", B:{exp_margin.get('bottom')}\", L:{exp_margin.get('left')}\", R:{exp_margin.get('right')}\""
        act_margin_str = f"T:{act_margin.get('top')}\", B:{act_margin.get('bottom')}\", L:{act_margin.get('left')}\", R:{act_margin.get('right')}\""
        add_check("formatting", "Page Margins", passed_margin, exp_margin_str, act_margin_str, "Margins match guidelines" if passed_margin else "Document margins do not match template specification")

        # 6. Page Numbering
        exp_pagenum = tmpl_fmt.get("page_numbering", True)
        act_pagenum = rpt_fmt.get("page_numbering", False)
        passed_pagenum = (not exp_pagenum) or act_pagenum
        add_check("formatting", "Page Numbering", passed_pagenum, "Exists" if exp_pagenum else "Any", "Detected" if act_pagenum else "Not Detected", "Page numbers detected in footer/header" if passed_pagenum else "Missing page numbers in footer/header")

        # --- E. Content Organization Validation ---
        # Composite score of structure checks and headings checklist
        struct_passed = sum(1 for c in checks if c["category"] == "structure" and c["passed"])
        struct_total = sum(1 for c in checks if c["category"] == "structure")
        
        passed_org = (struct_passed == struct_total) and is_ordered
        add_check("organization", "Overall Content Organization", passed_org, "Strict flow compliance", "Conformant" if passed_org else "Structure discrepancies", "Overall outline matches template structure" if passed_org else "Content layout violates template outline")

        # Calculate final scores
        compliance_pct = int((passed_checks / total_checks) * 100) if total_checks else 100

        # Detailed breakdown for visual dashboard checklist
        # We group formatting details
        formatting_breakdown = {
            "font_family": {"expected": exp_font, "actual": act_font, "passed": passed_font},
            "font_size": {"expected": exp_size, "actual": act_size, "passed": passed_size},
            "alignment": {"expected": exp_align, "actual": act_align, "passed": passed_align},
            "line_spacing": {"expected": exp_space, "actual": act_space, "passed": passed_space},
            "margins": {"expected": exp_margin_str, "actual": act_margin_str, "passed": passed_margin},
            "page_numbering": {"expected": exp_pagenum, "actual": act_pagenum, "passed": passed_pagenum}
        }

        # Structure checklist list
        structure_checklist = [
            {"name": c["name"], "passed": c["passed"], "details": c["details"]}
            for c in checks if c["category"] == "structure"
        ]

        return {
            "compliance_percentage": compliance_pct,
            "details": {
                "structure": structure_checklist,
                "headings": headings_checklist,
                "section_order": {"passed": is_ordered, "details": "Matches template sequence" if is_ordered else "Sequence mismatch detected"},
                "formatting": formatting_breakdown,
                "summary": {
                    "total_checks": total_checks,
                    "passed_checks": passed_checks,
                    "failed_checks": total_checks - passed_checks,
                    "compliance_percentage": compliance_pct
                }
            }
        }
