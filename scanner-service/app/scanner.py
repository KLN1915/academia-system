import cv2
import numpy as np
from typing import Optional


class OMRScanner:
    """
    Procesador de hojas de respuestas OMR (Optical Mark Recognition).

    Flujo:
    1. Recibe imagen de hoja de respuestas
    2. Pre-procesa (escala grises, blur, threshold)
    3. Detecta contornos para encontrar el área de respuestas
    4. Divide en grilla según num_questions x num_choices
    5. Analiza cada celda para detectar marcas
    6. Retorna respuestas detectadas con nivel de confianza
    """

    CHOICE_MAP = {0: "A", 1: "B", 2: "C", 3: "D", 4: "E"}

    def process(
        self,
        image_bytes: bytes,
        num_questions: int = 20,
        num_choices: int = 5,
    ) -> dict:
        # Decode image
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            raise ValueError("No se pudo decodificar la imagen")

        # Pre-process
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        thresh = cv2.adaptiveThreshold(
            blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 11, 2
        )

        # Find the answer sheet area (largest rectangular contour)
        answer_region = self._find_answer_region(thresh, img.shape)

        # Extract the answer region
        if answer_region is not None:
            warped = self._four_point_transform(thresh, answer_region)
        else:
            # Fallback: use the whole image
            warped = thresh

        # Analyze bubbles
        answers, confidences = self._analyze_bubbles(
            warped, num_questions, num_choices
        )

        avg_confidence = (
            sum(confidences) / len(confidences) if confidences else 0.0
        )

        return {
            "answers": answers,
            "confidence": round(avg_confidence, 4),
            "details": {
                "questions_detected": len(answers),
                "questions_expected": num_questions,
                "per_question_confidence": {
                    str(k): round(v, 4) for k, v in zip(answers.keys(), confidences)
                },
            },
        }

    def _find_answer_region(
        self, thresh: np.ndarray, img_shape: tuple
    ) -> Optional[np.ndarray]:
        """Find the largest rectangular contour (answer sheet area)."""
        contours, _ = cv2.findContours(
            thresh.copy(), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )

        if not contours:
            return None

        # Sort by area descending
        contours = sorted(contours, key=cv2.contourArea, reverse=True)

        for contour in contours[:5]:
            peri = cv2.arcLength(contour, True)
            approx = cv2.approxPolyDP(contour, 0.02 * peri, True)

            if len(approx) == 4:
                area = cv2.contourArea(approx)
                img_area = img_shape[0] * img_shape[1]
                # Must be at least 10% of image
                if area > img_area * 0.1:
                    return approx.reshape(4, 2)

        return None

    def _four_point_transform(
        self, image: np.ndarray, pts: np.ndarray
    ) -> np.ndarray:
        """Apply perspective transform to get a top-down view."""
        rect = self._order_points(pts.astype(np.float32))
        (tl, tr, br, bl) = rect

        width_a = np.linalg.norm(br - bl)
        width_b = np.linalg.norm(tr - tl)
        max_width = max(int(width_a), int(width_b))

        height_a = np.linalg.norm(tr - br)
        height_b = np.linalg.norm(tl - bl)
        max_height = max(int(height_a), int(height_b))

        dst = np.array(
            [
                [0, 0],
                [max_width - 1, 0],
                [max_width - 1, max_height - 1],
                [0, max_height - 1],
            ],
            dtype=np.float32,
        )

        matrix = cv2.getPerspectiveTransform(rect, dst)
        warped = cv2.warpPerspective(image, matrix, (max_width, max_height))
        return warped

    def _order_points(self, pts: np.ndarray) -> np.ndarray:
        """Order points: top-left, top-right, bottom-right, bottom-left."""
        rect = np.zeros((4, 2), dtype=np.float32)
        s = pts.sum(axis=1)
        rect[0] = pts[np.argmin(s)]
        rect[2] = pts[np.argmax(s)]
        diff = np.diff(pts, axis=1)
        rect[1] = pts[np.argmin(diff)]
        rect[3] = pts[np.argmax(diff)]
        return rect

    def _analyze_bubbles(
        self,
        warped: np.ndarray,
        num_questions: int,
        num_choices: int,
    ) -> tuple[dict, list]:
        """
        Divide the warped image into a grid and analyze each cell.
        Returns detected answers and per-question confidence scores.
        """
        h, w = warped.shape[:2]
        answers = {}
        confidences = []

        row_height = h // num_questions
        col_width = w // num_choices

        # Minimum fill threshold to consider a bubble marked
        fill_threshold = 0.35

        for q in range(num_questions):
            question_num = q + 1
            y_start = q * row_height
            y_end = (q + 1) * row_height

            # Add margin to avoid borders
            margin_y = int(row_height * 0.1)
            margin_x = int(col_width * 0.1)

            max_fill = 0.0
            selected_choice = None
            fill_ratios = []

            for c in range(num_choices):
                x_start = c * col_width
                x_end = (c + 1) * col_width

                # Extract cell with margins
                cell = warped[
                    y_start + margin_y : y_end - margin_y,
                    x_start + margin_x : x_end - margin_x,
                ]

                if cell.size == 0:
                    fill_ratios.append(0.0)
                    continue

                # Calculate fill ratio (white pixels in thresholded image)
                total_pixels = cell.size
                filled_pixels = cv2.countNonZero(cell)
                fill_ratio = filled_pixels / total_pixels
                fill_ratios.append(fill_ratio)

                if fill_ratio > max_fill:
                    max_fill = fill_ratio
                    selected_choice = c

            if selected_choice is not None and max_fill >= fill_threshold:
                answers[str(question_num)] = self.CHOICE_MAP.get(
                    selected_choice, ""
                )

                # Confidence: how much the selected differs from others
                other_fills = [
                    f for i, f in enumerate(fill_ratios) if i != selected_choice
                ]
                avg_other = (
                    sum(other_fills) / len(other_fills) if other_fills else 0
                )
                confidence = min(1.0, (max_fill - avg_other) / max_fill) if max_fill > 0 else 0
                confidences.append(confidence)
            else:
                answers[str(question_num)] = ""  # blank / not detected
                confidences.append(0.0)

        return answers, confidences
