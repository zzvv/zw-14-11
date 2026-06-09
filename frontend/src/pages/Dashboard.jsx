import { useEffect, useState } from 'react'
import { useRecruit } from '../context/RecruitContext'
import {
  Briefcase,
  Users,
  UserCheck,
  CalendarDays,
  Database,
  UserX,
  Bell,
  Mail,
  RefreshCw,
  UserPlus,
  X,
  AlertTriangle,
  Tag,
  CheckCircle,
  XCircle,
  Loader2,
} from 'lucide-react'
import {
  ResponsiveContainer,
  FunnelChart,
  Funnel,
  Tooltip,
  LabelList,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts'

const stageLabels = [
  '简历筛选',
  '初试',
  '复试',
  'HR面',
  'Offer',
  '入职',
]

const stageKeys = [
  'resumeScreen',
  'firstInterview',
  'secondInterview',
  'hrInterview',
  'offer',
  'onboard',
]

function buildFunnelData(stats) {
  if (!stats) return []
  return stageKeys.map((key, i) => ({
    name: stageLabels[i],
    value: stats[key] || 0,
  }))
}

function buildSourceData(stats) {
  if (!stats || !stats.sourceEffect) return []
  return Object.entries(stats.sourceEffect).map(([name, value]) => ({
    name,
    value,
  }))
}

function formatDate(d) {
  if (!d) return '-'
  const date = new Date(d)
  if (isNaN(date.getTime())) return '-'
  return date.toLocaleDateString('zh-CN')
}

function getDaysSince(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return null
  const diff = Date.now() - d.getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

export default function Dashboard() {
  const {
    stats,
    reminders,
    positions,
    loading,
    fetchStats,
    fetchReminders,
    contactTalent,
    activateTalent,
    createCandidateFromTalent,
  } = useRecruit()

  const [showPositionModal, setShowPositionModal] = useState(false)
  const [selectedTalent, setSelectedTalent] = useState(null)
  const [selectedPositionId, setSelectedPositionId] = useState('')
  const [sendingId, setSendingId] = useState(null)
  const [toast, setToast] = useState({ type: '', message: '', visible: false })

  const showToast = (type, message) => {
    setToast({ type, message, visible: true })
    setTimeout(() => setToast({ type: '', message: '', visible: false }), 3500)
  }

  useEffect(() => {
    fetchStats()
    fetchReminders()
  }, [fetchStats, fetchReminders])

  const funnelData = buildFunnelData(stats)
  const sourceData = buildSourceData(stats)

  const openPositions = positions.filter((p) => p.status === '已发布')

  const handleContact = async (id, name) => {
    setSendingId(`contact-${id}`)
    try {
      const result = await contactTalent(id)
      showToast('success', result?.message || `已记录与「${name}」的联系时间`)
    } catch (err) {
      showToast('error', err.message || `记录联系失败`)
    } finally {
      setSendingId(null)
    }
  }

  const handleActivate = async (id, name) => {
    setSendingId(`activate-${id}`)
    try {
      const result = await activateTalent(id)
      showToast('success', result?.message || `已向「${name}」发送激活意向并记录联系时间`)
    } catch (err) {
      showToast('error', err.message || `发送激活意向失败`)
    } finally {
      setSendingId(null)
    }
  }

  const openCreateCandidate = (talent) => {
    setSelectedTalent(talent)
    setSelectedPositionId('')
    setShowPositionModal(true)
  }

  const handleCreateCandidate = async () => {
    if (!selectedTalent || !selectedPositionId) return
    setSendingId(`create-${selectedTalent._id}`)
    try {
      const result = await createCandidateFromTalent(selectedTalent._id, selectedPositionId)
      showToast('success', result?.message || `已为「${selectedTalent.name}」创建候选人`)
      setShowPositionModal(false)
      setSelectedTalent(null)
      setSelectedPositionId('')
    } catch (err) {
      showToast('error', err.message || `创建候选人失败`)
    } finally {
      setSendingId(null)
    }
  }

  const cards = [
    {
      title: '开放职位',
      value: stats?.openPositions ?? 0,
      icon: Briefcase,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: '活跃候选人',
      value: stats?.activeCandidates ?? 0,
      icon: Users,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      title: '已录用',
      value: stats?.hired ?? 0,
      icon: UserCheck,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50',
    },
    {
      title: '即将面试',
      value: stats?.upcomingInterviews ?? 0,
      icon: CalendarDays,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      title: '人才库',
      value: stats?.talentPoolCount ?? 0,
      icon: Database,
      color: 'text-cyan-600',
      bg: 'bg-cyan-50',
    },
    {
      title: '待激活提醒',
      value: stats?.pendingReminders ?? 0,
      icon: Bell,
      color: 'text-rose-600',
      bg: 'bg-rose-50',
      highlight: (stats?.pendingReminders ?? 0) > 0,
    },
  ]

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">招聘仪表盘</h1>

      {loading && <div className="text-sm text-gray-500">加载中...</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.title}
              className={`rounded-xl border p-5 shadow-sm transition-all ${
                card.highlight
                  ? 'border-rose-300 bg-rose-50/30 ring-1 ring-rose-200'
                  : 'border-gray-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{card.title}</p>
                  <p
                    className={`mt-1 text-3xl font-semibold ${
                      card.highlight ? 'text-rose-700' : 'text-gray-900'
                    }`}
                  >
                    {card.value}
                  </p>
                </div>
                <div className={`rounded-lg ${card.bg} p-3`}>
                  <Icon className={`h-6 w-6 ${card.color}`} />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="rounded-xl border border-rose-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-rose-600" />
            <h2 className="text-lg font-semibold text-gray-900">
              人才激活提醒
            </h2>
            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">
              {reminders.length} 人超过6个月未联系
            </span>
          </div>
        </div>

        {reminders.length === 0 ? (
          <div className="py-8 text-center text-sm text-gray-500">
            暂无需要激活的人才，干得漂亮！
          </div>
        ) : (
          <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
            {reminders.map((t) => {
              const days = getDaysSince(t.lastContactAt || t.addedAt)
              const isSendingThis =
                sendingId === `contact-${t._id}` ||
                sendingId === `activate-${t._id}` ||
                sendingId === `create-${t._id}`
              return (
                <div
                  key={t._id}
                  className={`rounded-lg border p-4 transition-all ${
                    isSendingThis
                      ? 'border-indigo-200 bg-indigo-50/30 opacity-60 pointer-events-none'
                      : 'border-gray-200 bg-gray-50/50 hover:bg-gray-50'
                  }`}
                >
                  {isSendingThis && (
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-indigo-700">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      正在发送激活意向，请稍候...
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-gray-900">
                          {t.name}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                          <AlertTriangle className="h-3 w-3" />
                          {days != null
                            ? `${days} 天未联系`
                            : '从未联系'}
                        </span>
                        {t.currentPosition && (
                          <span className="text-xs text-gray-500">
                            · {t.currentPosition}
                          </span>
                        )}
                        {t.currentCompany && (
                          <span className="text-xs text-gray-500">
                            @ {t.currentCompany}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center gap-3 flex-wrap text-xs text-gray-500">
                        {t.experienceYears != null && (
                          <span>{t.experienceYears} 年经验</span>
                        )}
                        {t.expectedSalaryMin && t.expectedSalaryMax && (
                          <span>
                            期望薪资 {t.expectedSalaryMin}-
                            {t.expectedSalaryMax}K
                          </span>
                        )}
                        {t.education && <span>{t.education}</span>}
                        <span>入库于 {formatDate(t.addedAt)}</span>
                        {t.lastContactAt && (
                          <span>上次联系 {formatDate(t.lastContactAt)}</span>
                        )}
                      </div>

                      {Array.isArray(t.skills) && t.skills.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {t.skills.slice(0, 5).map((s, i) => (
                            <span
                              key={i}
                              className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700"
                            >
                              {s}
                            </span>
                          ))}
                          {t.skills.length > 5 && (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                              +{t.skills.length - 5}
                            </span>
                          )}
                        </div>
                      )}

                      {t.originalPositionName && (
                        <div className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                          <Tag className="h-3 w-3" />
                          原应聘职位：{t.originalPositionName}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => handleContact(t._id, t.name)}
                        disabled={!!sendingId}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {sendingId === `contact-${t._id}` ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Mail className="h-3.5 w-3.5" />
                        )}
                        {sendingId === `contact-${t._id}` ? '记录中...' : '标记已联系'}
                      </button>
                      <button
                        onClick={() => handleActivate(t._id, t.name)}
                        disabled={!!sendingId}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {sendingId === `activate-${t._id}` ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                        {sendingId === `activate-${t._id}` ? '发送中...' : '发送激活意向'}
                      </button>
                      <button
                        onClick={() => openCreateCandidate(t)}
                        disabled={!!sendingId}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        创建候选人
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            招聘漏斗
          </h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <FunnelChart>
                <Tooltip
                  formatter={(value) => [`${value} 人`, '数量']}
                />
                <Funnel
                  dataKey="value"
                  data={funnelData}
                  isAnimationActive
                >
                  <LabelList
                    position="inside"
                    fill="#fff"
                    stroke="none"
                    dataKey="name"
                  />
                </Funnel>
              </FunnelChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            渠道效果
          </h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {showPositionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
              <h3 className="text-base font-semibold text-gray-900">
                选择目标职位
              </h3>
              <button
                onClick={() => {
                  setShowPositionModal(false)
                  setSelectedTalent(null)
                  setSelectedPositionId('')
                }}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-4">
              {selectedTalent && (
                <div className="rounded-lg bg-indigo-50 p-3">
                  <p className="text-sm font-medium text-indigo-900">
                    {selectedTalent.name}
                  </p>
                  <p className="text-xs text-indigo-700 mt-0.5">
                    {selectedTalent.currentPosition || ''}
                    {selectedTalent.currentCompany
                      ? ` @ ${selectedTalent.currentCompany}`
                      : ''}
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  选择职位
                </label>
                <select
                  value={selectedPositionId}
                  onChange={(e) => setSelectedPositionId(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">请选择职位</option>
                  {openPositions.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.positionNo} - {p.name}（{p.department}）
                    </option>
                  ))}
                </select>
                {openPositions.length === 0 && (
                  <p className="mt-2 text-xs text-amber-600">
                    暂无已发布的职位，请先发布职位
                  </p>
                )}
                <p className="mt-2 text-xs text-gray-500">
                  创建后将自动标记为「已激活」并记录联系时间，同时保留与人才库履历的关联
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-gray-200 px-5 py-4">
              <button
                onClick={() => {
                  setShowPositionModal(false)
                  setSelectedTalent(null)
                  setSelectedPositionId('')
                }}
                disabled={!!sendingId}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                取消
              </button>
              <button
                onClick={handleCreateCandidate}
                disabled={!selectedPositionId || !!sendingId}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sendingId && selectedTalent && sendingId === `create-${selectedTalent._id}` ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                {sendingId && selectedTalent && sendingId === `create-${selectedTalent._id}`
                  ? '发送并创建中...'
                  : '创建候选人'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast.visible && (
        <div className="fixed top-6 right-6 z-[60]">
          <div
            className={`flex items-center gap-2 rounded-lg px-4 py-3 shadow-lg border ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle className="h-5 w-5" />
            ) : (
              <XCircle className="h-5 w-5" />
            )}
            <span className="text-sm font-medium">{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  )
}
