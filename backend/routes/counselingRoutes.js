const express = require('express');
const router = express.Router();
const { CounselingSession } = require('../models/Counselor');
const Student = require('../models/Student');

// GET /api/counseling/sessions - Get all counseling sessions
router.get('/sessions', async (req, res) => {
  try {
    console.log('📋 Fetching all counseling sessions...');
    
    const sessions = await CounselingSession.find()
      .populate('studentId', 'name email attendance gpa studyHours extracurricular prediction')
      .sort({ sessionDate: -1 });

    console.log(`✅ Found ${sessions.length} counseling sessions`);
    
    res.json(sessions);
  } catch (err) {
    console.error('❌ Error fetching counseling sessions:', err);
    res.status(500).json({ 
      error: 'Failed to fetch counseling sessions',
      message: err.message 
    });
  }
});

// POST /api/counseling/sessions - Create counseling session
router.post('/sessions', async (req, res) => {
  try {
    console.log('📅 Creating counseling session:', req.body);
    
    const {
      studentId,
      counselorId = 'counselor-001',
      counselorName = 'Dr. Sarah Wilson',
      sessionDate,
      sessionType,
      notes,
      actionItems,
      riskLevel,
      nextSession
    } = req.body;

    // Validate required fields
    if (!studentId || !sessionDate || !sessionType || !notes) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['studentId', 'sessionDate', 'sessionType', 'notes']
      });
    }

    // Validate action items
    const validActionItems = (actionItems || []).filter(item => 
      item.description && item.description.trim() !== ''
    );

    // Create session
    const session = new CounselingSession({
      studentId,
      counselorId,
      counselorName,
      sessionDate: new Date(sessionDate),
      sessionType,
      notes,
      actionItems: validActionItems,
      riskLevel,
      nextSession: nextSession ? new Date(nextSession) : null,
      status: 'scheduled'
    });

    await session.save();
    
    // Update student's counseling status
    await Student.findByIdAndUpdate(studentId, {
      counselingStatus: 'active',
      lastCounselingSession: new Date(sessionDate),
      nextReviewDate: nextSession ? new Date(nextSession) : null
    });

    // Populate student details for response
    await session.populate('studentId', 'name email attendance gpa studyHours extracurricular prediction');
    
    console.log('✅ Counseling session created:', session._id);
    
    res.status(201).json(session);
  } catch (err) {
    console.error('❌ Error creating counseling session:', err);
    res.status(500).json({ 
      error: 'Failed to create counseling session',
      message: err.message 
    });
  }
});

// GET /api/counseling/students-at-risk - Get students needing counseling
router.get('/students-at-risk', async (req, res) => {
  try {
    console.log('📋 Fetching at-risk students...');
    
    const highRiskStudents = await Student.find({
      'prediction.status': 'High Risk'
    }).sort({ 'prediction.probability': -1 });

    console.log(`✅ Found ${highRiskStudents.length} high-risk students`);

    // Enhance with counseling session count
    const studentsWithSessionCount = await Promise.all(
      highRiskStudents.map(async (student) => {
        const sessionCount = await CounselingSession.countDocuments({ 
          studentId: student._id 
        });
        
        const lastSession = await CounselingSession.findOne({ 
          studentId: student._id 
        }).sort({ sessionDate: -1 });

        return {
          ...student.toObject(),
          sessionsCount: sessionCount,
          lastSession: lastSession?.sessionDate || null,
          counselingStatus: sessionCount > 0 ? 'active' : 'none'
        };
      })
    );

    res.json(studentsWithSessionCount);
  } catch (err) {
    console.error('❌ Error fetching at-risk students:', err);
    res.status(500).json({ 
      error: 'Failed to fetch at-risk students',
      message: err.message 
    });
  }
});

// GET /api/counseling/students/:studentId/sessions - Get student counseling history
router.get('/students/:studentId/sessions', async (req, res) => {
  try {
    const { studentId } = req.params;
    console.log(`📖 Fetching sessions for student: ${studentId}`);
    
    const sessions = await CounselingSession.find({
      studentId: studentId
    })
    .populate('studentId', 'name email attendance gpa studyHours extracurricular prediction')
    .sort({ sessionDate: -1 });

    console.log(`✅ Found ${sessions.length} sessions for student`);
    
    res.json(sessions);
  } catch (err) {
    console.error('❌ Error fetching student sessions:', err);
    res.status(500).json({ 
      error: 'Failed to fetch counseling sessions',
      message: err.message 
    });
  }
});

// GET /api/counseling/dashboard/stats - Get counselor dashboard statistics
router.get('/dashboard/stats', async (req, res) => {
  try {
    console.log('📊 Fetching dashboard statistics...');
    
    const [
      totalStudents,
      highRiskStudents,
      upcomingSessions,
      totalSessions
    ] = await Promise.all([
      Student.countDocuments(),
      Student.countDocuments({ 'prediction.status': 'High Risk' }),
      CounselingSession.countDocuments({ 
        sessionDate: { $gte: new Date() },
        status: 'scheduled'
      }),
      CounselingSession.countDocuments()
    ]);

    const stats = {
      totalStudents,
      highRiskStudents,
      upcomingSessions,
      totalSessions,
      activePlans: highRiskStudents,
      highRiskPercentage: totalStudents > 0 ? 
        ((highRiskStudents / totalStudents) * 100).toFixed(1) : 0
    };

    console.log('✅ Dashboard stats fetched successfully');
    res.json(stats);
  } catch (err) {
    console.error('❌ Error fetching dashboard stats:', err);
    res.status(500).json({ 
      error: 'Failed to fetch dashboard statistics',
      message: err.message 
    });
  }
});

module.exports = router;