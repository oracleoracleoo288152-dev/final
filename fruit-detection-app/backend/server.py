import os
import base64
import io
from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
from ultralytics import YOLO

app = Flask(__name__)
CORS(app)

# Load the model once
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'best1.pt')
try:
    model = YOLO(MODEL_PATH)
    print("YOLO Model loaded successfully")
except Exception as e:
    print(f"Error loading model: {e}")
    model = None

@app.route('/predict', methods=['POST'])
def predict_frame():
    if not model:
        return jsonify({"success": False, "error": "Model not loaded"}), 500

    data = request.json
    if not data or 'image' not in data:
        return jsonify({"success": False, "error": "No image data provided"}), 400

    try:
        # Expected format: "data:image/jpeg;base64,/9j/4AAQSkZ..."
        image_data = data['image']
        if ',' in image_data:
            image_data = image_data.split(',')[1]

        image_bytes = base64.b64decode(image_data)
        img = Image.open(io.BytesIO(image_bytes)).convert('RGB')

        # Run inference
        results = model(img, verbose=False)

        best_conf = 0.0
        best_class = "Unknown"

        for r in results:
            boxes = r.boxes
            for box in boxes:
                conf = float(box.conf[0])
                cls = int(box.cls[0])
                if conf > best_conf:
                    best_conf = conf
                    best_class = model.names[cls]

        if best_conf == 0.0:
            best_class = "No Fruit Detected"

        return jsonify({
            "success": True,
            "fruitName": best_class,
            "confidence": best_conf
        })

    except Exception as e:
        print(f"Prediction error: {e}")
        return jsonify({"success": False, "error": str(e)}), 500

if __name__ == '__main__':
    app.run(port=5001, debug=False)
