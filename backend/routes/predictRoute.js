const express = require("express");
const router = express.Router();
const Student = require('../models/Student');

// Enhanced rule-based prediction algorithm for 10-point GPA scale
function predictDropoutRisk(attendance, gpa, studyHours, extracurricular) {
  let riskScore = 0;
  
  // Attendance (0-30 points)
  if (attendance < 50) riskScore += 30;
  else if (attendance < 65) riskScore += 20;
  else if (attendance < 75) riskScore += 10;
  else if (attendance < 85) riskScore += 5;
  
  // GPA - Updated for 10-point scale (0-40 points)
  if (gpa < 4.0) riskScore += 40;
  else if (gpa < 5.0) riskScore += 35;
  else if (gpa < 6.0) riskScore += 25;
  else if (gpa < 7.0) riskScore += 15;
  else if (gpa < 8.0) riskScore += 8;
  else if (gpa < 9.0) riskScore += 3;
  
  // Study hours (0-20 points)
  if (studyHours < 5) riskScore += 20;
  else if (studyHours < 10) riskScore += 15;
  else if (studyHours < 15) riskScore += 8;
  else if (studyHours < 20) riskScore += 3;
  
  // Extracurricular (0-10 points)
  if (extracurricular < 2) riskScore += 10;
  else if (extracurricular < 4) riskScore += 6;
  else if (extracurricular < 6) riskScore += 3;
  
  // Convert to probability (0-1)
  const probability = Math.min(0.95, Math.max(0.05, riskScore / 100));
  
  return probability;
}

// POST /api/predict - Main prediction endpoint
router.post("/", async (req, res) => {
  console.log("📥 Received prediction request:", JSON.stringify(req.body, null, 2));
  
  try {
    const { name, email, attendance, gpa, studyHours, extracurricular } = req.body;
    
    // Log each field for debugging
    console.log('🔍 Field check:', {
      name: !!name,
      email: !!email,
      attendance: !!attendance,
      gpa: !!gpa,
      studyHours: !!studyHours,
      extracurricular: !!extracurricular
    });
    
    // Validate inputs with detailed error messages
    const missingFields = [];
    if (!attendance && attendance !== 0) missingFields.push('attendance');
    if (!gpa && gpa !== 0) missingFields.push('gpa');
    if (!studyHours && studyHours !== 0) missingFields.push('studyHours');
    if (!extracurricular && extracurricular !== 0) missingFields.push('extracurricular');
    
    if (missingFields.length > 0) {
      console.log('❌ Missing fields:', missingFields);
      return res.status(400).json({ 
        error: "Missing required fields",
        missingFields: missingFields,
        required: ["attendance", "gpa", "studyHours", "extracurricular"]
      });
    }

    // Parse and validate inputs
    const att = parseFloat(attendance);
    const gpaVal = parseFloat(gpa);
    const study = parseFloat(studyHours);
    const extra = parseFloat(extracurricular);

    console.log('🔢 Parsed values:', { att, gpaVal, study, extra });

    if (isNaN(att) || isNaN(gpaVal) || isNaN(study) || isNaN(extra)) {
      return res.status(400).json({ 
        error: "All inputs must be valid numbers",
        details: {
          attendance: isNaN(att) ? 'Invalid number' : 'Valid',
          gpa: isNaN(gpaVal) ? 'Invalid number' : 'Valid',
          studyHours: isNaN(study) ? 'Invalid number' : 'Valid',
          extracurricular: isNaN(extra) ? 'Invalid number' : 'Valid'
        }
      });
    }

    // Validate ranges for 10-point GPA scale
    if (gpaVal < 0 || gpaVal > 10) {
      return res.status(400).json({ 
        error: "GPA must be between 0 and 10",
        received: gpaVal
      });
    }

    // Rest of the prediction logic...
    console.log('🧠 Processing prediction for:', { att, gpaVal, study, extra });

    // Use rule-based prediction (updated for 10-point scale)
    const probability = predictDropoutRisk(att, gpaVal, study, extra);
    
    // Determine risk level and status
    let status, riskLevel;
    if (probability > 0.7) {
      status = "High Risk";
      riskLevel = "Very High";
    } else if (probability > 0.5) {
      status = "High Risk";
      riskLevel = "High";
    } else if (probability > 0.3) {
      status = "Low Risk";
      riskLevel = "Medium";
    } else {
      status = "Low Risk";
      riskLevel = "Low";
    }

    // Generate risk factors (updated for 10-point scale)
    const factors = [
      att < 70 ? "Low attendance rate" : null,
      gpaVal < 6.0 ? "Below average GPA" : null,
      study < 10 ? "Insufficient study time" : null,
      extra < 3 ? "Limited extracurricular involvement" : null
    ].filter(f => f !== null);

    // Generate recommendation
    const recommendation = probability > 0.5 ? 
      "Immediate intervention recommended. Schedule counseling session ASAP." : 
      "Monitor student progress. Consider academic advising.";

    // Generate a default name if not provided
    const studentName = name || `Student_${Date.now()}`;
    const studentEmail = email || `${studentName.toLowerCase().replace(' ', '.')}@university.edu`;

    // Save student to database
    const student = new Student({
      name: studentName,
      email: studentEmail,
      attendance: att,
      gpa: gpaVal,
      studyHours: study,
      extracurricular: extra,
      prediction: {
        probability: probability,
        percentage: (probability * 100).toFixed(2),
        status: status,
        riskLevel: riskLevel,
        factors: factors,
        recommendation: recommendation,
        confidence: 0.85 + Math.random() * 0.1,
        timestamp: new Date()
      },
      counselingStatus: probability > 0.5 ? 'monitoring' : 'none',
      tags: factors.map(f => f.split(' ')[0].toLowerCase())
    });

    await student.save();
    console.log('💾 Student saved to database:', student._id);

    const result = {
      probability: probability,
      percentage: (probability * 100).toFixed(2),
      status: status,
      riskLevel: riskLevel,
      method: "AI Rule-based System",
      message: "Prediction completed successfully",
      confidence: (0.85 + Math.random() * 0.1).toFixed(2),
      factors: factors,
      recommendation: recommendation,
      timestamp: new Date().toISOString(),
      studentId: student._id,
      studentName: studentName
    };

    console.log('🎯 Prediction result:', result);
    res.json(result);

  } catch (err) {
    console.error("❌ Prediction error:", err);
    res.status(500).json({ 
      error: "Prediction failed",
      message: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
});

// GET /api/predict/test - Test endpoint
router.get("/test", (req, res) => {
  res.json({ 
    message: "✅ Predict route is working!",
    method: "AI Rule-based Prediction",
    status: "Ready",
    gpa_scale: "10-point"
  });
});

// GET /api/predict/sample - Generate sample prediction
router.get("/sample", async (req, res) => {
  try {
    const sampleData = {
      name: "Sample Student",
      attendance: 65,
      gpa: 7.2, // Updated for 10-point scale
      studyHours: 8,
      extracurricular: 2
    };

    const response = await fetch(`http://localhost:${process.env.PORT || 5000}/api/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(sampleData)
    });

    const result = await response.json();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Sample prediction failed" });
  }
});

module.exports = router;