import { encodeTrackAudio, encodedFromBlob } from './encodeTrack'
import { supabase } from './supabase'
import { deleteTracks, downloadTrack, uploadTrack } from './trackStorage'

const STASH_DB = 'guitaraki-create'
const STASH_STORE = 'pending'
const STASH_KEY = 'session'
const CREATE_HANDOFF_KEY = 'guitaraki-create-handoff'

export const MAX_CREATE_PROJECTS = 10

export class ProjectLimitError extends Error {
  constructor() {
    super('project_limit')
    this.name = 'ProjectLimitError'
  }
}

export function isProjectLimitError(error: unknown) {
  if (error instanceof ProjectLimitError) return true
  if (!error || typeof error !== 'object' || !('message' in error)) return false
  return String(error.message).includes('project_limit')
}

export type SavedProjectSummary = {
  id: string
  title: string
  updatedAt: string
}

export type SessionTrackInput = {
  id: string
  name: string | null
  source: AudioBuffer
  blob?: Blob
  start: number
  end: number
  volume: number
  muted: boolean
  repeatCount: number
  slots: boolean[]
  looped: boolean
}

export type LoadedTrack = {
  id: string
  name: string | null
  blob: Blob
  start: number
  end: number
  volume: number
  muted: boolean
  repeatCount: number
  slots: boolean[]
  looped: boolean
}

export type LoadedProject = {
  id: string
  title: string
  notes: string
  tracks: LoadedTrack[]
}

export type StashedTrack = {
  id: string
  name: string | null
  blob: Blob
  start: number
  end: number
  volume: number
  muted: boolean
  repeatCount: number
  slots: boolean[]
  looped: boolean
}

export type StashedSession = {
  projectId: string | null
  title: string | null
  notes: string
  tracks: StashedTrack[]
}

type ProjectRow = {
  id: string
  title: string
  notes?: string | null
  updated_at: string
}

type TrackRow = {
  id: string
  position: number
  name?: string | null
  start_sec: number
  end_sec: number
  volume: number
  muted: boolean
  storage_path: string
  repeat_count?: number | null
  slots?: boolean[] | null
  looped?: boolean | null
}

function repeatCountFromRow(value: number | null | undefined) {
  if (!Number.isFinite(value) || value == null || value < 1) return 1
  return Math.floor(value)
}

function slotsFromRow(slots: boolean[] | null | undefined, repeatCount: number) {
  if (!Array.isArray(slots) || slots.length === 0) {
    return Array.from({ length: repeatCount }, () => true)
  }
  return slots.map((filled, index) => (index === 0 ? true : Boolean(filled)))
}

function trackPath(userId: string, projectId: string, trackId: string, ext: string) {
  return `${userId}/${projectId}/${trackId}${ext}`
}

function openStashDb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(STASH_DB, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STASH_STORE)) db.createObjectStore(STASH_STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('stash open failed'))
  })
}

async function withStashStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await openStashDb()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STASH_STORE, mode)
      const request = run(tx.objectStore(STASH_STORE))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('stash request failed'))
    })
  } finally {
    db.close()
  }
}

export async function stashCreateSession(session: StashedSession) {
  await withStashStore('readwrite', (store) => store.put(session, STASH_KEY))
}

export async function readCreateStash() {
  const value = await withStashStore('readonly', (store) => store.get(STASH_KEY))
  return (value as StashedSession | undefined) ?? null
}

export async function clearCreateStash() {
  await withStashStore('readwrite', (store) => store.delete(STASH_KEY))
}

export function markCreateHandoff() {
  try {
    sessionStorage.setItem(CREATE_HANDOFF_KEY, '1')
  } catch {
    // ignore storage failures
  }
}

export function hasCreateHandoff() {
  try {
    return sessionStorage.getItem(CREATE_HANDOFF_KEY) === '1'
  } catch {
    return false
  }
}

export function clearCreateHandoff() {
  try {
    sessionStorage.removeItem(CREATE_HANDOFF_KEY)
  } catch {
    // ignore storage failures
  }
}

export async function stashFromTracks(
  tracks: SessionTrackInput[],
  projectId: string | null,
  title: string | null,
  notes: string,
): Promise<StashedSession> {
  const stashed = []
  for (const track of tracks) {
    const encoded = track.blob ? encodedFromBlob(track.blob) : await encodeTrackAudio(track.source)
    stashed.push({
      id: track.id,
      name: track.name,
      blob: encoded.blob,
      start: track.start,
      end: track.end,
      volume: track.volume,
      muted: track.muted,
      repeatCount: track.repeatCount,
      slots: track.slots,
      looped: Boolean(track.looped),
    })
  }

  return {
    projectId,
    title,
    notes,
    tracks: stashed,
  }
}

export async function listCreateProjects() {
  if (!supabase) return []

  const { data, error } = await supabase
    .from('create_projects')
    .select('id, title, updated_at')
    .order('updated_at', { ascending: false })

  if (error || !data) return []
  return (data as ProjectRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    updatedAt: row.updated_at,
  }))
}

export async function countCreateProjects() {
  if (!supabase) return 0

  const { count, error } = await supabase.from('create_projects').select('id', { count: 'exact', head: true })
  if (error) throw error
  return count ?? 0
}

export async function loadCreateProject(projectId: string): Promise<LoadedProject | null> {
  if (!supabase) return null

  const notedProject = await supabase
    .from('create_projects')
    .select('id, title, notes, updated_at')
    .eq('id', projectId)
    .maybeSingle()

  const projectResult = notedProject.error
    ? await supabase.from('create_projects').select('id, title, updated_at').eq('id', projectId).maybeSingle()
    : notedProject

  const { data: project, error: projectError } = projectResult
  if (projectError || !project) return null

  const slottedTracks = await supabase
    .from('create_tracks')
    .select('id, position, name, start_sec, end_sec, volume, muted, storage_path, repeat_count, looped, slots')
    .eq('project_id', projectId)
    .order('position', { ascending: true })

  const loopedTracks = slottedTracks.error
    ? await supabase
        .from('create_tracks')
        .select('id, position, name, start_sec, end_sec, volume, muted, storage_path, repeat_count, looped')
        .eq('project_id', projectId)
        .order('position', { ascending: true })
    : slottedTracks

  const repeatedTracks = loopedTracks.error
    ? await supabase
        .from('create_tracks')
        .select('id, position, name, start_sec, end_sec, volume, muted, storage_path, repeat_count')
        .eq('project_id', projectId)
        .order('position', { ascending: true })
    : loopedTracks

  const namedTracks = repeatedTracks.error
    ? await supabase
        .from('create_tracks')
        .select('id, position, name, start_sec, end_sec, volume, muted, storage_path')
        .eq('project_id', projectId)
        .order('position', { ascending: true })
    : repeatedTracks

  const tracksResult = namedTracks.error
    ? await supabase
        .from('create_tracks')
        .select('id, position, start_sec, end_sec, volume, muted, storage_path')
        .eq('project_id', projectId)
        .order('position', { ascending: true })
    : namedTracks

  const { data: tracks, error: tracksError } = tracksResult
  if (tracksError || !tracks) return null

  const loaded: LoadedTrack[] = []
  for (const row of tracks as TrackRow[]) {
    let blob: Blob
    try {
      blob = await downloadTrack(row.storage_path)
    } catch {
      return null
    }
    loaded.push({
      id: row.id,
      name: row.name?.trim() ? row.name : null,
      blob,
      start: row.start_sec,
      end: row.end_sec,
      volume: row.volume,
      muted: row.muted,
      repeatCount: repeatCountFromRow(row.repeat_count),
      slots: slotsFromRow(row.slots, repeatCountFromRow(row.repeat_count)),
      looped: Boolean(row.looped),
    })
  }

  const summary = project as ProjectRow
  return { id: summary.id, title: summary.title, notes: summary.notes ?? '', tracks: loaded }
}

export async function saveCreateProject({
  projectId,
  title,
  notes,
  userId,
  tracks,
}: {
  projectId: string | null
  title: string
  notes: string
  userId: string
  tracks: SessionTrackInput[]
}) {
  if (!supabase) throw new Error('unavailable')

  if (!projectId) {
    const used = await countCreateProjects()
    if (used >= MAX_CREATE_PROJECTS) throw new ProjectLimitError()
  }

  const id = projectId ?? crypto.randomUUID()
  const now = new Date().toISOString()

  const { error: projectError } = await supabase.from('create_projects').upsert({
    id,
    user_id: userId,
    title,
    notes,
    updated_at: now,
  })
  if (projectError) {
    if (isProjectLimitError(projectError)) throw new ProjectLimitError()
    throw projectError
  }

  const { data: existingRows, error: existingError } = await supabase
    .from('create_tracks')
    .select('id, storage_path')
    .eq('project_id', id)
  if (existingError) throw existingError

  const existing = (existingRows ?? []) as { id: string; storage_path: string }[]
  const existingById = new Map(existing.map((row) => [row.id, row.storage_path]))
  const nextIds = new Set(tracks.map((track) => track.id))
  const stalePaths = existing.filter((row) => !nextIds.has(row.id)).map((row) => row.storage_path)

  const savedTracks: { id: string; blob: Blob }[] = []

  for (const [position, track] of tracks.entries()) {
    const previousPath = existingById.get(track.id)
    const encoded = track.blob ? encodedFromBlob(track.blob) : await encodeTrackAudio(track.source)
    const storagePath = previousPath && track.blob ? previousPath : trackPath(userId, id, track.id, encoded.ext)

    if (!previousPath || !track.blob || previousPath !== storagePath) {
      await uploadTrack(storagePath, encoded.blob, encoded.mime)
    }

    const { error: trackError } = await supabase.from('create_tracks').upsert({
      id: track.id,
      project_id: id,
      position,
      name: track.name,
      start_sec: track.start,
      end_sec: track.end,
      volume: track.volume,
      muted: track.muted,
      repeat_count: track.slots.length,
      slots: track.slots,
      looped: track.looped,
      storage_path: storagePath,
    })
    if (trackError) throw trackError

    if (previousPath && previousPath !== storagePath) stalePaths.push(previousPath)
    savedTracks.push({ id: track.id, blob: encoded.blob })
  }

  const removedIds = existing.filter((row) => !nextIds.has(row.id)).map((row) => row.id)
  if (stalePaths.length > 0) await deleteTracks(stalePaths)

  if (removedIds.length > 0) {
    const { error: deleteRowsError } = await supabase.from('create_tracks').delete().in('id', removedIds)
    if (deleteRowsError) throw deleteRowsError
  }

  return { id, tracks: savedTracks }
}

export async function deleteCreateTrack(projectId: string, trackId: string) {
  if (!supabase) throw new Error('unavailable')

  const { data, error } = await supabase
    .from('create_tracks')
    .select('storage_path')
    .eq('project_id', projectId)
    .eq('id', trackId)
    .maybeSingle()
  if (error) throw error
  if (!data) return

  const path = (data as { storage_path: string }).storage_path
  if (path) await deleteTracks([path])

  const { error: deleteError } = await supabase
    .from('create_tracks')
    .delete()
    .eq('project_id', projectId)
    .eq('id', trackId)
  if (deleteError) throw deleteError
}

export async function deleteCreateProject(projectId: string) {
  if (!supabase) throw new Error('unavailable')

  const { data: tracks, error: tracksError } = await supabase
    .from('create_tracks')
    .select('storage_path')
    .eq('project_id', projectId)
  if (tracksError) throw tracksError

  const paths = ((tracks ?? []) as { storage_path: string }[]).map((row) => row.storage_path).filter(Boolean)
  if (paths.length > 0) await deleteTracks(paths)

  const { error: projectError } = await supabase.from('create_projects').delete().eq('id', projectId)
  if (projectError) throw projectError
}

export async function saveCreateNotes({ projectId, notes }: { projectId: string; notes: string }) {
  if (!supabase) throw new Error('unavailable')

  const { error } = await supabase
    .from('create_projects')
    .update({ notes, updated_at: new Date().toISOString() })
    .eq('id', projectId)
  if (error) throw error
}

export async function saveCreateNames({
  projectId,
  title,
  tracks,
}: {
  projectId: string
  title: string
  tracks: { id: string; name: string | null }[]
}) {
  if (!supabase) throw new Error('unavailable')

  const { error: projectError } = await supabase
    .from('create_projects')
    .update({ title, updated_at: new Date().toISOString() })
    .eq('id', projectId)
  if (projectError) throw projectError

  for (const track of tracks) {
    const { error: trackError } = await supabase.from('create_tracks').update({ name: track.name }).eq('id', track.id)
    if (trackError) throw trackError
  }
}
