const mongoose = require('mongoose');


const PredictionSchema = new mongoose.Schema({
user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
input: { type: Object },
probability: { type: Number },
risk: { type: String }
}, { timestamps: true });


module.exports = mongoose.model('Prediction', PredictionSchema);