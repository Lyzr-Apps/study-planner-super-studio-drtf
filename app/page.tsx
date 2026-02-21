'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { IoMdHome, IoMdCalendar, IoMdTime, IoMdPerson, IoMdChatbubbles, IoMdAdd, IoMdClose, IoMdSend, IoMdMenu } from 'react-icons/io'
import { HiOutlineAcademicCap, HiOutlineBriefcase, HiOutlineClock, HiOutlineCalendar, HiOutlineChartBar, HiOutlineSparkles, HiOutlineLightBulb, HiOutlineCheck, HiOutlineExclamation, HiOutlineTrash } from 'react-icons/hi'
import { FiRefreshCw, FiChevronRight, FiChevronLeft } from 'react-icons/fi'

// ==================== TYPES ====================

interface Course {
  id: string
  name: string
  difficulty: number
  examDate: string
  assignments: { title: string; dueDate: string; type: string }[]
}

interface Commitment {
  id: string
  name: string
  day: string
  startTime: string
  endTime: string
}

interface Preferences {
  peakHours: string[]
  breakDuration: number
  sessionLength: number
}

interface ProfileData {
  courses: Course[]
  commitments: Commitment[]
  preferences: Preferences
}

interface TimeBlock {
  start_time: string
  end_time: string
  task: string
  course: string
  priority: string
  type: string
  duration_minutes: number
}

interface Deadline {
  title: string
  course: string
  due_date: string
  type: string
  priority: string
  days_remaining: number
}

interface WeeklyBalance {
  study_percentage: number
  business_percentage: number
  break_percentage: number
}

interface CalendarSync {
  total_events_created: number
  conflicts_found: number
  sync_status: string
}

interface PlanData {
  daily_schedule: TimeBlock[]
  weekly_overview: { day: string; blocks: TimeBlock[] }[]
  deadlines: Deadline[]
  weekly_balance: WeeklyBalance
  calendar_sync: CalendarSync
  summary: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  schedule_changes?: { action: string; event_title: string; details: string }[]
  study_tips?: string[]
  timestamp: Date
}

// ==================== CONSTANTS ====================

const AGENT_IDS = {
  MANAGER: '69995c6e1b86f70befdb22e1',
  OPTIMIZER: '69995c35a63b170a3b816ff1',
  CHAT: '69995c570ab3a50ca24853b7',
  CALENDAR: '69995c56bdf6b4ca4c1beda5',
}

const AGENTS_INFO = [
  { id: AGENT_IDS.MANAGER, name: 'Study Plan Coordinator', purpose: 'Orchestrates all agents to build your optimized plan' },
  { id: AGENT_IDS.OPTIMIZER, name: 'Schedule Optimizer', purpose: 'Optimizes time blocks based on priorities and energy' },
  { id: AGENT_IDS.CHAT, name: 'Planner Chat', purpose: 'Conversational plan adjustments and study tips' },
  { id: AGENT_IDS.CALENDAR, name: 'Calendar Sync', purpose: 'Syncs events with your calendar' },
]

const DEFAULT_PROFILE: ProfileData = {
  courses: [],
  commitments: [],
  preferences: {
    peakHours: ['morning'],
    breakDuration: 15,
    sessionLength: 45,
  },
}

const SAMPLE_PLAN: PlanData = {
  daily_schedule: [
    { start_time: '08:00', end_time: '09:30', task: 'Data Structures - Linked Lists Review', course: 'Data Structures', priority: 'high', type: 'study', duration_minutes: 90 },
    { start_time: '09:30', end_time: '09:45', task: 'Short Break', course: '', priority: 'low', type: 'break', duration_minutes: 15 },
    { start_time: '09:45', end_time: '11:15', task: 'Linear Algebra - Matrix Operations', course: 'Linear Algebra', priority: 'medium', type: 'study', duration_minutes: 90 },
    { start_time: '11:15', end_time: '12:00', task: 'Startup Meeting - Product Review', course: '', priority: 'high', type: 'business', duration_minutes: 45 },
    { start_time: '12:00', end_time: '12:45', task: 'Lunch Break', course: '', priority: 'low', type: 'break', duration_minutes: 45 },
    { start_time: '12:45', end_time: '14:15', task: 'Machine Learning - Neural Networks', course: 'Machine Learning', priority: 'high', type: 'study', duration_minutes: 90 },
    { start_time: '14:15', end_time: '14:30', task: 'Short Break', course: '', priority: 'low', type: 'break', duration_minutes: 15 },
    { start_time: '14:30', end_time: '16:00', task: 'Data Structures - Assignment #3', course: 'Data Structures', priority: 'high', type: 'study', duration_minutes: 90 },
    { start_time: '16:00', end_time: '17:00', task: 'Investor Deck Preparation', course: '', priority: 'medium', type: 'business', duration_minutes: 60 },
  ],
  weekly_overview: [
    { day: 'Monday', blocks: [
      { start_time: '08:00', end_time: '09:30', task: 'Data Structures', course: 'Data Structures', priority: 'high', type: 'study', duration_minutes: 90 },
      { start_time: '10:00', end_time: '11:30', task: 'Linear Algebra', course: 'Linear Algebra', priority: 'medium', type: 'study', duration_minutes: 90 },
      { start_time: '13:00', end_time: '14:00', task: 'Startup Meeting', course: '', priority: 'high', type: 'business', duration_minutes: 60 },
      { start_time: '14:30', end_time: '16:00', task: 'Machine Learning', course: 'Machine Learning', priority: 'high', type: 'study', duration_minutes: 90 },
    ]},
    { day: 'Tuesday', blocks: [
      { start_time: '08:00', end_time: '09:30', task: 'Machine Learning Lab', course: 'Machine Learning', priority: 'high', type: 'study', duration_minutes: 90 },
      { start_time: '10:00', end_time: '11:00', task: 'Product Development', course: '', priority: 'medium', type: 'business', duration_minutes: 60 },
      { start_time: '13:00', end_time: '14:30', task: 'Data Structures', course: 'Data Structures', priority: 'high', type: 'study', duration_minutes: 90 },
    ]},
    { day: 'Wednesday', blocks: [
      { start_time: '08:00', end_time: '09:30', task: 'Linear Algebra', course: 'Linear Algebra', priority: 'medium', type: 'study', duration_minutes: 90 },
      { start_time: '10:00', end_time: '11:30', task: 'Data Structures', course: 'Data Structures', priority: 'high', type: 'study', duration_minutes: 90 },
      { start_time: '14:00', end_time: '15:30', task: 'Machine Learning', course: 'Machine Learning', priority: 'high', type: 'study', duration_minutes: 90 },
    ]},
    { day: 'Thursday', blocks: [
      { start_time: '08:00', end_time: '09:30', task: 'Machine Learning', course: 'Machine Learning', priority: 'high', type: 'study', duration_minutes: 90 },
      { start_time: '10:00', end_time: '11:00', task: 'Investor Prep', course: '', priority: 'medium', type: 'business', duration_minutes: 60 },
      { start_time: '13:00', end_time: '14:30', task: 'Linear Algebra', course: 'Linear Algebra', priority: 'medium', type: 'study', duration_minutes: 90 },
    ]},
    { day: 'Friday', blocks: [
      { start_time: '08:00', end_time: '09:30', task: 'Data Structures Review', course: 'Data Structures', priority: 'high', type: 'study', duration_minutes: 90 },
      { start_time: '10:00', end_time: '11:30', task: 'Machine Learning Project', course: 'Machine Learning', priority: 'high', type: 'study', duration_minutes: 90 },
      { start_time: '13:00', end_time: '14:00', task: 'Startup Sprint Planning', course: '', priority: 'medium', type: 'business', duration_minutes: 60 },
    ]},
    { day: 'Saturday', blocks: [
      { start_time: '09:00', end_time: '10:30', task: 'Exam Prep - Data Structures', course: 'Data Structures', priority: 'high', type: 'study', duration_minutes: 90 },
      { start_time: '11:00', end_time: '12:00', task: 'Product Demo Prep', course: '', priority: 'medium', type: 'business', duration_minutes: 60 },
    ]},
    { day: 'Sunday', blocks: [
      { start_time: '10:00', end_time: '11:30', task: 'Linear Algebra Review', course: 'Linear Algebra', priority: 'medium', type: 'study', duration_minutes: 90 },
      { start_time: '14:00', end_time: '15:00', task: 'Weekly Planning', course: '', priority: 'low', type: 'business', duration_minutes: 60 },
    ]},
  ],
  deadlines: [
    { title: 'Data Structures Midterm', course: 'Data Structures', due_date: '2026-03-05', type: 'exam', priority: 'high', days_remaining: 12 },
    { title: 'ML Neural Network Assignment', course: 'Machine Learning', due_date: '2026-02-28', type: 'assignment', priority: 'high', days_remaining: 7 },
    { title: 'Linear Algebra Problem Set 4', course: 'Linear Algebra', due_date: '2026-02-25', type: 'assignment', priority: 'medium', days_remaining: 4 },
    { title: 'Startup Pitch Deck', course: '', due_date: '2026-03-10', type: 'project', priority: 'medium', days_remaining: 17 },
    { title: 'ML Final Project Proposal', course: 'Machine Learning', due_date: '2026-03-15', type: 'project', priority: 'high', days_remaining: 22 },
  ],
  weekly_balance: { study_percentage: 55, business_percentage: 25, break_percentage: 20 },
  calendar_sync: { total_events_created: 28, conflicts_found: 2, sync_status: 'synced' },
  summary: 'Your week is optimized around your peak morning hours with intensive study blocks for Data Structures and Machine Learning. Business commitments are clustered in late morning and afternoon slots to preserve deep focus time. Breaks are strategically placed after every 90-minute session to maintain cognitive performance.',
}

const SAMPLE_PROFILE: ProfileData = {
  courses: [
    { id: '1', name: 'Data Structures', difficulty: 4, examDate: '2026-03-05', assignments: [{ title: 'Assignment #3 - Trees', dueDate: '2026-02-26', type: 'assignment' }] },
    { id: '2', name: 'Machine Learning', difficulty: 5, examDate: '2026-04-01', assignments: [{ title: 'Neural Network Project', dueDate: '2026-02-28', type: 'project' }] },
    { id: '3', name: 'Linear Algebra', difficulty: 3, examDate: '2026-03-20', assignments: [{ title: 'Problem Set 4', dueDate: '2026-02-25', type: 'assignment' }] },
  ],
  commitments: [
    { id: '1', name: 'Startup Team Meeting', day: 'Monday', startTime: '13:00', endTime: '14:00' },
    { id: '2', name: 'Product Development', day: 'Tuesday', startTime: '10:00', endTime: '11:00' },
  ],
  preferences: { peakHours: ['morning', 'afternoon'], breakDuration: 15, sessionLength: 90 },
}

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const PEAK_HOUR_OPTIONS = ['morning', 'afternoon', 'evening', 'night']
const SESSION_LENGTH_OPTIONS = [25, 45, 60, 90]

// ==================== HELPERS ====================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getPriorityColor(priority: string): string {
  switch (priority?.toLowerCase()) {
    case 'high': return 'bg-red-500/20 text-red-400 border-red-500/30'
    case 'medium': return 'bg-amber-500/20 text-amber-400 border-amber-500/30'
    case 'low': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    default: return 'bg-muted text-muted-foreground'
  }
}

function getTypeColor(type: string): string {
  switch (type?.toLowerCase()) {
    case 'study': return 'border-l-emerald-400'
    case 'business': return 'border-l-teal-400'
    case 'break': return 'border-l-cyan-400'
    case 'exam': return 'border-l-red-400'
    default: return 'border-l-muted-foreground'
  }
}

function getTypeBgColor(type: string): string {
  switch (type?.toLowerCase()) {
    case 'study': return 'bg-emerald-500/10'
    case 'business': return 'bg-teal-500/10'
    case 'break': return 'bg-cyan-500/10'
    case 'exam': return 'bg-red-500/10'
    default: return 'bg-muted/30'
  }
}

function getUrgencyLabel(daysRemaining: number): { label: string; color: string } {
  if (daysRemaining <= 3) return { label: 'Critical', color: 'bg-red-500/20 text-red-400 border-red-500/30' }
  if (daysRemaining <= 7) return { label: 'Urgent', color: 'bg-amber-500/20 text-amber-400 border-amber-500/30' }
  if (daysRemaining <= 14) return { label: 'Moderate', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' }
  return { label: 'Low', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' }
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 11)
}

// ==================== ERROR BOUNDARY ====================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ==================== SIDEBAR COMPONENT ====================

function AppSidebar({ activeScreen, setActiveScreen, sidebarOpen, setSidebarOpen, activeAgentId }: {
  activeScreen: string
  setActiveScreen: (s: string) => void
  sidebarOpen: boolean
  setSidebarOpen: (b: boolean) => void
  activeAgentId: string | null
}) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: IoMdHome },
    { id: 'weekly', label: 'Weekly View', icon: IoMdCalendar },
    { id: 'deadlines', label: 'Deadlines', icon: IoMdTime },
    { id: 'profile', label: 'Profile', icon: IoMdPerson },
    { id: 'chat', label: 'Chat', icon: IoMdChatbubbles },
  ]

  return (
    <aside className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-border bg-card transition-all duration-300 ${sidebarOpen ? 'w-56' : 'w-16'} lg:relative`}>
      <div className="flex items-center h-16 px-4 border-b border-border gap-2">
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1.5 rounded-md hover:bg-secondary transition-colors">
          {sidebarOpen ? <FiChevronLeft className="w-5 h-5 text-foreground" /> : <FiChevronRight className="w-5 h-5 text-foreground" />}
        </button>
        {sidebarOpen && (
          <div className="flex items-center gap-2 overflow-hidden">
            <HiOutlineAcademicCap className="w-6 h-6 text-emerald-400 flex-shrink-0" />
            <span className="font-bold text-lg tracking-tight whitespace-nowrap">StudyFlow</span>
          </div>
        )}
      </div>
      <nav className="flex-1 py-4 space-y-1 px-2">
        {navItems.map(item => {
          const Icon = item.icon
          const isActive = activeScreen === item.id
          return (
            <button key={item.id} onClick={() => { setActiveScreen(item.id); if (typeof window !== 'undefined' && window.innerWidth < 1024) setSidebarOpen(false) }} className={`flex items-center w-full gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${isActive ? 'bg-emerald-500/15 text-emerald-400' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}>
              <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-emerald-400' : ''}`} />
              {sidebarOpen && <span className="whitespace-nowrap">{item.label}</span>}
            </button>
          )
        })}
      </nav>
      {sidebarOpen && (
        <div className="p-3 border-t border-border">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2 px-1">Agents</div>
          {AGENTS_INFO.map(agent => (
            <div key={agent.id} className="flex items-center gap-2 px-1 py-1">
              <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
              <span className="text-[11px] text-muted-foreground truncate" title={agent.purpose}>{agent.name}</span>
            </div>
          ))}
        </div>
      )}
    </aside>
  )
}

// ==================== DASHBOARD SCREEN ====================

function DashboardScreen({ plan, loading, statusMessage, onGenerate, showSample, activeAgentId }: {
  plan: PlanData | null
  loading: boolean
  statusMessage: string
  onGenerate: () => void
  showSample: boolean
  activeAgentId: string | null
}) {
  const displayPlan = showSample ? SAMPLE_PLAN : plan
  const dailySchedule = Array.isArray(displayPlan?.daily_schedule) ? displayPlan.daily_schedule : []
  const deadlines = Array.isArray(displayPlan?.deadlines) ? displayPlan.deadlines : []
  const balance = displayPlan?.weekly_balance
  const calSync = displayPlan?.calendar_sync
  const summary = displayPlan?.summary ?? ''

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Your optimized study schedule at a glance</p>
        </div>
        <Button onClick={onGenerate} disabled={loading} className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-900/30 transition-all duration-200">
          {loading ? (
            <span className="flex items-center gap-2"><FiRefreshCw className="w-4 h-4 animate-spin" /> Generating...</span>
          ) : (
            <span className="flex items-center gap-2"><HiOutlineSparkles className="w-4 h-4" /> Generate Study Plan</span>
          )}
        </Button>
      </div>

      {statusMessage && (
        <div className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm ${statusMessage.includes('Failed') || statusMessage.includes('error') ? 'bg-red-500/10 text-red-400 border border-red-500/20' : statusMessage.includes('success') ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-muted text-muted-foreground border border-border'}`}>
          {statusMessage.includes('success') ? <HiOutlineCheck className="w-4 h-4 flex-shrink-0" /> : statusMessage.includes('Failed') ? <HiOutlineExclamation className="w-4 h-4 flex-shrink-0" /> : <FiRefreshCw className="w-4 h-4 animate-spin flex-shrink-0" />}
          {statusMessage}
        </div>
      )}

      {activeAgentId && (
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-sm">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-emerald-400">{AGENTS_INFO.find(a => a.id === activeAgentId)?.name ?? 'Agent'} is working...</span>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <Skeleton key={i} className="h-20 w-full rounded-lg" />
            ))}
          </div>
          <div className="space-y-4">
            <Skeleton className="h-48 w-full rounded-lg" />
            <Skeleton className="h-36 w-full rounded-lg" />
          </div>
        </div>
      )}

      {!loading && !displayPlan && (
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <HiOutlineCalendar className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Study Plan Yet</h3>
            <p className="text-muted-foreground text-sm text-center max-w-md mb-6">Set up your courses and commitments in the Profile tab, then click Generate Study Plan to create your optimized schedule.</p>
            <Button onClick={onGenerate} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <HiOutlineSparkles className="w-4 h-4 mr-2" /> Generate Your First Plan
            </Button>
          </CardContent>
        </Card>
      )}

      {!loading && displayPlan && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {summary && (
              <Card className="shadow-md">
                <CardContent className="pt-5 pb-4">
                  <div className="flex items-start gap-3">
                    <HiOutlineLightBulb className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-muted-foreground leading-relaxed">{renderMarkdown(summary)}</div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <HiOutlineClock className="w-5 h-5 text-emerald-400" />
                Today&apos;s Schedule
              </h2>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Study</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-teal-400" /> Business</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Break</span>
              </div>
            </div>

            <div className="space-y-2">
              {dailySchedule.map((block, idx) => (
                <Card key={idx} className={`border-l-4 ${getTypeColor(block?.type)} shadow-md hover:shadow-lg transition-shadow duration-200`}>
                  <CardContent className="py-3 px-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="text-xs text-muted-foreground font-mono whitespace-nowrap w-24 flex-shrink-0">
                          {block?.start_time ?? ''} - {block?.end_time ?? ''}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{block?.task ?? 'Untitled'}</p>
                          {block?.course && <p className="text-xs text-muted-foreground mt-0.5">{block.course}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge variant="outline" className={`text-[10px] px-1.5 py-0.5 ${getPriorityColor(block?.priority)}`}>
                          {block?.priority ?? ''}
                        </Badge>
                        <Badge variant="outline" className={`text-[10px] px-1.5 py-0.5 ${getTypeBgColor(block?.type)} border-transparent`}>
                          {(block?.duration_minutes ?? 0)}m
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {dailySchedule.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-8">No schedule blocks for today.</p>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <Card className="shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <IoMdTime className="w-4 h-4 text-emerald-400" />
                  Upcoming Deadlines
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-0">
                {deadlines.slice(0, 5).map((dl, idx) => {
                  const urgency = getUrgencyLabel(dl?.days_remaining ?? 999)
                  return (
                    <div key={idx} className="flex items-center justify-between gap-2 py-1.5">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{dl?.title ?? ''}</p>
                        <p className="text-xs text-muted-foreground">{dl?.course || 'General'}</p>
                      </div>
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0.5 flex-shrink-0 ${urgency.color}`}>
                        {dl?.days_remaining ?? 0}d
                      </Badge>
                    </div>
                  )
                })}
                {deadlines.length === 0 && <p className="text-xs text-muted-foreground text-center py-3">No deadlines tracked.</p>}
              </CardContent>
            </Card>

            <Card className="shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <HiOutlineChartBar className="w-4 h-4 text-emerald-400" />
                  Weekly Balance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-0">
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Study</span>
                      <span className="text-muted-foreground">{balance?.study_percentage ?? 0}%</span>
                    </div>
                    <Progress value={balance?.study_percentage ?? 0} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-teal-400" /> Business</span>
                      <span className="text-muted-foreground">{balance?.business_percentage ?? 0}%</span>
                    </div>
                    <Progress value={balance?.business_percentage ?? 0} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-cyan-400" /> Breaks</span>
                      <span className="text-muted-foreground">{balance?.break_percentage ?? 0}%</span>
                    </div>
                    <Progress value={balance?.break_percentage ?? 0} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <HiOutlineCalendar className="w-4 h-4 text-emerald-400" />
                  Calendar Sync
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-secondary/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-emerald-400">{calSync?.total_events_created ?? 0}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">Events Created</p>
                  </div>
                  <div className="bg-secondary/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-amber-400">{calSync?.conflicts_found ?? 0}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">Conflicts</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-3 text-xs">
                  <div className={`w-2 h-2 rounded-full ${calSync?.sync_status === 'synced' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                  <span className="text-muted-foreground capitalize">{calSync?.sync_status ?? 'Not synced'}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

// ==================== PROFILE SCREEN ====================

function ProfileScreen({ profile, setProfile, onSave }: {
  profile: ProfileData
  setProfile: React.Dispatch<React.SetStateAction<ProfileData>>
  onSave: () => void
}) {
  const [newCourseName, setNewCourseName] = useState('')
  const [newCommitmentName, setNewCommitmentName] = useState('')
  const [newAssignment, setNewAssignment] = useState<{ courseId: string; title: string; dueDate: string; type: string }>({ courseId: '', title: '', dueDate: '', type: 'assignment' })
  const [saveStatus, setSaveStatus] = useState('')

  const addCourse = () => {
    if (!newCourseName.trim()) return
    setProfile(prev => ({
      ...prev,
      courses: [...prev.courses, { id: generateId(), name: newCourseName.trim(), difficulty: 3, examDate: '', assignments: [] }],
    }))
    setNewCourseName('')
  }

  const removeCourse = (id: string) => {
    setProfile(prev => ({ ...prev, courses: prev.courses.filter(c => c.id !== id) }))
  }

  const updateCourse = (id: string, field: string, value: string | number) => {
    setProfile(prev => ({
      ...prev,
      courses: prev.courses.map(c => c.id === id ? { ...c, [field]: value } : c),
    }))
  }

  const addAssignment = () => {
    if (!newAssignment.courseId || !newAssignment.title.trim() || !newAssignment.dueDate) return
    setProfile(prev => ({
      ...prev,
      courses: prev.courses.map(c =>
        c.id === newAssignment.courseId
          ? { ...c, assignments: [...c.assignments, { title: newAssignment.title.trim(), dueDate: newAssignment.dueDate, type: newAssignment.type }] }
          : c
      ),
    }))
    setNewAssignment({ courseId: '', title: '', dueDate: '', type: 'assignment' })
  }

  const removeAssignment = (courseId: string, aIdx: number) => {
    setProfile(prev => ({
      ...prev,
      courses: prev.courses.map(c =>
        c.id === courseId
          ? { ...c, assignments: c.assignments.filter((_, i) => i !== aIdx) }
          : c
      ),
    }))
  }

  const addCommitment = () => {
    if (!newCommitmentName.trim()) return
    setProfile(prev => ({
      ...prev,
      commitments: [...prev.commitments, { id: generateId(), name: newCommitmentName.trim(), day: 'Monday', startTime: '09:00', endTime: '10:00' }],
    }))
    setNewCommitmentName('')
  }

  const removeCommitment = (id: string) => {
    setProfile(prev => ({ ...prev, commitments: prev.commitments.filter(c => c.id !== id) }))
  }

  const updateCommitment = (id: string, field: string, value: string) => {
    setProfile(prev => ({
      ...prev,
      commitments: prev.commitments.map(c => c.id === id ? { ...c, [field]: value } : c),
    }))
  }

  const togglePeakHour = (hour: string) => {
    setProfile(prev => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        peakHours: prev.preferences.peakHours.includes(hour)
          ? prev.preferences.peakHours.filter(h => h !== hour)
          : [...prev.preferences.peakHours, hour],
      },
    }))
  }

  const handleSave = () => {
    onSave()
    setSaveStatus('Profile saved successfully!')
    const timer = setTimeout(() => setSaveStatus(''), 3000)
    return () => clearTimeout(timer)
  }

  return (
    <ScrollArea className="h-[calc(100vh-8rem)]">
      <div className="space-y-6 pr-4 pb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Profile & Preferences</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure your courses, commitments, and study preferences</p>
        </div>

        {saveStatus && (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <HiOutlineCheck className="w-4 h-4" /> {saveStatus}
          </div>
        )}

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <HiOutlineAcademicCap className="w-5 h-5 text-emerald-400" />
              Courses
            </CardTitle>
            <CardDescription>Add your courses with difficulty levels and exam dates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input placeholder="Course name (e.g., Data Structures)" value={newCourseName} onChange={(e) => setNewCourseName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCourse()} className="flex-1" />
              <Button onClick={addCourse} size="sm" variant="outline" className="flex-shrink-0">
                <IoMdAdd className="w-4 h-4 mr-1" /> Add
              </Button>
            </div>

            {profile.courses.map(course => (
              <div key={course.id} className="bg-secondary/30 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-sm">{course.name}</h4>
                  <button onClick={() => removeCourse(course.id)} className="p-1 rounded hover:bg-destructive/20 transition-colors">
                    <HiOutlineTrash className="w-4 h-4 text-muted-foreground hover:text-red-400" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1.5 block">Difficulty (1-5)</Label>
                    <Slider value={[course.difficulty]} onValueChange={(v) => updateCourse(course.id, 'difficulty', v[0])} min={1} max={5} step={1} className="py-1" />
                    <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                      <span>Easy</span>
                      <span className="font-medium text-foreground">{course.difficulty}</span>
                      <span>Hard</span>
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1.5 block">Exam Date</Label>
                    <Input type="date" value={course.examDate} onChange={(e) => updateCourse(course.id, 'examDate', e.target.value)} className="h-8 text-sm" />
                  </div>
                </div>

                {course.assignments.length > 0 && (
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Assignments</Label>
                    {course.assignments.map((a, aIdx) => (
                      <div key={aIdx} className="flex items-center justify-between bg-background/50 rounded px-3 py-1.5 text-xs">
                        <span>{a.title} <span className="text-muted-foreground">({a.type}) - Due: {a.dueDate}</span></span>
                        <button onClick={() => removeAssignment(course.id, aIdx)} className="p-0.5 hover:text-red-400 transition-colors">
                          <IoMdClose className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {profile.courses.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No courses added yet. Add your first course above.</p>
            )}

            {profile.courses.length > 0 && (
              <div className="border-t border-border pt-4">
                <Label className="text-xs text-muted-foreground mb-2 block">Add Assignment to Course</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  <Select value={newAssignment.courseId} onValueChange={(v) => setNewAssignment(prev => ({ ...prev, courseId: v }))}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="Course" /></SelectTrigger>
                    <SelectContent>
                      {profile.courses.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input placeholder="Assignment title" value={newAssignment.title} onChange={(e) => setNewAssignment(prev => ({ ...prev, title: e.target.value }))} className="h-8 text-sm" />
                  <Input type="date" value={newAssignment.dueDate} onChange={(e) => setNewAssignment(prev => ({ ...prev, dueDate: e.target.value }))} className="h-8 text-sm" />
                  <Button onClick={addAssignment} size="sm" variant="outline" className="h-8">
                    <IoMdAdd className="w-3.5 h-3.5 mr-1" /> Add
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <HiOutlineBriefcase className="w-5 h-5 text-teal-400" />
              Business Commitments
            </CardTitle>
            <CardDescription>Add your regular entrepreneurial or extracurricular activities</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input placeholder="Commitment name (e.g., Team Meeting)" value={newCommitmentName} onChange={(e) => setNewCommitmentName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCommitment()} className="flex-1" />
              <Button onClick={addCommitment} size="sm" variant="outline" className="flex-shrink-0">
                <IoMdAdd className="w-4 h-4 mr-1" /> Add
              </Button>
            </div>

            {profile.commitments.map(commitment => (
              <div key={commitment.id} className="bg-secondary/30 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-sm">{commitment.name}</h4>
                  <button onClick={() => removeCommitment(commitment.id)} className="p-1 rounded hover:bg-destructive/20 transition-colors">
                    <HiOutlineTrash className="w-4 h-4 text-muted-foreground hover:text-red-400" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Select value={commitment.day} onValueChange={(v) => updateCommitment(commitment.id, 'day', v)}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DAYS_OF_WEEK.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Input type="time" value={commitment.startTime} onChange={(e) => updateCommitment(commitment.id, 'startTime', e.target.value)} className="h-8 text-sm" />
                  <Input type="time" value={commitment.endTime} onChange={(e) => updateCommitment(commitment.id, 'endTime', e.target.value)} className="h-8 text-sm" />
                </div>
              </div>
            ))}

            {profile.commitments.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No commitments added yet.</p>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <HiOutlineClock className="w-5 h-5 text-cyan-400" />
              Study Preferences
            </CardTitle>
            <CardDescription>Configure your optimal study settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label className="text-xs text-muted-foreground mb-2 block">Peak Study Hours</Label>
              <div className="flex flex-wrap gap-2">
                {PEAK_HOUR_OPTIONS.map(hour => (
                  <button key={hour} onClick={() => togglePeakHour(hour)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 capitalize ${profile.preferences.peakHours.includes(hour) ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-secondary text-muted-foreground border border-transparent hover:border-border'}`}>
                    {hour}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground mb-2 block">Break Duration: {profile.preferences.breakDuration} minutes</Label>
              <Slider value={[profile.preferences.breakDuration]} onValueChange={(v) => setProfile(prev => ({ ...prev, preferences: { ...prev.preferences, breakDuration: v[0] } }))} min={5} max={30} step={5} />
              <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                <span>5 min</span>
                <span>30 min</span>
              </div>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground mb-2 block">Session Length</Label>
              <div className="flex flex-wrap gap-2">
                {SESSION_LENGTH_OPTIONS.map(len => (
                  <button key={len} onClick={() => setProfile(prev => ({ ...prev, preferences: { ...prev.preferences, sessionLength: len } }))} className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${profile.preferences.sessionLength === len ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-secondary text-muted-foreground border border-transparent hover:border-border'}`}>
                    {len} min
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Button onClick={handleSave} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
          <HiOutlineCheck className="w-4 h-4 mr-2" /> Save Profile
        </Button>
      </div>
    </ScrollArea>
  )
}

// ==================== DEADLINES SCREEN ====================

function DeadlinesScreen({ plan, showSample }: { plan: PlanData | null; showSample: boolean }) {
  const displayPlan = showSample ? SAMPLE_PLAN : plan
  const deadlines = Array.isArray(displayPlan?.deadlines) ? displayPlan.deadlines : []
  const [filterType, setFilterType] = useState<string>('all')
  const [filterCourse, setFilterCourse] = useState<string>('all')
  const [sortBy, setSortBy] = useState<string>('days_remaining')

  const uniqueTypes = Array.from(new Set(deadlines.map(d => d?.type).filter(Boolean)))
  const uniqueCourses = Array.from(new Set(deadlines.map(d => d?.course).filter(Boolean)))

  const filteredDeadlines = deadlines
    .filter(d => filterType === 'all' || d?.type === filterType)
    .filter(d => filterCourse === 'all' || d?.course === filterCourse)
    .sort((a, b) => {
      if (sortBy === 'days_remaining') return (a?.days_remaining ?? 999) - (b?.days_remaining ?? 999)
      if (sortBy === 'priority') {
        const pOrder: Record<string, number> = { high: 0, medium: 1, low: 2 }
        return (pOrder[a?.priority ?? 'low'] ?? 2) - (pOrder[b?.priority ?? 'low'] ?? 2)
      }
      return 0
    })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Deadlines Tracker</h1>
        <p className="text-muted-foreground text-sm mt-1">All upcoming deadlines sorted by urgency</p>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground">Type:</Label>
          <div className="flex gap-1 flex-wrap">
            <button onClick={() => setFilterType('all')} className={`px-2.5 py-1 rounded-md text-xs transition-colors ${filterType === 'all' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-secondary text-muted-foreground hover:text-foreground'}`}>All</button>
            {uniqueTypes.map(t => (
              <button key={t} onClick={() => setFilterType(t)} className={`px-2.5 py-1 rounded-md text-xs capitalize transition-colors ${filterType === t ? 'bg-emerald-500/20 text-emerald-400' : 'bg-secondary text-muted-foreground hover:text-foreground'}`}>{t}</button>
            ))}
          </div>
        </div>
        <Separator orientation="vertical" className="h-6 hidden sm:block" />
        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground">Course:</Label>
          <div className="flex gap-1 flex-wrap">
            <button onClick={() => setFilterCourse('all')} className={`px-2.5 py-1 rounded-md text-xs transition-colors ${filterCourse === 'all' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-secondary text-muted-foreground hover:text-foreground'}`}>All</button>
            {uniqueCourses.map(c => (
              <button key={c} onClick={() => setFilterCourse(c)} className={`px-2.5 py-1 rounded-md text-xs transition-colors ${filterCourse === c ? 'bg-emerald-500/20 text-emerald-400' : 'bg-secondary text-muted-foreground hover:text-foreground'}`}>{c}</button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <Label className="text-xs text-muted-foreground">Sort:</Label>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="h-7 text-xs w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="days_remaining">Urgency</SelectItem>
              <SelectItem value="priority">Priority</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredDeadlines.length > 0 ? (
        <div className="space-y-2">
          {filteredDeadlines.map((dl, idx) => {
            const urgency = getUrgencyLabel(dl?.days_remaining ?? 999)
            return (
              <Card key={idx} className="shadow-md hover:shadow-lg transition-shadow duration-200">
                <CardContent className="py-3 px-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className={`w-1.5 h-10 rounded-full flex-shrink-0 ${(dl?.days_remaining ?? 999) <= 3 ? 'bg-red-400' : (dl?.days_remaining ?? 999) <= 7 ? 'bg-amber-400' : (dl?.days_remaining ?? 999) <= 14 ? 'bg-yellow-400' : 'bg-emerald-400'}`} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{dl?.title ?? 'Untitled'}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <span>{dl?.course || 'General'}</span>
                          <span className="text-border">|</span>
                          <span className="capitalize">{dl?.type ?? ''}</span>
                          <span className="text-border">|</span>
                          <span>Due: {dl?.due_date ?? 'TBD'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0.5 ${getPriorityColor(dl?.priority)}`}>{dl?.priority ?? ''}</Badge>
                      <Badge variant="outline" className={`text-[10px] px-2 py-0.5 ${urgency.color}`}>{dl?.days_remaining ?? 0} days</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <IoMdTime className="w-12 h-12 text-muted-foreground mb-3" />
            <h3 className="font-semibold mb-1">No Deadlines</h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm">Generate a study plan from the Dashboard to see your deadlines here.</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ==================== WEEKLY OVERVIEW SCREEN ====================

function WeeklyScreen({ plan, showSample }: { plan: PlanData | null; showSample: boolean }) {
  const displayPlan = showSample ? SAMPLE_PLAN : plan
  const weeklyOverview = Array.isArray(displayPlan?.weekly_overview) ? displayPlan.weekly_overview : []

  const HOURS = Array.from({ length: 14 }, (_, i) => i + 6)

  function parseHour(timeStr: string): number {
    if (!timeStr) return 0
    const parts = timeStr.split(':')
    return parseInt(parts[0] ?? '0', 10)
  }

  function getBlockBg(type: string): string {
    switch (type?.toLowerCase()) {
      case 'study': return 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
      case 'business': return 'bg-teal-500/20 border-teal-500/40 text-teal-300'
      case 'break': return 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
      case 'exam': return 'bg-red-500/20 border-red-500/40 text-red-300'
      default: return 'bg-muted/30 border-border text-muted-foreground'
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Weekly Overview</h1>
        <p className="text-muted-foreground text-sm mt-1">Full week visualization of your scheduled blocks</p>
      </div>

      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500/30 border border-emerald-500/40" /> Study</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-teal-500/30 border border-teal-500/40" /> Business</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-cyan-500/30 border border-cyan-500/40" /> Break</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-500/30 border border-red-500/40" /> Exam</span>
      </div>

      {weeklyOverview.length > 0 ? (
        <ScrollArea className="h-[calc(100vh-14rem)]">
          <div className="min-w-[750px]">
            <div className="grid gap-1 mb-1 sticky top-0 bg-background z-10 pb-1" style={{ gridTemplateColumns: '3.5rem repeat(7, 1fr)' }}>
              <div />
              {DAYS_OF_WEEK.map(day => {
                const dayData = weeklyOverview.find(w => w?.day === day)
                const blockCount = Array.isArray(dayData?.blocks) ? dayData.blocks.length : 0
                return (
                  <div key={day} className="text-xs font-medium text-center p-2 bg-secondary/50 rounded-lg">
                    <div>{day.slice(0, 3)}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">{blockCount} blocks</div>
                  </div>
                )
              })}
            </div>

            {HOURS.map(hour => (
              <div key={hour} className="grid gap-1 min-h-[3.25rem]" style={{ gridTemplateColumns: '3.5rem repeat(7, 1fr)' }}>
                <div className="text-[10px] text-muted-foreground font-mono pt-1 text-right pr-2">{`${hour.toString().padStart(2, '0')}:00`}</div>
                {DAYS_OF_WEEK.map(day => {
                  const dayData = weeklyOverview.find(w => w?.day === day)
                  const blocks = Array.isArray(dayData?.blocks) ? dayData.blocks : []
                  const blocksInHour = blocks.filter(b => parseHour(b?.start_time ?? '') === hour)

                  return (
                    <div key={day} className="relative border border-border/20 rounded-sm min-h-[3.25rem]">
                      {blocksInHour.map((block, bIdx) => {
                        const duration = block?.duration_minutes ?? 60
                        const heightRem = Math.max((duration / 60) * 3.25, 2.5)
                        return (
                          <div key={bIdx} className={`absolute inset-x-0.5 rounded border px-1.5 py-0.5 overflow-hidden z-10 ${getBlockBg(block?.type)}`} style={{ minHeight: `${heightRem}rem`, top: '1px' }}>
                            <p className="text-[10px] font-medium truncate">{block?.task ?? ''}</p>
                            <p className="text-[9px] opacity-70">{block?.start_time ?? ''} - {block?.end_time ?? ''}</p>
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </ScrollArea>
      ) : (
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <IoMdCalendar className="w-12 h-12 text-muted-foreground mb-3" />
            <h3 className="font-semibold mb-1">No Weekly Overview</h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm">Generate a study plan from the Dashboard to see your weekly schedule here.</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ==================== CHAT SCREEN ====================

function ChatScreen({ plan }: { plan: PlanData | null }) {
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [chatMessages])

  const handleSendChat = useCallback(async () => {
    if (!chatInput.trim() || chatLoading) return
    const userContent = chatInput.trim()

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: userContent,
      timestamp: new Date(),
    }
    setChatMessages(prev => [...prev, userMsg])
    setChatInput('')
    setChatLoading(true)

    const contextMessage = plan
      ? `Current schedule context: ${JSON.stringify(plan.daily_schedule?.slice(0, 5))}\n\nUser request: ${userContent}`
      : userContent

    const result = await callAIAgent(contextMessage, AGENT_IDS.CHAT)

    if (result.success) {
      const data = result?.response?.result
      const assistantMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: data?.message ?? 'I processed your request.',
        schedule_changes: Array.isArray(data?.schedule_changes) ? data.schedule_changes : [],
        study_tips: Array.isArray(data?.study_tips) ? data.study_tips : [],
        timestamp: new Date(),
      }
      setChatMessages(prev => [...prev, assistantMsg])
    } else {
      const errorMsg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
      }
      setChatMessages(prev => [...prev, errorMsg])
    }

    setChatLoading(false)
  }, [chatInput, chatLoading, plan])

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      <div className="mb-4">
        <h1 className="text-2xl font-bold tracking-tight">Chat with Planner</h1>
        <p className="text-muted-foreground text-sm mt-1">Ask questions or request adjustments to your study plan</p>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 mb-4 pr-2">
        {chatMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <IoMdChatbubbles className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg mb-2">Start a Conversation</h3>
            <p className="text-muted-foreground text-sm max-w-md mb-6">Ask about your schedule, request changes, or get study tips. Try one of these:</p>
            <div className="flex flex-col gap-2 max-w-sm w-full">
              {[
                'Can you move my Data Structures study to the afternoon?',
                'What study techniques work best for math courses?',
                'I need more break time between sessions.',
              ].map((suggestion, idx) => (
                <button key={idx} onClick={() => setChatInput(suggestion)} className="text-left text-sm bg-secondary/50 rounded-lg px-4 py-2.5 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {chatMessages.map(msg => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-xl px-4 py-3 ${msg.role === 'user' ? 'bg-emerald-600 text-white' : 'bg-secondary'}`}>
              <div className="text-sm leading-relaxed">{renderMarkdown(msg.content)}</div>

              {Array.isArray(msg.schedule_changes) && msg.schedule_changes.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
                  <p className="text-xs font-semibold flex items-center gap-1.5">
                    <HiOutlineCalendar className="w-3.5 h-3.5" /> Schedule Changes
                  </p>
                  {msg.schedule_changes.map((change, cIdx) => (
                    <div key={cIdx} className="bg-background/10 rounded-lg px-3 py-2 text-xs">
                      <span className="font-medium capitalize">{change?.action ?? ''}</span>: {change?.event_title ?? ''}{' '}
                      <span className="opacity-70">- {change?.details ?? ''}</span>
                    </div>
                  ))}
                </div>
              )}

              {Array.isArray(msg.study_tips) && msg.study_tips.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/10 space-y-1.5">
                  <p className="text-xs font-semibold flex items-center gap-1.5">
                    <HiOutlineLightBulb className="w-3.5 h-3.5" /> Study Tips
                  </p>
                  {msg.study_tips.map((tip, tIdx) => (
                    <div key={tIdx} className="flex items-start gap-2 text-xs">
                      <HiOutlineCheck className="w-3 h-3 mt-0.5 flex-shrink-0 text-emerald-300" />
                      <span>{tip ?? ''}</span>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-[10px] mt-2 opacity-50">
                {msg.timestamp instanceof Date ? msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
              </p>
            </div>
          </div>
        ))}

        {chatLoading && (
          <div className="flex justify-start">
            <div className="bg-secondary rounded-xl px-4 py-3 flex items-center gap-2">
              <FiRefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
              <span className="text-sm text-muted-foreground">Thinking...</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2 pt-3 border-t border-border">
        <Input value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendChat() } }} placeholder="Ask about your schedule or request changes..." className="flex-1" disabled={chatLoading} />
        <Button onClick={handleSendChat} disabled={chatLoading || !chatInput.trim()} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4">
          <IoMdSend className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

// ==================== MAIN PAGE COMPONENT ====================

export default function Page() {
  const [activeScreen, setActiveScreen] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [showSample, setShowSample] = useState(false)
  const [loading, setLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const [profile, setProfile] = useState<ProfileData>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('studyflow_profile')
        if (saved) return JSON.parse(saved) as ProfileData
      } catch { /* ignore parse errors */ }
    }
    return DEFAULT_PROFILE
  })

  const [plan, setPlan] = useState<PlanData | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('studyflow_plan')
        if (saved) return JSON.parse(saved) as PlanData
      } catch { /* ignore parse errors */ }
    }
    return null
  })

  const saveProfile = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('studyflow_profile', JSON.stringify(profile))
    }
  }, [profile])

  const handleGeneratePlan = useCallback(async () => {
    setLoading(true)
    setStatusMessage('Optimizing your schedule...')
    setActiveAgentId(AGENT_IDS.MANAGER)

    const message = JSON.stringify({
      courses: profile.courses.map(c => ({
        name: c.name,
        difficulty: c.difficulty,
        exam_date: c.examDate,
        assignments: c.assignments,
      })),
      commitments: profile.commitments.map(c => ({
        name: c.name,
        day: c.day,
        start_time: c.startTime,
        end_time: c.endTime,
      })),
      preferences: {
        peak_hours: profile.preferences.peakHours,
        break_duration_minutes: profile.preferences.breakDuration,
        session_length_minutes: profile.preferences.sessionLength,
      },
    })

    const result = await callAIAgent(message, AGENT_IDS.MANAGER)

    if (result.success) {
      const data = result?.response?.result
      const planData: PlanData = {
        daily_schedule: Array.isArray(data?.daily_schedule) ? data.daily_schedule : [],
        weekly_overview: Array.isArray(data?.weekly_overview) ? data.weekly_overview : [],
        deadlines: Array.isArray(data?.deadlines) ? data.deadlines : [],
        weekly_balance: data?.weekly_balance ?? { study_percentage: 0, business_percentage: 0, break_percentage: 0 },
        calendar_sync: data?.calendar_sync ?? { total_events_created: 0, conflicts_found: 0, sync_status: 'unknown' },
        summary: data?.summary ?? '',
      }
      setPlan(planData)
      if (typeof window !== 'undefined') {
        localStorage.setItem('studyflow_plan', JSON.stringify(planData))
      }
      setStatusMessage('Plan generated successfully!')
    } else {
      setStatusMessage(`Failed to generate plan: ${result?.error ?? 'Unknown error'}. Please try again.`)
    }

    setActiveAgentId(null)
    setLoading(false)
    setTimeout(() => setStatusMessage(''), 5000)
  }, [profile])

  const handleSampleToggle = useCallback((checked: boolean) => {
    setShowSample(checked)
    if (checked) {
      setProfile(SAMPLE_PROFILE)
    }
  }, [])

  const screenLabels: Record<string, string> = {
    dashboard: 'Dashboard',
    weekly: 'Weekly Overview',
    deadlines: 'Deadlines Tracker',
    profile: 'Profile & Preferences',
    chat: 'Chat with Planner',
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {sidebarOpen && (
          <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        <AppSidebar activeScreen={activeScreen} setActiveScreen={setActiveScreen} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} activeAgentId={activeAgentId} />

        <main className="flex-1 min-w-0">
          <header className="h-16 border-b border-border flex items-center justify-between px-6 bg-card/50 backdrop-blur-sm sticky top-0 z-20">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden p-1.5 rounded-md hover:bg-secondary transition-colors">
                <IoMdMenu className="w-5 h-5" />
              </button>
              <h2 className="text-sm font-medium text-muted-foreground">{screenLabels[activeScreen] ?? 'Dashboard'}</h2>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSample} onCheckedChange={handleSampleToggle} />
            </div>
          </header>

          <div className="p-6 max-w-6xl mx-auto">
            {activeScreen === 'dashboard' && (
              <DashboardScreen plan={plan} loading={loading} statusMessage={statusMessage} onGenerate={handleGeneratePlan} showSample={showSample} activeAgentId={activeAgentId} />
            )}
            {activeScreen === 'weekly' && (
              <WeeklyScreen plan={plan} showSample={showSample} />
            )}
            {activeScreen === 'deadlines' && (
              <DeadlinesScreen plan={plan} showSample={showSample} />
            )}
            {activeScreen === 'profile' && (
              <ProfileScreen profile={profile} setProfile={setProfile} onSave={saveProfile} />
            )}
            {activeScreen === 'chat' && (
              <ChatScreen plan={plan} />
            )}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
