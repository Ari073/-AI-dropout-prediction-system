// src/ml/predict.js
let tf;
try {
  tf = require('@tensorflow/tfjs-node');
  console.log("✅ Using tfjs-node backend (fast)");
} catch (err) {
  console.warn("⚠️ tfjs-node not found. Falling back to @tensorflow/tfjs (CPU JS backend).");
  tf = require('@tensorflow/tfjs');
}

const fs = require('fs');
const path = require('path');

// --- Load Model & Metadata ---
async function loadModelLocally() {
  try {
    const modelPath = path.join(__dirname, '../../ml_model_js/model.json');
    const metadataPath = path.join(__dirname, '../../ml_model_js/metadata.json');

    if (!fs.existsSync(modelPath) || !fs.existsSync(metadataPath)) {
      throw new Error('Model or metadata files not found in /backend/ml_model_js/');
    }

    console.log('📦 Loading model...');
    const model = await tf.loadLayersModel('http://localhost:5000/model/model.json');
    console.log('✅ Model loaded successfully');

    const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    return { model, metadata };
  } catch (err) {
    console.error('❌ Error loading model:', err);
    throw err;
  }
}

// --- Predict Function ---
async function predictDropoutRisk(inputs) {
  const { model, metadata } = await loadModelLocally();

  const { attendance, gpa, studyHours, extracurricular } = inputs;
  const inputTensor = tf.tensor2d([[attendance, gpa, studyHours, extracurricular]]);

  // Normalization
  const inputMin = tf.tensor2d(metadata.inputMin);
  const inputMax = tf.tensor2d(metadata.inputMax);
  const normalizedInput = inputTensor.sub(inputMin).div(inputMax.sub(inputMin));

  const prediction = model.predict(normalizedInput);
  const predictionValue = (await prediction.data())[0];

  // Interpret result
  const dropoutRisk = predictionValue > 0.5 ? 'High Risk' : 'Low Risk';

  console.log(`🎯 Prediction Value: ${predictionValue.toFixed(4)} (${dropoutRisk})`);

  // Clean up tensors
  inputTensor.dispose();
  normalizedInput.dispose();
  inputMin.dispose();
  inputMax.dispose();
  prediction.dispose();

  return { probability: predictionValue, dropoutRisk };
}

// --- Run standalone (manual test) ---
if (require.main === module) {
  (async () => {
    try {
      const result = await predictDropoutRisk({
        attendance: 80,
        gpa: 3.0,
        studyHours: 10,
        extracurricular: 4,
      });
      console.log('✅ Prediction Result:', result);
    } catch (err) {
      console.error('❌ Prediction failed:', err);
    }
  })();
}

module.exports = { predictDropoutRisk };
