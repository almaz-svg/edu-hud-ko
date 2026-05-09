import io
import logging
from typing import Any

from app.core.config import settings

logger = logging.getLogger(__name__)

class OCRService:
    @classmethod
    def run_ocr_on_pdf(cls, file_data: bytes, max_pages: int) -> tuple[str, list[dict[str, Any]], float | None]:
        """
        Runs OCR on PDF by converting pages to images using PyMuPDF and processing with RapidOCR.
        Returns extracted text, page metrics, and average confidence.
        """
        try:
            import fitz
            import numpy as np
            from rapidocr_onnxruntime import RapidOCR
            from PIL import Image

            doc = fitz.open(stream=file_data, filetype="pdf")
            text_parts = []
            page_payloads = []
            ocr = RapidOCR()
            pages_to_process = min(len(doc), max_pages)
            
            confidences = []

            for i in range(pages_to_process):
                page = doc.load_page(i)
                # render page to an image
                pix = page.get_pixmap()
                img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                img_np = np.array(img)
                
                result, _ = ocr(img_np)
                page_text = ""
                
                if result:
                    texts = []
                    for line in result:
                        texts.append(line[1])
                        try:
                            # confidence is line[2]
                            confidences.append(float(line[2]))
                        except (IndexError, ValueError, TypeError):
                            pass
                    page_text = "\n".join(texts)
                
                text_parts.append(page_text)
                page_payloads.append({'page_number': i + 1, 'char_count': len(page_text)})
                
            avg_conf = sum(confidences) / len(confidences) if confidences else None
            return "\n\n".join(text_parts).strip(), page_payloads, avg_conf

        except Exception as e:
            logger.error(f"OCR PDF failed: {e}")
            return "", [], None

    @classmethod
    def run_ocr_on_image(cls, file_data: bytes) -> tuple[str, list[dict[str, Any]], float | None]:
        """
        Runs OCR on an image file.
        Returns extracted text, page metrics, and average confidence.
        """
        try:
            import numpy as np
            from rapidocr_onnxruntime import RapidOCR
            from PIL import Image

            img = Image.open(io.BytesIO(file_data))
            if img.mode != 'RGB':
                img = img.convert('RGB')
            img_np = np.array(img)
            
            ocr = RapidOCR()
            result, _ = ocr(img_np)
            page_text = ""
            confidences = []
            
            if result:
                texts = []
                for line in result:
                    texts.append(line[1])
                    try:
                        confidences.append(float(line[2]))
                    except (IndexError, ValueError, TypeError):
                        pass
                page_text = "\n".join(texts)
            
            avg_conf = sum(confidences) / len(confidences) if confidences else None
            return page_text, [{'page_number': 1, 'char_count': len(page_text)}], avg_conf

        except Exception as e:
            logger.error(f"OCR Image failed: {e}")
            return "", [{'page_number': 1, 'char_count': 0}], None
