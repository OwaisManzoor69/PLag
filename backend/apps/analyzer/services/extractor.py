import os
import docx
from pypdf import PdfReader

class TextExtractor:
    @staticmethod
    def extract_text(file_obj, filename):
        """
        Extracts text from a file-like object based on the file extension.
        """
        ext = os.path.splitext(filename)[1].lower()
        if ext == '.pdf':
            return TextExtractor._extract_pdf(file_obj)
        elif ext in ['.docx', '.doc']:
            return TextExtractor._extract_docx(file_obj)
        elif ext == '.txt':
            return TextExtractor._extract_txt(file_obj)
        else:
            raise ValueError(f"Unsupported file format: {ext}")

    @staticmethod
    def _extract_pdf(file_obj):
        reader = PdfReader(file_obj)
        text_parts = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                text_parts.append(text)
        return "\n".join(text_parts)

    @staticmethod
    def _extract_docx(file_obj):
        try:
            # python-docx can open a file-like object
            doc = docx.Document(file_obj)
            text_parts = []
            for para in doc.paragraphs:
                if para.text.strip():
                    text_parts.append(para.text)
            for table in doc.tables:
                for row in table.rows:
                    for cell in row.cells:
                        if cell.text.strip():
                            text_parts.append(cell.text)
            return "\n".join(text_parts)
        except Exception as e:
            # Fallback for binary contents if opening as standard docx fails (e.g. raw .doc file)
            file_obj.seek(0)
            content = file_obj.read()
            if isinstance(content, str):
                return content
            try:
                return content.decode('utf-8', errors='ignore')
            except:
                return content.decode('latin-1', errors='ignore')

    @staticmethod
    def _extract_txt(file_obj):
        file_obj.seek(0)
        content = file_obj.read()
        if isinstance(content, str):
            return content
        
        # Test common text encodings
        encodings = ['utf-8', 'latin-1', 'cp1252', 'utf-16']
        for encoding in encodings:
            try:
                return content.decode(encoding)
            except UnicodeDecodeError:
                continue
        return content.decode('utf-8', errors='ignore')
