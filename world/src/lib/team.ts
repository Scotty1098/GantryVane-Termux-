import { loadJson, saveJson, uid } from './storage'

export type TeamRole = 'member' | 'manager'
export type IdeaStatus = 'New' | 'Under Review' | 'Approved for Research' | 'Archived'

export type IdeaComment = {
  id: string
  text: string
  createdAt: number
}

export type TeamIdea = {
  id: string
  title: string
  body: string
  status: IdeaStatus
  comments: IdeaComment[]
  createdAt: number
}

export const IDEA_STATUSES: IdeaStatus[] = ['New', 'Under Review', 'Approved for Research', 'Archived']

const ROLE_KEY = 'fl-role'
const IDEAS_KEY = 'fl-team-ideas'

export function loadRole(): TeamRole {
  return loadJson<TeamRole>(ROLE_KEY, 'member')
}

export function saveRole(role: TeamRole): void {
  saveJson(ROLE_KEY, role)
}

export function loadIdeas(): TeamIdea[] {
  return loadJson<TeamIdea[]>(IDEAS_KEY, [])
}

export function saveIdeas(ideas: TeamIdea[]): void {
  saveJson(IDEAS_KEY, ideas)
}

export function createIdea(title: string, body: string): TeamIdea {
  return {
    id: uid('idea'),
    title,
    body,
    status: 'New',
    comments: [],
    createdAt: Date.now(),
  }
}
