// backend/ml/simple_train_fixed.js
const tf = require('@tensorflow/tfjs-node');
const fs = require('fs');
const path = require('path');

async function trainAndSaveModel() {
  console.log("🧠 Starting model training...");
  
  // Create model
  const model = tf.sequential();
  model.add(tf.layers.dense({ units: 16, activation: 'relu', inputShape: [4] }));
  model.add(tf.layers.dense({ units: 8, activation: 'relu' }));
  model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));
  
  model.compile({
    optimizer: 'adam',
    loss: 'binaryCrossentropy',
    metrics: ['accuracy']
  });

  // Generate synthetic training data
  console.log("📊 Generating training data...");
  const numSamples = 1000;
  const xs = [];
  const ys = [];
  
  for (let i = 0; i < numSamples; i++) {
    const attendance = Math.random() * 100;
    const gpa = Math.random() * 4;
    const studyHours = Math.random() * 40;
    const extracurricular = Math.random() * 10;
    
    // Simple risk calculation
    let risk = 0;
    risk += (100 - attendance) * 0.01;
    risk += (4 - gpa) * 0.1;
    risk += (20 - studyHours) * 0.005;
    risk += (5 - extracurricular) * 0.02;
    
    const probability = Math.min(1, Math.max(0, risk));
    xs.push([attendance, gpa, studyHours, extracurricular]);
    ys.push([probability]);
  }
  
  const xTensor = tf.tensor2d(xs);
  const yTensor = tf.tensor2d(ys);
  
  // Calculate normalization parameters
  const inputMax = xTensor.max(0);
  const inputMin = xTensor.min(0);
  
  // Normalize data
  const normalizedXs = xTensor.sub(inputMin).div(inputMax.sub(inputMin));
  
  console.log("🚀 Training model...");
  await model.fit(normalizedXs, yTensor, {
    epochs: 50,
    batchSize: 32,
    validationSplit: 0.2,
    verbose: 1
  });

  // Save model
  console.log("💾 Saving model...");
  const saveDir = path.join(__dirname, '../ml_model_js');
  
  if (!fs.existsSync(saveDir)) {
    fs.mkdirSync(saveDir, { recursive: true });
  }

  // Save using Node.js file system directly
  const modelJSON = model.toJSON();
  
  // Save model topology
  fs.writeFileSync(
    path.join(saveDir, 'model.json'),
    JSON.stringify(modelJSON, null, 2)
  );

  // Save weights manually
  const weights = [];
  model.weights.forEach(weight => {
    weights.push({
      name: weight.name,
      shape: weight.shape,
      dtype: weight.dtype,
      data: Array.from(weight.read().dataSync())
    });
  });
  
  fs.writeFileSync(
    path.join(saveDir, 'weights.json'),
    JSON.stringify(weights, null, 2)
  );

  // Save metadata
  const metadata = {
    inputMax: Array.from(await inputMax.dataSync()),
    inputMin: Array.from(await inputMin.dataSync())
  };
  
  fs.writeFileSync(
    path.join(saveDir, 'metadata.json'),
    JSON.stringify(metadata, null, 2)
  );

  // Test the model
  console.log("🧪 Testing model...");
  const testInput = tf.tensor2d([[85, 3.5, 15, 7]]);
  const normalizedTest = testInput.sub(inputMin).div(inputMax.sub(inputMin));
  const prediction = model.predict(normalizedTest);
  const result = (await prediction.data())[0];
  
  console.log(`🎯 Test prediction (85%, 3.5 GPA, 15h, 7 EC): ${result.toFixed(4)}`);
  
  // Cleanup
  tf.dispose([xTensor, yTensor, normalizedXs, inputMax, inputMin, testInput, normalizedTest, prediction]);
  
  console.log("✅ Model training completed!");
  console.log("📁 Model saved to:", saveDir);
  console.log("📋 Files created:");
  console.log("   - model.json (model architecture)");
  console.log("   - weights.json (model weights)");
  console.log("   - metadata.json (normalization parameters)");
}

trainAndSaveModel().catch(console.error);