import { useState, useEffect } from 'react'
import { useRecruit } from '../context/RecruitContext'
import {
  Search,
  Filter,
  Mail,
  RefreshCw,
  AlertTriangle,
  Briefcase,
  Tag,
  UserPlus,
  X,
  CheckCircle,
  XCircle,
  Loader2,
} from 'lucide-react'

const statusOptions = [
  { value: '', label: '全部状态' },
  { value: '未联系', label: '未联系' },
  { value: '已联系', label: '已联系' },
  { value: '已激活', label: '已激活' },
  { value: '已入职', label: '已入职' },
]

const statusBadge = {
  未联系: 'bg-gray-100 text-gray-700',
  已联系: 'bg-blue-100 text-blue-700',
  已激活: 'bg-emerald-100 text-emerald-700',
  已入职: 'bg-indigo-100 text-indigo-700',
}

function isOlderThanSixMonths(dateStr) {
  if (!dateStr) return false
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return false
  const sixMonthsAgo = new Date()
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
  return d < sixMonthsAgo
}

function formatDate(d) {
  if (!d) return '-'
  const date = new Date(d)
  if (isNaN(date.getTime())) return '-'
  return date.toLocaleDateString('zh-CN')
}

export default function TalentPool() {
  const {
    talents,
    positions,
    loading,
    fetchTalents,
    contactTalent,
    activateTalent,
    createCandidateFromTalent,
  } = useRecruit()

  const [filters, setFilters] = useState({
    skills: '',
    experienceMin: '',
    experienceMax: '',
    salaryMin: '',
    salaryMax: '',
    status: '',
    keyword: '',
  })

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
    fetchTalents(filters)
  }, [fetchTalents])

  const handleFilterChange = (key, value) => {
    const next = { ...filters, [key]: value }
    setFilters(next)
    fetchTalents(next)
  }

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

  const openPositions = positions.filter((p) => p.status === '已发布')

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">人才库</h1>

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="搜索姓名/公司/职位"
              className="rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={filters.keyword}
              onChange={(e) => handleFilterChange('keyword', e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="技能"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={filters.skills}
              onChange={(e) => handleFilterChange('skills', e.target.value)}
            />
            <input
              type="number"
              placeholder="最低经验"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-24"
              value={filters.experienceMin}
              onChange={(e) => handleFilterChange('experienceMin', e.target.value)}
            />
            <input
              type="number"
              placeholder="最高经验"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-24"
              value={filters.experienceMax}
              onChange={(e) => handleFilterChange('experienceMax', e.target.value)}
            />
            <input
              type="number"
              placeholder="最低薪资"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-24"
              value={filters.salaryMin}
              onChange={(e) => handleFilterChange('salaryMin', e.target.value)}
            />
            <input
              type="number"
              placeholder="最高薪资"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 w-24"
              value={filters.salaryMax}
              onChange={(e) => handleFilterChange('salaryMax', e.target.value)}
            />
            <select
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              {statusOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading && <div className="text-sm text-gray-500">加载中...</div>}

      {!loading && talents.length === 0 && (
        <div className="text-sm text-gray-500">暂无人才库数据</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {!loading &&
          talents.map((t) => {
            const old = isOlderThanSixMonths(t.lastContactAt || t.addedAt)
            const isSendingThis =
              sendingId === `contact-${t._id}` ||
              sendingId === `activate-${t._id}` ||
              sendingId === `create-${t._id}`
            return (
              <div
                key={t._id}
                className={`rounded-xl border p-5 shadow-sm transition-all ${
                  isSendingThis
                    ? 'border-indigo-200 bg-indigo-50/30 opacity-60 pointer-events-none'
                    : 'border-gray-200 bg-white hover:shadow-md'
                }`}
              >
                {isSendingThis && (
                  <div className="mb-3 flex items-center gap-1.5 text-xs font-medium text-indigo-700">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    正在发送激活意向，请稍候...
                  </div>
                )}
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">
                      {t.name}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      添加于 {formatDate(t.addedAt)}
                      {t.lastContactAt && ` · 上次联系 ${formatDate(t.lastContactAt)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {old && t.status === '未联系' && (
                      <span
                        title="超过6个月未更新"
                        className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        长期未联系
                      </span>
                    )}
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        statusBadge[t.status] || 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {t.status || '-'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-gray-400" />
                    <span>
                      {t.experienceYears != null
                        ? `${t.experienceYears} 年经验`
                        : '-'}
                      {t.expectedSalaryMin && t.expectedSalaryMax
                        ? ` · ${t.expectedSalaryMin}-${t.expectedSalaryMax}K`
                        : t.expectedSalaryMin
                        ? ` · ${t.expectedSalaryMin}K+`
                        : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-gray-400" />
                    <span>原职位：{t.originalPositionName || '-'}</span>
                  </div>
                  {(t.currentPosition || t.currentCompany) && (
                    <div className="text-xs text-gray-500">
                      当前：{t.currentPosition || ''}
                      {t.currentPosition && t.currentCompany ? ' @ ' : ''}
                      {t.currentCompany || ''}
                    </div>
                  )}
                  {t.rejectStage && (
                    <div className="text-xs text-rose-600">
                      淘汰阶段：{t.rejectStage}
                      {t.rejectReason ? ` · ${t.rejectReason}` : ''}
                    </div>
                  )}
                </div>

                {Array.isArray(t.skills) && t.skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {t.skills.map((s, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex items-center gap-2 flex-wrap">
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
            )
          })}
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
