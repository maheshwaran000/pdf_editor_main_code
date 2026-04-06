import os
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
import fitz  # PyMuPDF

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/edit-text")
async def edit_text(
    file: UploadFile = File(...),
    page_num: int = Form(...),
    x: float = Form(...),
    y: float = Form(...),
    width: float = Form(...),
    height: float = Form(...),
    originalText: str = Form(...),
    newText: str = Form(...),
    fontSize: float = Form(...),
    fontName: str = Form(""),
    isBold: str = Form("false"),
    isItalic: str = Form("false"),
    color: str = Form("#000000"),
    x_offset: float = Form(0.0),
    y_offset: float = Form(0.0),
):
    fn_lower = fontName.lower()

    # Accept bold/italic from both the explicit flags AND from the font name itself
    is_bold   = isBold.lower() == "true"   or any(k in fn_lower for k in ("bold", "black", "heavy", "demi"))
    is_italic = isItalic.lower() == "true" or any(k in fn_lower for k in ("italic", "oblique", "slant"))

    # Parse hex color string (#rrggbb) → fitz RGB tuple (0-1 floats)
    def hex_to_rgb(hex_str: str):
        h = hex_str.lstrip('#')
        if len(h) == 6:
            return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255)
        return (0, 0, 0)  # fallback black

    fill_color = hex_to_rgb(color)

    print(f"Backend Edit - Font: {fontName}, Size: {fontSize}pt, Bold: {is_bold}, Italic: {is_italic}, Color: {color} → {fill_color}")

    pdf_bytes = await file.read()
    doc = fitz.open("pdf", pdf_bytes)
    page = doc[page_num - 1]
    page_height = page.rect.height

    # Convert PDF Bottom-Up to Fitz Top-Down
    y_fitz = page_height - y
    x_new = x + x_offset
    y_new = y_fitz + y_offset

    print(f"Backend Edit - PageHeight: {page_height}, FitzY: {y_fitz}, Final: ({x_new}, {y_new})")

    # Redact original text region
    search_rect = fitz.Rect(x - 2, y_fitz - height - 2, x + width + 4, y_fitz + 2)
    page.add_redact_annot(search_rect)
    page.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE)

    # Map PostScript font name to best available PyMuPDF built-in font
    # Built-ins: helv/heit/hebo/hebi (Helvetica), tiro/tiit/tibo/tibi (Times), cour/coit/cobo/cobi (Courier)
    selected_font = "helv"
    if any(k in fn_lower for k in ("times", "georgia", "garamond", "palatino", "roman", "serif")):
        if is_bold and is_italic: selected_font = "tibi"
        elif is_bold:             selected_font = "tibo"
        elif is_italic:           selected_font = "tiit"
        else:                     selected_font = "tiro"
    elif any(k in fn_lower for k in ("courier", "mono", "inconsolata", "consolas")):
        if is_bold and is_italic: selected_font = "cobi"
        elif is_bold:             selected_font = "cobo"
        elif is_italic:           selected_font = "coit"
        else:                     selected_font = "cour"
    else:  # Helvetica / Arial / GillSans / any sans-serif
        if is_bold and is_italic: selected_font = "hebi"
        elif is_bold:             selected_font = "hebo"
        elif is_italic:           selected_font = "heit"
        else:                     selected_font = "helv"

    print(f"Using Font: {selected_font} for '{fontName}'")

    # Insert new text with the original color
    page.insert_text(
        (x_new, y_new),
        newText,
        fontsize=fontSize,
        color=fill_color,
        fontname=selected_font
    )

    output = doc.tobytes()
    doc.close()

    return Response(content=output, media_type="application/pdf")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
