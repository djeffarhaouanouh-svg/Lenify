import { NextRequest, NextResponse } from 'next/server'
import { spawn } from 'child_process'
import { tmpdir } from 'os'
import { join } from 'path'
import { unlink, readFile } from 'fs/promises'

export const maxDuration = 120

const MUSICGPT_API_KEY = process.env.MUSICGPT_API_KEY
const MUSICGPT_BASE = 'https://api.musicgpt.com/api/public/v1'

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
    /youtube\.com\/embed\/([^&\n?#]+)/,
  ]
  for (const p of patterns) {
    const m = url.match(p)
    if (m) return m[1]
  }
  return null
}

function downloadAudio(videoId: string, outputPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn('yt-dlp', [
      '--format', 'bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio',
      '--js-runtimes', `node:C:\\Program Files\\nodejs\\node.exe`,
      '-o', outputPath,
      '--no-playlist',
      `https://www.youtube.com/watch?v=${videoId}`,
    ])
    let stderr = ''
    proc.stderr.on('data', (d) => { stderr += d.toString() })
    proc.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`yt-dlp code ${code}: ${stderr}`))
    })
    proc.on('error', (err) => reject(new Error(`yt-dlp introuvable: ${err.message}`)))
  })
}

export async function POST(req: NextRequest) {
  if (!MUSICGPT_API_KEY) {
    return NextResponse.json({ error: 'Clé API manquante dans .env.local' }, { status: 500 })
  }

  const { ytUrl, lyrics, style } = await req.json()

  if (!ytUrl || !style) {
    return NextResponse.json({ error: 'Paramètres manquants' }, { status: 400 })
  }

  const videoId = extractVideoId(ytUrl)
  if (!videoId) {
    return NextResponse.json({ error: 'URL YouTube invalide' }, { status: 400 })
  }

  const audioPath = join(tmpdir(), `lenify-${videoId}.m4a`)

  try {
    console.log('[remix] Téléchargement yt-dlp...')
    await downloadAudio(videoId, audioPath)
    console.log('[remix] Audio téléchargé ✓')

    const audioBuffer = await readFile(audioPath)
    const audioBlob = new Blob([audioBuffer], { type: 'audio/m4a' })

    const form = new FormData()
    form.append('audio_file', audioBlob, `${videoId}.m4a`)
    form.append('prompt', `Remix in ${style} style`)
    if (lyrics) form.append('lyrics', lyrics.slice(0, 2000))

    console.log('[remix] Envoi à MusicGPT...')
    const res = await fetch(`${MUSICGPT_BASE}/Remix`, {
      method: 'POST',
      headers: { Authorization: MUSICGPT_API_KEY },
      body: form
    })

    const data = await res.json()
    console.log('[remix] Réponse MusicGPT:', JSON.stringify(data))

    if (!res.ok) {
      throw new Error(data.message || data.detail || `Erreur API ${res.status}`)
    }

    // Retourner les IDs immédiatement — le frontend va poller /api/remix/status
    return NextResponse.json({
      conversionId: data.conversion_id_1,
      conversionId2: data.conversion_id_2,
      taskId: data.task_id,
      eta: data.eta,
    })

  } catch (e: unknown) {
    console.error('[remix] ERREUR:', e)
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'Erreur serveur' },
      { status: 500 }
    )
  } finally {
    await unlink(audioPath).catch(() => {})
  }
}
