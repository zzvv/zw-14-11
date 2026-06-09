const express = require('express');
const router = express.Router();
const TalentPool = require('../models/TalentPool');
const Candidate = require('../models/Candidate');
const Position = require('../models/Position');

function generateCandidateNo() {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `C${y}${m}${d}${rand}`;
}

router.get('/', async (req, res) => {
  try {
    const { skills, experienceMin, experienceMax, salaryMin, salaryMax, status, keyword } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (experienceMin || experienceMax) {
      filter.experienceYears = {};
      if (experienceMin) filter.experienceYears.$gte = Number(experienceMin);
      if (experienceMax) filter.experienceYears.$lte = Number(experienceMax);
    }
    if (salaryMin || salaryMax) {
      filter.expectedSalaryMin = {};
      if (salaryMin) filter.expectedSalaryMin.$gte = Number(salaryMin);
      if (salaryMax) filter.expectedSalaryMin.$lte = Number(salaryMax);
    }
    if (skills) {
      filter.skills = { $in: skills.split(',') };
    }
    if (keyword) {
      filter.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { currentCompany: { $regex: keyword, $options: 'i' } },
        { currentPosition: { $regex: keyword, $options: 'i' } }
      ];
    }
    const list = await TalentPool.find(filter).sort({ addedAt: -1 });
    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/contact', async (req, res) => {
  try {
    const doc = await TalentPool.findByIdAndUpdate(req.params.id, {
      lastContactAt: new Date(),
      status: '已联系'
    }, { new: true });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/activate', async (req, res) => {
  try {
    const doc = await TalentPool.findByIdAndUpdate(req.params.id, {
      lastContactAt: new Date(),
      status: '已激活'
    }, { new: true });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/create-candidate', async (req, res) => {
  try {
    const { positionId } = req.body;
    const talent = await TalentPool.findById(req.params.id);
    if (!talent) return res.status(404).json({ success: false, message: '人才库记录不存在' });

    const position = await Position.findById(positionId);
    if (!position) return res.status(404).json({ success: false, message: '职位不存在' });

    const candidateNo = generateCandidateNo();

    const candidate = new Candidate({
      candidateNo,
      name: talent.name,
      phone: talent.phone,
      email: talent.email,
      currentCompany: talent.currentCompany,
      currentPosition: talent.currentPosition,
      education: talent.education,
      experienceYears: talent.experienceYears,
      expectedSalaryMin: talent.expectedSalaryMin,
      expectedSalaryMax: talent.expectedSalaryMax,
      skills: talent.skills,
      tags: talent.tags,
      source: '人才库激活',
      positionId: position._id,
      positionName: position.name,
      talentPoolId: talent._id,
      flowHistory: [{
        stage: '简历筛选',
        status: '待处理',
        enteredAt: new Date()
      }]
    });

    await candidate.save();

    await TalentPool.findByIdAndUpdate(req.params.id, {
      lastContactAt: new Date(),
      status: '已激活'
    });

    res.status(201).json({ success: true, data: candidate });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
