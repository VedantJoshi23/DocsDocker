"""Makes the made-up documents used by the checks. Run: python make_samples.py (needs pillow, reportlab, pypdf)."""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from pypdf import PdfReader, PdfWriter
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

os.chdir(os.path.dirname(os.path.abspath(__file__)))
MARK = "SAMPLE - NOT A REAL DOCUMENT"
FONTS = "/System/Library/Fonts/Supplemental/"


def picture(name, rows, tilt=0.0, font=FONTS + "Arial.ttf"):
    img = Image.new("RGB", (1500, 1000), "#f4f1e8")
    d = ImageDraw.Draw(img)
    d.text((80, 50), MARK, font=ImageFont.truetype(FONTS + "Arial.ttf", 40), fill="#aa2222")
    for i, row in enumerate(rows):
        left, right, *face = row
        f = ImageFont.truetype(face[0] if face else font, 46)
        d.text((80, 160 + i * 105), left, font=f, fill="#222")
        d.text((760, 160 + i * 105), right, font=f, fill="#222")
    if tilt:
        img = img.rotate(tilt, expand=True, fillcolor="#555").filter(ImageFilter.GaussianBlur(1.2))
    img.save(name, quality=80)
    return img


def text_pdf(name, rows):
    c = canvas.Canvas(name)
    c.drawString(60, 790, MARK)
    for i, r in enumerate(rows):
        c.drawString(60, 750 - i * 24, r)
    c.save()


text_pdf("insurance.pdf", ["Motor Insurance", "Policy No: 3005/0000001/21", "Vehicle: GJ01AA0001", "Valid 12 Mar 2026 to 11 Mar 2027"])
w = PdfWriter(clone_from=PdfReader("insurance.pdf"))
w.encrypt("sample123", algorithm="AES-256")
w.write("insurance-locked.pdf")
licence = [("Driving Licence", ""), ("DL No", "GJ01 20110000001"), ("Name", "ASHA SAMPLE"), ("Date of Birth", "01/01/1990"),
           ("Date of Issue", "05/02/2011"), ("Valid Till", "04/02/2027")]
scan = picture("licence.jpg", licence)
picture("licence-tilted.jpg", licence, tilt=4)
c = canvas.Canvas("licence-scan.pdf", pagesize=(750, 500))
c.drawImage(ImageReader(scan), 0, 0, 750, 500)
c.save()
picture("puc-hindi-gujarati.jpg", [
    ("Pollution Under Control Certificate", ""), ("PUC No", "GJ00100000001"), ("Valid upto", "11/01/2027"),
    ("प्रदूषण नियंत्रण प्रमाणपत्र", "", FONTS + "Devanagari Sangam MN.ttc"),
    ("પ્રદૂષણ નિયંત્રણ પ્રમાણપત્ર", "", FONTS + "Gujarati Sangam MN.ttc")])
