import { AwsClient } from 'aws4fetch'
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'

const SIGN_TTL_SEC = 120
const MAX_DELETE_PATHS = 40
const TRACK_PATH =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webm|mp4)$/i

type Env = {
  TRACKS: R2Bucket
  SUPABASE_URL: string
  R2_BUCKET: string
  ALLOWED_ORIGINS: string
  R2_ACCOUNT_ID: string
  R2_ACCESS_KEY_ID: string
  R2_SECRET_ACCESS_KEY: string
}

type SignBody = {
  op?: unknown
  path?: unknown
  contentType?: unknown
}

type DeleteBody = {
  paths?: unknown
}

let jwks: JWTVerifyGetKey | null = null
let jwksUrl = ''

function remoteJwks(supabaseUrl: string) {
  const nextUrl = `${supabaseUrl.replace(/\/$/, '')}/auth/v1/.well-known/jwks.json`
  if (!jwks || jwksUrl !== nextUrl) {
    jwksUrl = nextUrl
    jwks = createRemoteJWKSet(new URL(nextUrl), { cooldownDuration: 600_000 })
  }
  return jwks
}

function allowedOrigins(env: Env) {
  return env.ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}

function corsHeaders(request: Request, env: Env) {
  const origin = request.headers.get('Origin')
  const headers = new Headers()
  if (!origin || !allowedOrigins(env).includes(origin)) return headers
  headers.set('Access-Control-Allow-Origin', origin)
  headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type')
  headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
  headers.set('Access-Control-Max-Age', '3600')
  headers.set('Vary', 'Origin')
  return headers
}

function json(request: Request, env: Env, body: unknown, status = 200) {
  const headers = corsHeaders(request, env)
  headers.set('Content-Type', 'application/json')
  return new Response(JSON.stringify(body), { status, headers })
}

function bearerToken(request: Request) {
  const header = request.headers.get('Authorization') ?? ''
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match?.[1]?.trim() ?? ''
}

async function userIdFromRequest(request: Request, env: Env) {
  const token = bearerToken(request)
  if (!token) return null

  try {
    const { payload } = await jwtVerify(token, remoteJwks(env.SUPABASE_URL), {
      issuer: `${env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1`,
      audience: 'authenticated',
      algorithms: ['ES256'],
    })
    if (payload.role !== 'authenticated') return null
    if (typeof payload.sub !== 'string' || !payload.sub) return null
    return payload.sub
  } catch {
    return null
  }
}

function ownedTrackPath(path: unknown, userId: string) {
  if (typeof path !== 'string') return false
  if (!TRACK_PATH.test(path)) return false
  return path.startsWith(`${userId}/`)
}

function allowedContentType(value: unknown) {
  return value === 'audio/webm' || value === 'audio/mp4'
}

function encodeKey(key: string) {
  return key.split('/').map(encodeURIComponent).join('/')
}

async function presign(env: Env, method: 'GET' | 'PUT', path: string, contentType?: string) {
  const client = new AwsClient({
    service: 's3',
    region: 'auto',
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  })
  const url = `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${env.R2_BUCKET}/${encodeKey(path)}?X-Amz-Expires=${SIGN_TTL_SEC}`
  const request = new Request(url, {
    method,
    headers: contentType ? { 'Content-Type': contentType } : undefined,
  })
  const signed = await client.sign(request, {
    aws: { signQuery: true, allHeaders: Boolean(contentType) },
  })
  return signed.url
}

async function handleSign(request: Request, env: Env, userId: string) {
  let body: SignBody
  try {
    body = (await request.json()) as SignBody
  } catch {
    return json(request, env, { error: 'invalid' }, 400)
  }

  if (body.op !== 'put' && body.op !== 'get') return json(request, env, { error: 'invalid' }, 400)
  if (!ownedTrackPath(body.path, userId)) return json(request, env, { error: 'forbidden' }, 403)

  if (body.op === 'put') {
    if (!allowedContentType(body.contentType)) return json(request, env, { error: 'invalid' }, 400)
    const url = await presign(env, 'PUT', body.path as string, body.contentType as string)
    return json(request, env, { url })
  }

  const url = await presign(env, 'GET', body.path as string)
  return json(request, env, { url })
}

async function handleDelete(request: Request, env: Env, userId: string) {
  let body: DeleteBody
  try {
    body = (await request.json()) as DeleteBody
  } catch {
    return json(request, env, { error: 'invalid' }, 400)
  }

  if (!Array.isArray(body.paths)) return json(request, env, { error: 'invalid' }, 400)
  if (body.paths.length === 0) return json(request, env, { ok: true })
  if (body.paths.length > MAX_DELETE_PATHS) return json(request, env, { error: 'invalid' }, 400)
  if (!body.paths.every((path) => ownedTrackPath(path, userId))) {
    return json(request, env, { error: 'forbidden' }, 403)
  }

  await env.TRACKS.delete(body.paths as string[])
  return json(request, env, { ok: true })
}

export default {
  async fetch(request: Request, env: Env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) })
    }

    const url = new URL(request.url)
    if (request.method !== 'POST' || (url.pathname !== '/sign' && url.pathname !== '/delete')) {
      return json(request, env, { error: 'not_found' }, 404)
    }

    const userId = await userIdFromRequest(request, env)
    if (!userId) return json(request, env, { error: 'unauthorized' }, 401)

    if (url.pathname === '/sign') return handleSign(request, env, userId)
    return handleDelete(request, env, userId)
  },
}
