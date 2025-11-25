const mongoose = require('mongoose');
const Student = require('./models/Student');

async function testConnection() {
  try {
    await mongoose.connect('mongodb://localhost:27017/dropout_predictor', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB Connected');

    // Test if students collection exists
    const count = await Student.countDocuments();
    console.log(`📊 Found ${count} students in database`);

    mongoose.connection.close();
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testConnection();