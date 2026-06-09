function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendActivationIntent(talent) {
  if (!talent) {
    throw new Error('人才信息不能为空');
  }

  await delay(800 + Math.random() * 1200);

  const hasPhone = !!talent.phone;
  const hasEmail = !!talent.email;

  if (!hasPhone && !hasEmail) {
    throw new Error('该人才缺少联系电话和邮箱，无法发送激活意向');
  }

  const channels = [];
  if (hasPhone) channels.push('短信');
  if (hasEmail) channels.push('邮件');

  const successRate = 0.85;
  const roll = Math.random();

  if (roll > successRate) {
    const errors = [
      '短信网关响应超时，请稍后重试',
      '邮件服务暂不可用，请稍后重试',
      '手机号格式校验未通过',
      '邮箱地址退信，请检查邮箱有效性',
      '运营商通道拥堵，发送失败'
    ];
    const randomError = errors[Math.floor(Math.random() * errors.length)];
    throw new Error(`${channels.join('/')}发送失败：${randomError}`);
  }

  return {
    success: true,
    channels,
    sentAt: new Date(),
    message: `已通过${channels.join('、')}向「${talent.name}」发送激活意向`
  };
}

module.exports = {
  sendActivationIntent
};
