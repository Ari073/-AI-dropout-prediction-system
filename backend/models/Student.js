const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: false,
    trim: true,
    lowercase: true
  },
  attendance: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  gpa: {
    type: Number,
    required: true,
    min: 0,
    max: 10  // Updated from 4 to 10
  },
  studyHours: {
    type: Number,
    required: true,
    min: 0
  },
  extracurricular: {
    type: Number,
    required: true,
    min: 0,
    max: 10
  },
  prediction: {
    probability: {
      type: Number,
      default: 0
    },
    percentage: {
      type: String,
      default: '0%'
    },
    status: {
      type: String,
      enum: ['Low Risk', 'Medium Risk', 'High Risk', 'Critical Risk'],
      default: 'Low Risk'
    },
    riskLevel: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Very High'],
      default: 'Low'
    },
    factors: [String],
    recommendation: String,
    confidence: Number,
    timestamp: {
      type: Date,
      default: Date.now
    }
  },
  counselingStatus: {
    type: String,
    enum: ['none', 'monitoring', 'active', 'completed'],
    default: 'none'
  },
  lastCounselingSession: Date,
  nextReviewDate: Date,
  tags: [String],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

studentSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Student', studentSchema);