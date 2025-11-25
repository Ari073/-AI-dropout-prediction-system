// ml/train_model.js
let tf;
let useNodeBackend = false;

try {
  tf = require("@tensorflow/tfjs-node");
  useNodeBackend = true;
  console.log("✅ Using high-performance tfjs-node backend");
} catch (err) {
  console.warn("⚠️ tfjs-node not found. Trying @tensorflow/tfjs...");
  try {
    tf = require("@tensorflow/tfjs");
    console.log("✅ Using @tensorflow/tfjs (CPU backend)");
  } catch (err2) {
    console.error("❌ TensorFlow.js not found. Please install it:");
    console.error("npm install @tensorflow/tfjs");
    process.exit(1);
  }
}

const fs = require("fs");
const path = require("path");

// === Generate synthetic training data ===
function generateSynthetic(n = 2000) {
  const xs = [];
  const ys = [];

  for (let i = 0; i < n; i++) {
    const attendance = Math.random() * 100;
    const gpa = Math.random() * 4;
    const studyHours = Math.random() * 40;
    const extracurricular = Math.random() * 10;

    // A synthetic dropout risk score
    let score = 0;
    score += (50 - attendance) * 0.03;
    score += (2.0 - gpa) * 0.5;
    score += (10 - studyHours) * 0.02;
    score += (5 - extracurricular) * 0.03;

    const prob = 1 / (1 + Math.exp(-score));
    const label = prob > 0.5 ? 1 : 0;

    xs.push([attendance, gpa, studyHours, extracurricular]);
    ys.push(label);
  }

  return {
    xs: tf.tensor2d(xs),
    ys: tf.tensor2d(ys, [n, 1]),
  };
}

async function trainModel() {
  console.log("🧠 Generating synthetic data...");
  const { xs, ys } = generateSynthetic(2000);

  // Normalize input features
  const inputMax = xs.max(0);
  const inputMin = xs.min(0);
  const normalizedXs = xs.sub(inputMin).div(inputMax.sub(inputMin));

  console.log("⚙️ Building model...");
  const model = tf.sequential();
  model.add(tf.layers.dense({ inputShape: [4], units: 16, activation: "relu" }));
  model.add(tf.layers.dense({ units: 8, activation: "relu" }));
  model.add(tf.layers.dense({ units: 1, activation: "sigmoid" }));

  model.compile({
    optimizer: tf.train.adam(0.01),
    loss: "binaryCrossentropy",
    metrics: ["accuracy"],
  });

  console.log("🚀 Training model...");
  await model.fit(normalizedXs, ys, {
    batchSize: 32,
    epochs: 30,
    validationSplit: 0.2,
    shuffle: true,
    verbose: 1,
  });

  console.log("💾 Saving model...");
  const saveDir = path.join(__dirname, "../ml_model_js");
  if (!fs.existsSync(saveDir)) {
    fs.mkdirSync(saveDir, { recursive: true });
  }

  try {
    if (useNodeBackend) {
      await model.save(`file://${saveDir}`);
      console.log(`✅ Model saved successfully at: ${saveDir}`);
    } else {
      // Manual save for environments without tfjs-node
      console.log("💾 Saving model manually (CPU version)...");
      const modelJSON = model.toJSON();
      
      // Save model topology
      fs.writeFileSync(
        path.join(saveDir, "model.json"),
        JSON.stringify(modelJSON, null, 2)
      );

      // Save weights
      const weightData = await model.save(tf.io.withSaveHandler(async (artifacts) => {
        return {
          modelArtifactsInfo: {
            dateSaved: new Date(),
            modelTopologyType: "JSON",
          },
        };
      }));

      // For manual weight saving in CPU version
      const weights = [];
      model.weights.forEach(weight => {
        weights.push({
          name: weight.originalName || weight.name,
          shape: weight.shape,
          dtype: weight.dtype,
          data: weight.read().dataSync(),
        });
      });

      fs.writeFileSync(
        path.join(saveDir, "weights.json"),
        JSON.stringify(weights, null, 2)
      );
      
      console.log("✅ Model manually saved (model.json + weights.json)");
    }
  } catch (err) {
    console.error("❌ Model saving failed:", err);
  }

  // Save normalization metadata
  const metadata = {
    inputMax: await inputMax.array(),
    inputMin: await inputMin.array(),
  };
  fs.writeFileSync(
    path.join(saveDir, "metadata.json"),
    JSON.stringify(metadata, null, 2)
  );
  console.log("✅ Metadata saved successfully.");

  // Test prediction
  console.log("🧪 Testing model with sample input...");
  const testInput = tf.tensor2d([[85, 3.5, 15, 7]]);
  const normalizedTest = testInput.sub(inputMin).div(inputMax.sub(inputMin));
  const testPrediction = model.predict(normalizedTest);
  const testResult = (await testPrediction.data())[0];
  console.log(`🎯 Sample prediction (85%, 3.5 GPA, 15h, 7 EC): ${testResult.toFixed(4)}`);

  // Clean up tensors
  tf.dispose([xs, ys, normalizedXs, inputMax, inputMin, testInput, normalizedTest, testPrediction]);

  console.log("🎉 Training complete! Model ready for predictions.");
}

trainModel().catch((err) => {
  console.error("❌ Training failed:", err);
  process.exit(1);
});