import io
import base64
import qrcode
import qrcode.image.svg
from typing import Optional

def generate_qr_png_bytes(url: str, title: Optional[str] = None) -> bytes:
    """
    Generates a PNG image of a QR code for the given form URL using the qrcode python library.
    Returns bytes suitable for StreamingResponse or base64 encoding.
    """
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)

    img = qr.make_image(fill_color="#000000", back_color="#FFFFFF")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf.getvalue()

def generate_qr_svg_string(url: str, title: Optional[str] = None) -> str:
    """
    Generates an SVG vector representation of a QR code for the given form URL.
    """
    factory = qrcode.image.svg.SvgPathImage
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=4,
        image_factory=factory
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#000000", back_color="#FFFFFF")
    
    buf = io.BytesIO()
    img.save(buf)
    return buf.getvalue().decode("utf-8")

