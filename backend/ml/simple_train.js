// backend/ml/simple_train.js
const tf = require('@tensorflow/tfjs');
const fs = require('fs');
const path = require('path');

console.log("🧠 Starting Simple TensorFlow.js Training...");

async function simpleTrain() {
  try {
    const modelDir = path.join(__dirname, '../ml_model_js');
    if (!fs.existsSync(modelDir)) {
      fs.mkdirSync(modelDir, { recursive: true });
    }

    // Very simple model
    const model = tf.sequential();
    model.add(tf.layers.dense({ units: 1, inputShape: [4], activation: 'sigmoid' }));

    model.compile({
      optimizer: 'sgd',
      loss: 'meanSquaredError'
    });

    console.log("📊 Creating simple training data...");
    
    // Simple training data - clear patterns
    const features = [];
    const labels = [];
    
    // High risk patterns
    for (let i = 0; i < 200; i++) {
      features.push([40 + Math.random() * 20, 1.0 + Math.random() * 1.0, 5 + Math.random() * 5, 1 + Math.random() * 2]);
      labels.push([0.8 + Math.random() * 0.15]); // High risk
    }
    
    // Medium risk patterns
    for (let i = 0; i < 200; i++) {
      features.push([60 + Math.random() * 15, 2.0 + Math.random() * 1.0, 10 + Math.random() * 5, 3 + Math.random() * 3]);
      labels.push([0.4 + Math.random() * 0.3]); // Medium risk
    }
    
    // Low risk patterns
    for (let i = 0; i < 200; i++) {
      features.push([80 + Math.random() * 15, 3.0 + Math.random() * 1.0, 15 + Math.random() * 10, 5 + Math.random() * 4]);
      labels.push([0.1 + Math.random() * 0.2]); // Low risk
    }

    const xs = tf.tensor2d(features);
    const ys = tf.tensor2d(labels);

    console.log("🚀 Training simple model...");
    await model.fit(xs, ys, { epochs: 100, verbose: 0 });

    console.log("💾 Saving model files...");
    
    // Save model architecture
    const modelJSON = model.toJSON();
    fs.writeFileSync(
      path.join(modelDir, 'model.json'),
      JSON.stringify(modelJSON, null, 2)
    );

    // Save weights as JSON (simpler approach)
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
      path.join(modelDir, 'weights.json'),
      JSON.stringify(weights, null, 2)
    );

    // Save simple metadata
    const metadata = {
      inputMax: [100, 4.0, 40, 10],
      inputMin: [40, 1.0, 5, 1],
      description: 'Simple Dropout Prediction Model'
    };
    
    fs.writeFileSync(
      path.join(modelDir, 'metadata.json'),
      JSON.stringify(metadata, null, 2)
    );

    // Test predictions
    console.log("🧪 Testing predictions...");
    const testInputs = [
      [45, 1.5, 6, 1],  // Should be high risk
      [65, 2.5, 12, 3], // Should be medium risk
      [85, 3.5, 20, 7]  // Should be low risk
    ];
    
    for (let i = 0; i < testInputs.length; i++) {
      const input = testInputs[i];
      const tensor = tf.tensor2d([input]);
      const prediction = model.predict(tensor);
      const risk = (await prediction.data())[0];
      console.log(`Test ${i + 1}: [${input.join(', ')}] → ${(risk * 100).toFixed(1)}% risk`);
      tensor.dispose();
      prediction.dispose();
    }

    xs.dispose();
    ys.dispose();

    console.log("\n✅ Simple training completed!");
    console.log("📁 Model saved to:", modelDir);

  } catch (error) {
    console.error('❌ Training failed:', error);
  }
}

simpleTrain();