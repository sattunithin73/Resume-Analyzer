import pdfplumber
import re


def extract_text_from_pdf(file_obj):
    """
    Extract text from PDF file object.
    
    Args:
        file_obj: File-like object containing PDF data
        
    Returns:
        str: Extracted and cleaned text from all pages
        
    Raises:
        ValueError: If PDF extraction fails
    """
    try:
        text_content = []
        
        with pdfplumber.open(file_obj) as pdf:
            if len(pdf.pages) == 0:
                raise ValueError("PDF contains no pages")
                
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text_content.append(page_text)
        
        full_text = '\n'.join(text_content)
        
        # Clean excessive whitespace
        full_text = re.sub(r'\n\s*\n', '\n', full_text)
        full_text = re.sub(r' +', ' ', full_text)
        full_text = full_text.strip()
        
        if not full_text:
            raise ValueError("No readable text extracted from PDF")
        
        return full_text
        
    except pdfplumber.PDFException as e:
        raise ValueError(f"Failed to read PDF file: {str(e)}")
    except Exception as e:
        raise ValueError(f"Error extracting text from PDF: {str(e)}")
