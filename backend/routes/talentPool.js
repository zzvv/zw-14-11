const express = require('express');
const router = express.Router();
const TalentPool = require('../models/TalentPool');
const Candidate = require('../models/Candidate');
const Position = require('../models/Position');
const { sendActivationIntent, SEND_RESULT } = require('../services/activationService');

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
  const talent = await TalentPool.findById(req.params.id);
  if (!talent) return res.status(404).json({ success: false, message: '人才库记录不存在' });

  const sendResult = await sendActivationIntent(talent);

  if (sendResult && sendResult.verdict === SEND_RESULT.SUCCESS && sendResult.success === true && sendResult.sentAt) {
    try {
      talent.lastContactAt = sendResult.sentAt;
      talent.status = '已激活';
      talent.reminderSent = false;
      talent.activationSentAt = sendResult.sentAt;
      talent.activationFailedCount = 0;
      talent.lastActivationError = undefined;
      const updated = await talent.save();

      return res.json({
        success: true,
        verdict: SEND_RESULT.SUCCESS,
        message: sendResult.message,
        data: updated
      });
    } catch (saveErr) {
      return res.status(500).json({
        success: false,
        verdict: SEND_RESULT.UNCERTAIN,
        message: `激活意向已发送成功，但更新人才库状态失败：${saveErr.message}`
      });
    }
  }

  try {
    talent.activationFailedCount = (talent.activationFailedCount || 0) + 1;
    talent.lastActivationError = sendResult?.message || '激活意向发送失败';
    await talent.save();
  } catch (_) {}

  return res.status(422).json({
    success: false,
    verdict: sendResult?.verdict || SEND_RESULT.FAILURE,
    message: sendResult?.message || '激活意向发送失败'
  });
});

router.post('/:id/create-candidate', async (req, res) => {
  const { positionId } = req.body;
  if (!positionId) return res.status(400).json({ success: false, message: '职位ID不能为空' });

  const talent = await TalentPool.findById(req.params.id);
  if (!talent) return res.status(404).json({ success: false, message: '人才库记录不存在' });

  const position = await Position.findById(positionId);
  if (!position) return res.status(404).json({ success: false, message: '职位不存在' });

  if (!talent.phone) return res.status(400).json({ success: false, message: '人才缺少联系电话，无法创建候选人' });

  const sendResult = await sendActivationIntent(talent);

  if (!sendResult || sendResult.verdict !== SEND_RESULT.SUCCESS || sendResult.success !== true || !sendResult.sentAt) {
    try {
      talent.activationFailedCount = (talent.activationFailedCount || 0) + 1;
      talent.lastActivationError = sendResult?.message || '激活意向发送失败';
      await talent.save();
    } catch (_) {}
    return res.status(422).json({
      success: false,
      verdict: sendResult?.verdict || SEND_RESULT.FAILURE,
      message: `${sendResult?.message || '激活意向发送失败'}，候选人未创建`
    });
  }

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

  let savedCandidate;
  try {
    savedCandidate = await candidate.save();
  } catch (candidateErr) {
    return res.status(500).json({
      success: false,
      verdict: SEND_RESULT.UNCERTAIN,
      message: `激活意向已发送成功，但创建候选人失败：${candidateErr.message}`
    });
  }

  try {
    talent.lastContactAt = sendResult.sentAt;
    talent.status = '已激活';
    talent.reminderSent = false;
    talent.activationSentAt = sendResult.sentAt;
    talent.activationFailedCount = 0;
    talent.lastActivationError = undefined;
    await talent.save();
  } catch (updateErr) {
    await Candidate.findByIdAndDelete(savedCandidate._id);
    return res.status(500).json({
      success: false,
      verdict: SEND_RESULT.UNCERTAIN,
      message: `激活意向已发送成功，但更新人才库状态失败，已回滚候选人创建：${updateErr.message}`
    });
  }

  res.status(201).json({
    success: true,
    verdict: SEND_RESULT.SUCCESS,
    message: `${sendResult.message}，已创建候选人`,
    data: savedCandidate
  });
});

module.exports = router;
