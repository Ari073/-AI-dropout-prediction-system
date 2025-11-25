// backend/ml/train_cpu.js
const tf = require('@tensorflow/tfjs');
const fs = require('fs');
const path = require('path');

console.log("🧠 Starting TensorFlow.js CPU training...");
console.log("✅ Using TensorFlow.js backend");

async function trainModel() {
  try {
    // Create model directory
    const modelDir = path.join(__dirname, '../ml_model_js');
    if (!fs.existsSync(modelDir)) {
      fs.mkdirSync(modelDir, { recursive: true });
    }

    // Create a simple neural network
    const model = tf.sequential();
    
    model.add(tf.layers.dense({
      units: 16,
      activation: 'relu',
      inputShape: [4]
    }));
    
    model.add(tf.layers.dense({
      units: 8,
      activation: 'relu'
    }));
    
    model.add(tf.layers.dense({
      units: 1,
      activation: 'sigmoid'
    }));

    // Compile the model
    model.compile({
      optimizer: tf.train.adam(0.01),
      loss: 'binaryCrossentropy',
      metrics: ['accuracy']
    });

    console.log("📊 Generating training data...");
    
    // Generate synthetic student data
    const numSamples = 800;
    const features = [];
    const labels = [];
    
    for (let i = 0; i < numSamples; i++) {
      const attendance = Math.random() * 100; // 0-100%
      const gpa = Math.random() * 4; // 0-4.0
      const studyHours = Math.random() * 40; // 0-40 hours
      const extracurricular = Math.random() * 10; // 0-10
      
      // Calculate dropout risk based on factors
      let riskScore = 0;
      riskScore += (100 - attendance) * 0.02; // Lower attendance = higher risk
      riskScore += (4.0 - gpa) * 0.3; // Lower GPA = higher risk
      riskScore += Math.max(0, 15 - studyHours) * 0.05; // Less study = higher risk
      riskScore += Math.max(0, 5 - extracurricular) * 0.08; // Less activity = higher risk
      
      // Normalize to probability (0-1)
      const riskProbability = Math.min(0.95, Math.max(0.05, riskScore / 10));
      
      features.push([attendance, gpa, studyHours, extracurricular]);
      labels.push([riskProbability]);
    }

    console.log("🔄 Converting to tensors...");
    
    // Convert to tensors
    const featureTensor = tf.tensor2d(features);
    const labelTensor = tf.tensor2d(labels);

    // Calculate normalization parameters
    const featureMax = featureTensor.max(0);
    const featureMin = featureTensor.min(0);
    
    // Normalize features
    const normalizedFeatures = featureTensor.sub(featureMin).div(featureMax.sub(featureMin));

    console.log("🚀 Training model (this will take a moment)...");
    
    // Train the model
    await model.fit(normalizedFeatures, labelTensor, {
      epochs: 30,
      batchSize: 32,
      validationSplit: 0.2,
      verbose: 1
    });

    console.log("💾 Saving model manually...");
    
    // MANUAL SAVE: Get model architecture
    const modelJSON = model.toJSON();
    
    // MANUAL SAVE: Get weights data and create weight specs
    const weightData = [];
    const weightSpecs = [];
    
    model.weights.forEach((weight, i) => {
      const values = weight.read().dataSync();
      // Convert Float32Array to regular array and add to weightData
      weightData.push(...Array.from(values));
      weightSpecs.push({
        name: weight.name,
        shape: weight.shape,
        dtype: weight.dtype
      });
    });
    
    // Create weights.bin manually - convert to Float32Array buffer
    const floatArray = new Float32Array(weightData);
    const weightsBuffer = Buffer.from(floatArray.buffer);
    
    // Save model.json with proper structure
    const modelArtifacts = {
      modelTopology: modelJSON,
      format: 'layers-model',
      generatedBy: 'TensorFlow.js',
      convertedBy: null,
      weightsManifest: [{
        paths: ['./weights.bin'],
        weights: weightSpecs
      }]
    };
    
    fs.writeFileSync(
      path.join(modelDir, 'model.json'),
      JSON.stringify(modelArtifacts, null, 2)
    );
    
    // Save weights.bin
    fs.writeFileSync(
      path.join(modelDir, 'weights.bin'),
      weightsBuffer
    );
    
    // Save metadata for normalization
    const metadata = {
      inputMax: Array.from(await featureMax.dataSync()),
      inputMin: Array.from(await featureMin.dataSync()),
      trainingSamples: numSamples,
      features: ['attendance', 'gpa', 'studyHours', 'extracurricular'],
      description: 'Student Dropout Prediction Model'
    };
    
    fs.writeFileSync(
      path.join(modelDir, 'metadata.json'),
      JSON.stringify(metadata, null, 2)
    );

    // Test the model
    console.log("🧪 Testing model with sample inputs...");
    
    const testCases = [
      [95, 3.8, 25, 8],  // Excellent student (low risk)
      [85, 3.2, 18, 6],  // Good student (low risk)
      [70, 2.5, 12, 4],  // Average student (medium risk)  
      [55, 1.8, 8, 2],   // At-risk student (high risk)
      [40, 1.2, 5, 1]    // High-risk student (very high risk)
    ];
    
    const descriptions = [
      "Excellent student",
      "Good student", 
      "Average student",
      "At-risk student",
      "High-risk student"
    ];
    
    console.log("\n📊 Sample Predictions:");
    console.log("=".repeat(50));
    
    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      const testTensor = tf.tensor2d([testCase]);
      const normalizedTest = testTensor.sub(featureMin).div(featureMax.sub(featureMin));
      const prediction = model.predict(normalizedTest);
      const risk = (await prediction.data())[0];
      const status = risk > 0.5 ? "HIGH RISK" : "LOW RISK";
      
      console.log(`🏫 ${descriptions[i]}:`);
      console.log(`   Input: ${testCase[0]}% attendance, ${testCase[1]} GPA, ${testCase[2]}h study, ${testCase[3]} EC`);
      console.log(`   Risk: ${(risk * 100).toFixed(1)}% → ${status}`);
      console.log("");
      
      tf.dispose([testTensor, normalizedTest, prediction]);
    }

    // Clean up memory
    tf.dispose([featureTensor, labelTensor, normalizedFeatures, featureMax, featureMin]);
    
    console.log("=".repeat(50));
    console.log("✅ Training completed successfully!");
    console.log("📁 Model saved to:", modelDir);
    console.log("📋 Files created:");
    console.log("   - model.json (model architecture)");
    console.log("   - weights.bin (model weights)");
    console.log("   - metadata.json (normalization parameters)");
    console.log("\n🎯 You can now start the server with: npm start");

  } catch (error) {
    console.error('❌ Training failed:', error);
    process.exit(1);
  }
}

// Start training
trainModel();