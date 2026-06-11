import os
import sys
import numpy as np
import tensorflow as tf
from flask import Flask, request, jsonify, render_template

# Add paths to load packages properly
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "projects", "Skin-Cancer-HAM10000")))
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

import cflags
from absl import flags
cflags.define_flags()
flags.FLAGS(["app.py"]) # Initialize flags with defaults

from FineTuningModel import FineTuningModel

app = Flask(__name__)

# Model config
MODEL_NAME = "efficientnetv2-b0"
IMAGE_SIZE = 128
NUM_CLASSES = 7
TRAINABLE_LAYERS_RATIO = 0.4
FINE_TUNING = True

MODEL_PATH = os.path.join("projects", "Skin-Cancer-HAM10000", "models", "best_model.h5")
LABEL_MAP = ["akiec", "bcc", "bkl", "df", "mel", "nv", "vasc"]

HUMAN_LABELS = {
    "akiec": "Actinic Keratoses / Bowen's Disease (Pre-cancerous)",
    "bcc": "Basal Cell Carcinoma (Skin Cancer)",
    "bkl": "Benign Keratosis (Seborrheic Keratosis / Solar Lentigo)",
    "df": "Dermatofibroma (Benign)",
    "mel": "Melanoma (Malignant Skin Cancer - High Risk)",
    "nv": "Melanocytic Nevus (Common Benign Mole)",
    "vasc": "Vascular Lesion (Benign Angioma / Pyogenic Granuloma)"
}

DESCRIPTIONS = {
    "akiec": "Pre-cancerous scaling or crusty lesions. They may develop into squamous cell carcinoma if left untreated. Consultation with a dermatologist is recommended.",
    "bcc": "The most common type of skin cancer. Usually grows slowly and rarely spreads to other parts of the body, but should be professionally removed to prevent localized tissue damage.",
    "bkl": "A common, harmless, non-cancerous skin growth that typically appears in older adults. No treatment is medically necessary unless they become irritated.",
    "df": "A very common, benign (non-cancerous) firm nodule, usually found on the lower legs. Typically harmless and does not require treatment.",
    "mel": "A serious, potentially life-threatening form of skin cancer that begins in melanocytes. It can spread quickly if not detected early. Immediate medical evaluation by a specialist is crucial.",
    "nv": "A common type of benign skin growth (mole) caused by clusters of pigmented cells. Usually harmless, but should be monitored for changes in size, shape, or color.",
    "vasc": "Benign spots composed of blood vessels (like cherry angiomas). Typically harmless and do not require treatment unless desired for cosmetic reasons."
}

SEVERITY = {
    "akiec": "Warning",
    "bcc": "Danger",
    "bkl": "Safe",
    "df": "Safe",
    "mel": "Danger",
    "nv": "Safe",
    "vasc": "Safe"
}

# Global variable to hold loaded model
model = None

def get_model():
    global model
    if model is None:
        print("--- Loading EfficientNetV2 model...")
        finetuning_model = FineTuningModel(MODEL_NAME, None, debug=False)
        model = finetuning_model.build(
            IMAGE_SIZE, 
            NUM_CLASSES, 
            FINE_TUNING, 
            trainable_layers_ratio=TRAINABLE_LAYERS_RATIO
        )
        if os.path.exists(MODEL_PATH):
            model.load_weights(MODEL_PATH, by_name=True)
            print(f"--- Loaded weights successfully from {MODEL_PATH}")
        else:
            print(f"--- ERROR: weights not found at {MODEL_PATH}!")
    return model

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/classify", methods=["POST"])
def classify():
    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400
    
    file = request.files["image"]
    if file.filename == "":
        return jsonify({"error": "No image selected"}), 400
    
    try:
        # Load and preprocess the image
        img_bytes = file.read()
        img_tensor = tf.io.decode_image(img_bytes, channels=3, expand_animations=False)
        img_resized = tf.image.resize(img_tensor, [IMAGE_SIZE, IMAGE_SIZE])
        img_normalized = img_resized / 255.0
        img_batched = tf.expand_dims(img_normalized, 0)
        
        # Predict
        keras_model = get_model()
        logits = keras_model(img_batched, training=False)
        probabilities = tf.keras.layers.Softmax()(logits)[0].numpy()
        
        # Format results
        results = []
        for i, prob in enumerate(probabilities):
            label = LABEL_MAP[i]
            results.append({
                "class_code": label,
                "label": HUMAN_LABELS[label],
                "description": DESCRIPTIONS[label],
                "severity": SEVERITY[label],
                "confidence": float(prob)
            })
            
        # Sort by confidence descending
        results.sort(key=lambda x: x["confidence"], reverse=True)
        
        return jsonify({
            "success": True,
            "prediction": results[0],
            "all_predictions": results
        })
        
    except Exception as e:
        print(f"Prediction error: {e}")
        return jsonify({"error": f"Failed to process image: {str(e)}"}), 500

if __name__ == "__main__":
    # Load model once on startup
    get_model()
    app.run(host="0.0.0.0", port=5000, debug=True)
