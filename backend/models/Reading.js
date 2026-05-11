const mongoose = require('mongoose');

const standards = {
  pH: { standard: 8.5, ideal: 7.0 },
  turbidity: { standard: 1.0, ideal: 0.0 },
  tds: { standard: 600.0, ideal: 0.0 },
  temperature: { standard: 25.0, ideal: 20.0 },
};

const sumInverseStandards = Object.values(standards).reduce(
  (total, item) => total + 1 / item.standard,
  0
);
const proportionalityConstant = 1 / sumInverseStandards;

function classifyWqi(wqi) {
  if (wqi <= 50) return 'Safe';
  if (wqi <= 200) return 'Moderate';
  return 'Unsafe';
}

function computeWqi(values) {
  const weightedQualitySum = Object.entries(standards).reduce((total, [key, config]) => {
    const currentValue = Number(values[key]);
    const unitWeight = proportionalityConstant / config.standard;
    const qualityRating =
      ((currentValue - config.ideal) / (config.standard - config.ideal)) * 100;

    return total + unitWeight * qualityRating;
  }, 0);

  return Number(weightedQualitySum.toFixed(2));
}

const readingSchema = new mongoose.Schema(
  {
    pH: { type: Number, required: true },
    turbidity: { type: Number, required: true },
    tds: { type: Number, required: true },
    temperature: { type: Number, required: true },
    wqi: { type: Number },
    label: {
      type: String,
      enum: ['Safe', 'Moderate', 'Unsafe'],
    },
    timestamp: { type: Date, default: Date.now },
  },
  {
    versionKey: false,
  }
);

readingSchema.pre('save', function computeReadingQuality(next) {
  this.wqi = computeWqi(this);
  this.label = classifyWqi(this.wqi);
  next();
});

module.exports = mongoose.model('Reading', readingSchema);
