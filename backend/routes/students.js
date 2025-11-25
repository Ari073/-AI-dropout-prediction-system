const express = require('express');
const router = express.Router();
const Student = require('../models/Student');

// GET /api/students - Get all students
router.get('/', async (req, res) => {
  try {
    console.log('📋 Fetching students from database...');
    const students = await Student.find().sort({ createdAt: -1 });
    console.log(`✅ Found ${students.length} students`);
    res.json(students);
  } catch (err) {
    console.error('❌ Error fetching students:', err.message);
    res.status(500).json({ 
      error: 'Failed to load students',
      message: err.message 
    });
  }
});

// POST /api/students - Add new student
router.post('/', async (req, res) => {
  try {
    const { name, email, attendance, gpa, studyHours, extracurricular } = req.body;
    
    const student = new Student({
      name,
      email,
      attendance,
      gpa,
      studyHours,
      extracurricular
    });
    
    await student.save();
    res.status(201).json(student);
  } catch (err) {
    console.error('Error adding student:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/students/:id - Get single student
router.get('/:id', async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    res.json(student);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// PUT /api/students/:id - Update student
router.put('/:id', async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    
    res.json(student);
  } catch (err) {
    console.error('Error updating student:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/students/:id - Delete student
router.delete('/:id', async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    
    if (!student) {
      return res.status(404).json({ error: 'Student not found' });
    }
    
    res.json({ message: 'Student deleted successfully' });
  } catch (err) {
    console.error('Error deleting student:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/students/stats/summary - Get student statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const totalStudents = await Student.countDocuments();
    const highRiskStudents = await Student.countDocuments({
      'prediction.status': 'High Risk'
    });
    const studentsWithCounseling = await Student.countDocuments({
      counselingStatus: { $in: ['active', 'monitoring'] }
    });

    const riskDistribution = await Student.aggregate([
      {
        $group: {
          _id: '$prediction.riskLevel',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      totalStudents,
      highRiskStudents,
      studentsWithCounseling,
      riskDistribution,
      highRiskPercentage: totalStudents > 0 ? ((highRiskStudents / totalStudents) * 100).toFixed(2) : 0
    });
  } catch (err) {
    console.error('Error fetching statistics:', err.message);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

module.exports = router;