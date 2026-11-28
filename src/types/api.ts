export interface ApiResponse<T> {
  success: true
  data: T
  meta?: { page: number; size: number; total: number }
}

export interface ApiError {
  success: false
  error: { code: string; message: string }
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  access_token: string
  token_type: string
}

export interface Professor {
  id: string
  email: string
  name: string
}

export interface Unit {
  id: string
  professorId: string
  title: string
  description?: string
  createdAt: string
}

export interface Session {
  id: string
  title: string
  unitIds: string[]
  scheduledAt: string
  joinCode: string
  joinUrl: string
  status: 'READY' | 'ACTIVE' | 'ENDED'
  participantCount?: number
  professorId?: string
  createdAt?: string
  startedAt?: string
  endedAt?: string | null
}

export interface JoinRequest {
  joinCode: string
}

export interface JoinResponse {
  anonToken: string
  sessionId: string
  sessionTitle: string
  nickname: string
}

export interface Question {
  id: string
  content: string
  clusterId: string | null
  status: 'OPEN' | 'ANSWERED' | 'HIDDEN'
  aiStatus: 'PENDING' | 'DONE' | 'FAILED'
  upvoteCount: number
  answerContent?: string
  createdAt: string
  isUpvoted?: boolean
}

export interface Cluster {
  id: string
  sessionId: string
  title: string
  summary: string
  questionCount: number
  uniqueStudentCount: number
  confusionScore: number
  rank: number
}

export interface TopCluster {
  rank: number
  clusterId: string
  title: string
  summary: string
  questionCount: number
  uniqueStudentCount: number
  confusionScore: number
  sampleQuestions: string[]
  unitId?: string
}

export interface TopClustersResponse {
  updatedAt: string
  items: TopCluster[]
}

export interface ClusterDetail extends Cluster {
  questions: Question[]
}

export interface SessionStats {
  participantCount: number
  questionCount: number
  answeredCount: number
  answerRate: number
  upvoteCount: number
  clusterCount: number
  aiStatus: { done: number; pending: number; failed: number }
}

export interface TimelinePoint {
  minute: string
  count: number
}

export interface PriorConcept {
  unitId: string
  title: string
  score: number
}

export interface SessionReport {
  sessionId: string
  title: string
  participantCount: number
  questionCount: number
  aiFailedCount: number
  topClusters: { title: string; questionCount: number; clusterId: string; confusionScore: number }[]
  createdAt: string
  endedAt: string
}

export interface Supplement {
  id: string
  unitId: string
  explanation: string
  examples: string[]
  checkQuestion: string
  distributed: boolean
  createdAt: string
}

export interface ConceptScore {
  professorId: string
  unitId: string
  questionCount: number
  uniqueStudentCount: number
  unresolvedRatio: number
  score: number
  updatedAt: string
}

export interface ExplanationDraft {
  id: string
  style: 'SIMPLE' | 'ANALOGY' | 'EXAMPLE' | 'STEP'
  version: number
  isEdited: boolean
  content: {
    headline: string
    explanation: string
    example: string
    checkQuestion: string
  }
}

export interface Job {
  jobId: string
  type: string
  status: 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED'
  resultId: string | null
  error: string | null
}

export interface WsMessage {
  event: string
  data: Record<string, unknown>
  ts: string
}
