import { NextRequest, NextResponse } from 'next/server'
import { YoutubeTranscript } from 'youtube-transcript'
import { spawn } from 'child_process'
import { tmpdir } from 'os'
import { join } from 'path'
import { unlink } from 'fs/promises'
import OpenAI from 'openai'
import { createReadStream } from 'fs'

export const maxDuration = 120

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
    /youtube\.com\/embed\/([^&\n?#]+)/,
  ]
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match) return match[1]
  }
  return null
}

// Télécharge l'audio via yt-dlp en m4a (pas besoin de ffmpeg)
function downloadAudioWithYtDlp(videoId: string, outputPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const ytUrl = `https://www.youtube.com/watch?v=${videoId}`
    const proc = spawn('yt-dlp', [
      '--format', 'bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio', // pas de conversion = pas besoin de ffmpeg
      '--js-runtimes', `node:C:\\Program Files\\nodejs\\node.exe`,    // utilise Node.js comme runtime JS
      '-o', outputPath,
      '--no-playlist',
      ytUrl,
    ])

    let stderr = ''
    proc.stderr.on('data', (data) => { stderr += data.toString() })
    proc.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`yt-dlp exited with code ${code}: ${stderr}`))
    })
    proc.on('error', (err) => {
      reject(new Error(`yt-dlp introuvable: ${err.message}`))
    })
  })
}

async function transcribeWithWhisper(videoId: string): Promise<string> {
  const outputPath = join(tmpdir(), `lenify-${videoId}.m4a`)

  try {
    await downloadAudioWithYtDlp(videoId, outputPath)

    const transcription = await openai.audio.transcriptions.create({
      file: createReadStream(outputPath) as unknown as File,
      model: 'whisper-1',
    })

    return transcription.text
  } finally {
    await unlink(outputPath).catch(() => {})
  }
}

async function transcribeWithYoutubeTranscript(videoId: string): Promise<string> {
  const transcript = await YoutubeTranscript.fetchTranscript(videoId)
  const text = transcript
    .map(item => item.text.replace(/\[.*?\]/g, '').trim())
    .filter(line => line.length > 0)
    .join('\n')
    .trim()

  console.log(`[youtube-transcript] ${text.length} caractères récupérés. Début: "${text.slice(0, 80)}"`)
  return text
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url')
  if (!url) return NextResponse.json({ error: 'Missing url' }, { status: 400 })

  try {
    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`
    )
    const oembedData = await oembedRes.json()

    const videoId = extractVideoId(url)
    let lyrics = ''

    if (videoId) {
      // 1. Essaie Whisper via yt-dlp
      try {
        lyrics = await transcribeWithWhisper(videoId)
        console.log('[Whisper] Transcription réussie ✓')
      } catch (whisperErr) {
        console.error('[Whisper] Erreur:', (whisperErr as Error).message)

        // 2. Fallback sur les sous-titres YouTube
        try {
          lyrics = await transcribeWithYoutubeTranscript(videoId)
          console.log('[youtube-transcript] Transcription réussie ✓')
        } catch (ytErr) {
          console.error('[youtube-transcript] Erreur:', (ytErr as Error).message)
          lyrics = ''
        }
      }
    }

    if (!lyrics) {
      lyrics = '(Aucune transcription disponible — collez les paroles manuellement)'
    }

    return NextResponse.json({
      title: oembedData.title || 'Chanson YouTube',
      lyrics,
    })
  } catch {
    return NextResponse.json({ error: 'Impossible de charger la vidéo' }, { status: 500 })
  }
}
