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
    const doc = await TalentPool.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: '人才库记录不存在' });

    doc.lastContactAt = new Date();
    doc.status = '已联系';
    doc.reminderSent = false;
    const updated = await doc.save();
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/activate', async (req, res) => {
  try {
    const doc = await TalentPool.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: '人才库记录不存在' });

    doc.lastContactAt = new Date();
    doc.status = '已激活';
    doc.reminderSent = false;
    const updated = await doc.save();
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/create-candidate', async (req, res) => {
  try {
    const { positionId } = req.body;
    if (!positionId) return res.status(400).json({ success: false, message: '职位ID不能为空' });

    const talent = await TalentPool.findById(req.params.id);
    if (!talent) return res.status(404).json({ success: false, message: '人才库记录不存在' });

    const position = await Position.findById(positionId);
    if (!position) return res.status(404).json({ success: false, message: '职位不存在' });

    if (!talent.phone) return res.status(400).json({ success: false, message: '人才缺少联系电话，无法创建候选人' });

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

    const savedCandidate = await candidate.save();

    try {
      talent.lastContactAt = new Date();
      talent.status = '已激活';
      talent.reminderSent = false;
      await talent.save();
    } catch (updateErr) {
      await Candidate.findByIdAndDelete(savedCandidate._id);
      throw new Error(`更新人才库状态失败，已回滚候选人创建：${updateErr.message}`);
    }

    res.status(201).json({ success: true, data: savedCandidate });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
