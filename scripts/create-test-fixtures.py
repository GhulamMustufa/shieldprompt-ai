import os
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from PIL import Image, ImageDraw, ImageFont

FIXTURES_DIR = os.path.join(os.path.dirname(__file__), "..", "e2e", "fixtures")
os.makedirs(FIXTURES_DIR, exist_ok=True)

# 1. Create a synthetic PDF contract
pdf_path = os.path.join(FIXTURES_DIR, "sample-contract.pdf")
c = canvas.Canvas(pdf_path, pagesize=letter)
c.setFont("Helvetica-Bold", 16)
c.drawString(72, 720, "CONSULTING SERVICES AGREEMENT")

c.setFont("Helvetica", 11)
lines = [
    "Client: Horizon Cloud Systems LLC",
    "Consultant: Alex Morgan",
    "Email: alex.morgan@example.com",
    "Phone: +1 (555) 019-2834",
    "Payout Account: US89370400440532013000",
    "",
    "1. SCOPE AND DELIVERABLES",
    "Consultant will deliver backend microservices architecture designs.",
    "",
    "2. COMPENSATION AND TERMS",
    "Client agrees to compensate Consultant $14,000 per month.",
    "All invoices shall be paid within 90 days following executive review.",
    "",
    "3. INTELLECTUAL PROPERTY AND NON-COMPETE",
    "All inventions conceived during the term, including outside work hours, belong to Client.",
    "Consultant agrees not to work with any cloud or software company worldwide for 24 months."
]

y = 680
for line in lines:
    c.drawString(72, y, line)
    y -= 22

c.save()
print(f"Created {pdf_path}")

# 2. Create sample TXT contract
txt_path = os.path.join(FIXTURES_DIR, "sample-nda.txt")
with open(txt_path, "w", encoding="utf-8") as f:
    f.write("""MUTUAL NONDISCLOSURE AGREEMENT

Disclosing Party: Apex Digital Innovations Inc.
Receiving Party: Jordan Lee
Contact: jordan.lee@samplemail.org | +1 555 432 9988
Account: GB29NWBK60161331926819

Confidential Information includes all proprietary software, roadmap items, and client lists.
Receiving Party agrees not to disclose information for a period of 5 years.
Liquidated damages of $50,000 will apply upon any unauthorized disclosure.
""")
print(f"Created {txt_path}")

# 3. Create clean text with zero PII
clean_path = os.path.join(FIXTURES_DIR, "sample-clean-doc.txt")
with open(clean_path, "w", encoding="utf-8") as f:
    f.write("""STANDARD OPEN SOURCE LICENSE NOTICE

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files, to deal in the Software
without restriction, including without limitation the rights to use, copy,
modify, merge, publish, distribute, sublicense, and/or sell copies of the
Software, and to permit persons to whom the Software is furnished to do so.

THE SOFTWARE IS PROVIDED AS IS, WITHOUT WARRANTY OF ANY KIND.
""")
print(f"Created {clean_path}")

# 4. Create heavy PII text document
heavy_path = os.path.join(FIXTURES_DIR, "sample-heavy-pii.txt")
with open(heavy_path, "w", encoding="utf-8") as f:
    f.write("""PATIENT INTAKE AND CLINICAL STUDY ENROLLMENT

Participant Name: Morgan Vance
Spouse: Taylor Vance
Emergency Contact: Casey Riley
Email: morgan.vance@healthsample.net
Secondary Email: casey.riley@healthsample.net
Primary Phone: +1 555 019 4433
Work Phone: +1 555 019 4434
Bank Account: DE89370400440532013000
Tax ID: SSN-987-65-4321
Compensation Amount: $3,500 stipend upon trial completion.
Clinic Facility: Metro Health Research Partners
City: San Francisco, CA 94105
""")
print(f"Created {heavy_path}")

# 5. Create a valid PNG image (simulating a document / receipt scan)
img_png_path = os.path.join(FIXTURES_DIR, "sample-document-scan.png")
img = Image.new("RGB", (600, 400), color=(245, 247, 250))
draw = ImageDraw.Draw(img)
draw.rectangle([20, 20, 580, 380], outline=(180, 190, 205), width=2)
draw.text((40, 40), "EXPENSE REIMBURSEMENT INVOICE", fill=(20, 30, 50))
draw.text((40, 80), "Vendor: Cloud Services Provider Ltd", fill=(60, 70, 90))
draw.text((40, 110), "Date: 2026-11-15", fill=(60, 70, 90))
draw.text((40, 140), "Amount: $1,250.00 USD", fill=(20, 30, 50))
draw.text((40, 170), "Card: **** **** **** 4242", fill=(60, 70, 90))
draw.text((40, 220), "Approved for On-Device Verification", fill=(16, 185, 129))
img.save(img_png_path, "PNG")
print(f"Created {img_png_path}")

# 6. Create a valid JPEG image (simulating ID card scan)
img_jpg_path = os.path.join(FIXTURES_DIR, "sample-id-card.jpg")
img_jpg = Image.new("RGB", (480, 320), color=(235, 240, 248))
draw_jpg = ImageDraw.Draw(img_jpg)
draw_jpg.rectangle([15, 15, 465, 305], outline=(100, 120, 150), width=2)
draw_jpg.rectangle([35, 50, 140, 180], fill=(200, 215, 235), outline=(150, 170, 200))
draw_jpg.text((55, 105), "[PHOTO]", fill=(90, 110, 140))
draw_jpg.text((165, 60), "CONSULTANT ACCESS BADGE", fill=(20, 40, 70))
draw_jpg.text((165, 95), "Name: Alex Morgan", fill=(40, 50, 70))
draw_jpg.text((165, 125), "ID: CON-99214-X", fill=(40, 50, 70))
draw_jpg.text((165, 155), "Security Level: Tier 2 (Confidential)", fill=(220, 38, 38))
img_jpg.save(img_jpg_path, "JPEG", quality=90)
print(f"Created {img_jpg_path}")

# 7. Create an oversized image (> 10MB) to test error handling
oversized_path = os.path.join(FIXTURES_DIR, "sample-oversized.png")
# A 4000x3000 uncompressed raw image or filled data
img_huge = Image.new("RGB", (3200, 2400), color=(128, 128, 128))
# Add random-like patterns so PNG cannot compress it under 10MB
import numpy as np
arr = np.random.randint(0, 256, (2400, 3200, 3), dtype=np.uint8)
img_huge = Image.fromarray(arr)
img_huge.save(oversized_path, "PNG", compress_level=0)
size_mb = os.path.getsize(oversized_path) / (1024 * 1024)
print(f"Created {oversized_path} ({size_mb:.2f} MB)")
