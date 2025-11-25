const express = require('express');
const router = express.Router();
const { CounselingSession } = require('../models/Counselor');
const Student = require('../models/Student');

// GET /api/test/sessions - Get all sessions for testing
router.get('/sessions', async (req, res) => {
  try {
    const sessions = await CounselingSession.find()
      .populate('studentId', 'name email prediction')
      .sort({ sessionDate: -1 });
    
    res.json({
      totalSessions: sessions.length,
      sessions: sessions
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/test/create-sample-session - Create sample session
router.post('/create-sample-session', async (req, res) => {
  try {
    // Get a student to associate with
    const student = await Student.findOne();
    
    if (!student) {
      return res.status(404).json({ error: 'No students found' });
    }

    const sampleSession = new CounselingSession({
      studentId: student._id,
      counselorId: 'counselor-001',
      counselorName: 'Dr. Sarah Wilson',
      sessionDate: new Date(),
      sessionType: 'academic',
      notes: 'This is a sample counseling session for testing purposes.',
      riskLevel: 'high',
      actionItems: [
        {
          description: 'Improve attendance to 85%',
          assignedTo: 'student',
          deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
        },
        {
          description: 'Schedule follow-up meeting',
          assignedTo: 'counselor',
          deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
        }
      ],
      status: 'scheduled'
    });

    await sampleSession.save();
    await sampleSession.populate('studentId', 'name prediction');

    res.json({
      message: 'Sample session created successfully',
      session: sampleSession
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;