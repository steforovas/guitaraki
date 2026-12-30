import { supabase } from './supabase'

const apiUrl = import.meta.env.VITE_TRACKS_API_URL?.replace(/\/$/, '')

function trackContentType(blob: Blob, fallback: string) {
  if (blob.type.includes('mp4') || blob.type.includes('aac') || fallback.includes('mp4')) return 'audio/mp4'
  return 'audio/webm'
}

async function sessionToken() {
  if (!supabase) throw new Error('unavailable')
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('signed out')
  return token
}

async function tracksRequest(path: string, body: unknown) {
  if (!apiUrl) throw new Error('tracks api unavailable')
  const token = await sessionToken()
  const response = await fetch(`${apiUrl}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error('tracks request failed')
  return response
}

async function signedUrl(op: 'put' | 'get', path: string, contentType?: string) {
  const response = await tracksRequest('/sign', { op, path, contentType })
  const payload = (await response.json()) as { url?: string }
  if (!payload.url) throw new Error('tracks sign failed')
  return payload.url
}

export async function downloadTrack(path: string) {
  const url = await signedUrl('get', path)
  const response = await fetch(url)
  if (!response.ok) throw new Error('track download failed')
  return response.blob()
}

export async function uploadTrack(path: string, blob: Blob, contentType: string) {
  const type = trackContentType(blob, contentType)
  const url = await signedUrl('put', path, type)
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': type },
    body: blob,
  })
  if (!response.ok) throw new Error('track upload failed')
}

export async function deleteTracks(paths: string[]) {
  const unique = [...new Set(paths.filter(Boolean))]
  if (unique.length === 0) return
  await tracksRequest('/delete', { paths: unique })
}
