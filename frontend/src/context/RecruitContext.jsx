import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import axios from 'axios'

const API_BASE = '/api'
const RecruitContext = createContext()

export const RecruitProvider = ({ children }) => {
  const [positions, setPositions] = useState([])
  const [candidates, setCandidates] = useState([])
  const [interviews, setInterviews] = useState([])
  const [talents, setTalents] = useState([])
  const [reminders, setReminders] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(false)

  const fetchPositions = useCallback(async (filters = {}) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const res = await axios.get(`${API_BASE}/positions?${params}`)
      setPositions(res.data.data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [])

  const fetchCandidates = useCallback(async (filters = {}) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const res = await axios.get(`${API_BASE}/candidates?${params}`)
      setCandidates(res.data.data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [])

  const fetchInterviews = useCallback(async (filters = {}) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const res = await axios.get(`${API_BASE}/interviews?${params}`)
      setInterviews(res.data.data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [])

  const fetchTalents = useCallback(async (filters = {}) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
      const res = await axios.get(`${API_BASE}/talent-pool?${params}`)
      setTalents(res.data.data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [])

  const fetchStats = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/dashboard/stats`)
      setStats(res.data.data)
    } catch (err) { console.error(err) }
  }, [])

  const fetchReminders = useCallback(async () => {
    setLoading(true)
    try {
      const res = await axios.get(`${API_BASE}/dashboard/reminders`)
      setReminders(res.data.data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }, [])

  const contactTalent = async (id) => {
    const res = await axios.post(`${API_BASE}/talent-pool/${id}/contact`)
    if (!res.data?.success) {
      throw new Error(res.data?.message || '操作失败')
    }
    await fetchTalents()
    await fetchReminders()
    await fetchStats()
    return res.data
  }

  const activateTalent = async (id) => {
    let responseData = null
    try {
      const res = await axios.post(`${API_BASE}/talent-pool/${id}/activate`)
      responseData = res.data
    } catch (err) {
      if (err.response?.data) {
        throw new Error(err.response.data.message || '激活意向发送失败')
      }
      throw new Error(err.message || '激活意向发送失败')
    }

    if (!responseData || responseData.success !== true || responseData.verdict !== 'SUCCESS') {
      throw new Error(responseData?.message || '激活意向发送失败或结果不明确')
    }

    await fetchTalents()
    await fetchReminders()
    await fetchStats()
    return responseData
  }

  const createCandidateFromTalent = async (talentId, positionId) => {
    let responseData = null
    try {
      const res = await axios.post(`${API_BASE}/talent-pool/${talentId}/create-candidate`, { positionId })
      responseData = res.data
    } catch (err) {
      if (err.response?.data) {
        throw new Error(err.response.data.message || '创建候选人失败')
      }
      throw new Error(err.message || '创建候选人失败')
    }

    if (!responseData || responseData.success !== true || responseData.verdict !== 'SUCCESS') {
      throw new Error(responseData?.message || '创建候选人失败或结果不明确')
    }

    await fetchCandidates()
    await fetchTalents()
    await fetchReminders()
    await fetchStats()
    return responseData
  }

  const createPosition = async (data) => {
    const res = await axios.post(`${API_BASE}/positions`, data)
    await fetchPositions()
    return res.data
  }

  const createCandidate = async (data) => {
    const res = await axios.post(`${API_BASE}/candidates`, data)
    await fetchCandidates()
    return res.data
  }

  const advanceCandidate = async (id, operator) => {
    await axios.post(`${API_BASE}/candidates/${id}/advance`, { operator })
    await fetchCandidates()
  }

  const rollbackCandidate = async (id) => {
    await axios.post(`${API_BASE}/candidates/${id}/rollback`)
    await fetchCandidates()
  }

  const rejectCandidate = async (id, data) => {
    await axios.post(`${API_BASE}/candidates/${id}/reject`, data)
    await fetchCandidates()
  }

  const createInterview = async (data) => {
    const res = await axios.post(`${API_BASE}/interviews`, data)
    await fetchInterviews()
    return res.data
  }

  const submitEvaluation = async (id, data) => {
    await axios.post(`${API_BASE}/interviews/${id}/submit-evaluation`, data)
    await fetchInterviews()
  }

  useEffect(() => {
    fetchPositions()
    fetchCandidates()
    fetchInterviews()
    fetchTalents()
    fetchStats()
    fetchReminders()
  }, [fetchPositions, fetchCandidates, fetchInterviews, fetchTalents, fetchStats, fetchReminders])

  return (
    <RecruitContext.Provider value={{
      positions, candidates, interviews, talents, reminders, stats, loading,
      fetchPositions, fetchCandidates, fetchInterviews, fetchTalents, fetchStats, fetchReminders,
      createPosition, createCandidate, advanceCandidate, rollbackCandidate, rejectCandidate,
      createInterview, submitEvaluation, contactTalent, activateTalent, createCandidateFromTalent
    }}>
      {children}
    </RecruitContext.Provider>
  )
}

export const useRecruit = () => useContext(RecruitContext)
