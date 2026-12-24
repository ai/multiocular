import { atom, computed, map } from 'nanostores'

import type {
  ChangeId,
  ChangeLogTitle,
  DangerousHTML,
  Dependency,
  DependencyName,
  DependencyVersion,
  Diff,
  DiffOffset,
  DiffSize,
  FilePath,
  Markdown,
  RepositoryURL,
  RowCount
} from './types.ts'

export type StepValue = 'diffs' | 'done' | 'initialize' | 'versions'

export const $step = atom<StepValue>('initialize')

export const UpdateType = {
  MAJOR: 1,
  MINOR: 2,
  PATCH: 3
}

export type UpdateTypeValue = (typeof UpdateType)[keyof typeof UpdateType]

export type Change = {
  after: DependencyVersion
  before: DependencyVersion | false
  direct: boolean
  from: Dependency['from']
  id: ChangeId
  name: DependencyName
  realAfter?: string
  realBefore?: string
  repository?: RepositoryURL
  statusChangedAt: number | undefined
  type: Dependency['type']
  update: UpdateTypeValue
} & (
  | {
      size: DiffSize
      status: 'loaded' | 'reviewed'
    }
  | {
      status: 'loading'
    }
)

export const $changes = atom<Change[]>([])

export type ChangeDiffs = Record<ChangeId, Diff>
export const $diffs = map<ChangeDiffs>({})

export type FileDiff = {
  end: DiffOffset
  name: FilePath
  rows: RowCount
  start: DiffOffset
} & (
  | { oldName: FilePath; status: 'renamed' }
  | { status: 'added' | 'changed' | 'deleted' }
)
export type FileDiffs = FileDiff[]
export type ChangeFileDiffs = Record<ChangeId, FileDiffs>
export const $fileDiffs = map<ChangeFileDiffs>({})

export type ChangeLog = [ChangeLogTitle, Markdown][]
export type ChangeLogs = Record<ChangeId, ChangeLog>
export const $changelogs = map<ChangeLogs>({})

export type ChangeLogHtml = [ChangeLogTitle, DangerousHTML][]
export type ChangeLogHtmls = Record<ChangeId, ChangeLogHtml>
export const $changelogHtmls = map<ChangeLogHtmls>({})

export const $sortedChanges = computed($changes, changes =>
  changes.toSorted((a, b) => {
    if (a.status === 'loading' && b.status !== 'loading') return 1
    if (a.status !== 'loading' && b.status === 'loading') return -1

    if (a.direct && !b.direct) return -1
    if (!a.direct && b.direct) return 1

    if (a.update !== b.update) return a.update - b.update

    return a.id.localeCompare(b.id)
  })
)

export interface ProgressItem {
  id: 'loading' | ChangeId
  part: number
  status: Change['status']
}

export const $progress = computed($sortedChanges, changes => {
  if (changes.length === 0) return []

  let loadingChanges = changes.filter(change => change.status === 'loading')
  let loadedChanges = changes.filter(change => change.status !== 'loading')

  let totalSize = loadedChanges.reduce((sum, change) => sum + change.size, 0)

  let loadingPart = (loadingChanges.length / changes.length) * 100
  let loadedPart = 100 - loadingPart

  let result: ProgressItem[] = []

  for (let change of changes) {
    if (change.status !== 'loading') {
      let part =
        totalSize > 0
          ? (change.size / totalSize) * loadedPart
          : loadedPart / loadedChanges.length
      result.push({
        id: change.id,
        part,
        status: change.status
      })
    }
  }
  if (loadingPart > 0) {
    result.push({
      id: 'loading',
      part: loadingPart,
      status: 'loading'
    })
  }

  return result
})

export function updateChangeStatus(
  id: ChangeId,
  status: Change['status'],
  changedAt: number
): void {
  let change = $changes.get().find(i => i.id === id)
  if (
    change &&
    (!change.statusChangedAt || change.statusChangedAt < changedAt)
  ) {
    updateChange(id, { status, statusChangedAt: changedAt })
  }
}

type ChangeUpdateListener = (id: ChangeId, update: Partial<Change>) => void

let changeUpdateListeners: ChangeUpdateListener[] = []

export function onChangeUpdate(listener: ChangeUpdateListener): void {
  changeUpdateListeners.push(listener)
}

export function updateChange(id: ChangeId, update: Partial<Change>): void {
  $changes.set(
    $changes.get().map(change => {
      if (change.id === id) {
        return { ...change, ...update } as Change
      } else {
        return change
      }
    })
  )
  for (let listener of changeUpdateListeners) {
    listener(id, update)
  }
}

export function getChangeId(
  type: Dependency['type'],
  name: DependencyName,
  before: DependencyVersion | false | undefined,
  after: DependencyVersion
): ChangeId {
  if (before) {
    return `${type}:${name}@${before}>${after}` as ChangeId
  } else {
    return `${type}:${name}@${after}` as ChangeId
  }
}
