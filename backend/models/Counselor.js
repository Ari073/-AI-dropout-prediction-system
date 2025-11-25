const mongoose = require('mongoose');

const counselingSessionSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  counselorId: {
    type: String,
    required: true,
    default: 'counselor-001'
  },
  counselorName: {
    type: String,
    default: 'Dr. Sarah Wilson'
  },
  sessionDate: {
    type: Date,
    required: true
  },
  sessionType: {
    type: String,
    enum: ['academic', 'personal', 'career', 'crisis', 'follow-up'],
    required: true
  },
  notes: {
    type: String,
    required: true
  },
  riskLevel: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: true
  },
  actionItems: [{
    description: {
      type: String,
      required: true
    },
    assignedTo: {
      type: String,
      enum: ['student', 'counselor', 'both'],
      default: 'student'
    },
    deadline: Date,
    completed: {
      type: Boolean,
      default: false
    },
    completedAt: Date
  }],
  nextSession: Date,
  status: {
    type: String,
    enum: ['scheduled', 'completed', 'cancelled', 'no-show'],
    default: 'scheduled'
  },
  duration: {
    type: Number,
    default: 60
  },
  outcome: String,
  followUpRequired: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Create index for better query performance
counselingSessionSchema.index({ studentId: 1, sessionDate: -1 });
counselingSessionSchema.index({ sessionDate: 1 });

const CounselingSession = mongoose.model('CounselingSession', counselingSessionSchema);

module.exports = { CounselingSession };