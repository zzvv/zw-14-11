function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const SEND_RESULT = {
  SUCCESS: 'SUCCESS',
  FAILURE: 'FAILURE',
  UNCERTAIN: 'UNCERTAIN'
};

async function sendActivationIntent(talent) {
  if (!talent) {
    return {
      verdict: SEND_RESULT.FAILURE,
      success: false,
      message: '人才信息不能为空'
    };
  }

  await delay(800 + Math.random() * 1200);

  const hasPhone = !!talent.phone;
  const hasEmail = !!talent.email;

  if (!hasPhone && !hasEmail) {
    return {
      verdict: SEND_RESULT.FAILURE,
      success: false,
      message: '该人才缺少联系电话和邮箱，无法发送激活意向'
    };
  }

  const channels = [];
  if (hasPhone) channels.push('短信');
  if (hasEmail) channels.push('邮件');

  const successRate = 0.85;
  const uncertainRate = 0.05;
  const roll = Math.random();

  if (roll <= successRate) {
    return {
      verdict: SEND_RESULT.SUCCESS,
      success: true,
      channels,
      sentAt: new Date(),
      message: `已通过${channels.join('、')}向「${talent.name}」发送激活意向，投递成功`
    };
  }

  if (roll <= successRate + uncertainRate) {
    return {
      verdict: SEND_RESULT.UNCERTAIN,
      success: false,
      channels,
      message: `${channels.join('/')}网关结果不明确，请稍后在人才库查看发送状态或重试`
    };
  }

  const errors = [
    '短信网关响应超时，请稍后重试',
    '邮件服务暂不可用，请稍后重试',
    '手机号格式校验未通过',
    '邮箱地址退信，请检查邮箱有效性',
    '运营商通道拥堵，发送失败'
  ];
  const randomError = errors[Math.floor(Math.random() * errors.length)];

  return {
    verdict: SEND_RESULT.FAILURE,
    success: false,
    channels,
    message: `${channels.join('/')}发送失败：${randomError}`
  };
}

module.exports = {
  sendActivationIntent,
  SEND_RESULT
};
