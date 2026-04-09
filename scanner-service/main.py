from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from app.scanner import OMRScanner

app = FastAPI(title="Academia Scanner Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

scanner = OMRScanner()


@app.get("/health")
async def health():
    return {"status": "ok", "service": "scanner"}


@app.post("/scan")
async def scan_image(
    image: UploadFile = File(...),
    num_questions: int = Form(20),
    num_choices: int = Form(5),
):
    """
    Recibe una imagen de hoja de respuestas OMR y retorna las respuestas detectadas.

    - image: Imagen de la hoja de respuestas (PNG/JPG)
    - num_questions: Número de preguntas esperadas
    - num_choices: Número de opciones por pregunta (default 5 = A-E)
    """
    if not image.content_type.startswith("image/"):
        raise HTTPException(400, "El archivo debe ser una imagen")

    contents = await image.read()

    try:
        result = scanner.process(contents, num_questions, num_choices)
        return result
    except Exception as e:
        raise HTTPException(422, f"Error procesando imagen: {str(e)}")


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
