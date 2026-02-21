'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/Navbar'
import styles from './page.module.css'

const STYLES = [
  { emoji: '🎤', label: 'Hip-Hop / Rap' },
  { emoji: '✨', label: 'Pop' },
  { emoji: '🎵', label: 'R&B' },
  { emoji: '🤠', label: 'Country' },
  { emoji: '🎸', label: 'Rock' },
  { emoji: '⚡', label: 'Électro' },
  { emoji: '🎷', label: 'Jazz' },
  { emoji: '🌴', label: 'Reggaeton' },
  { emoji: '🔥', label: 'Drill' },
  { emoji: '🥁', label: 'Afrobeat' },
  { emoji: '☁️', label: 'Lo-Fi' },
  { emoji: '💀', label: 'Phonk' },
]

export default function Home() {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2>(1)
  const [ytUrl, setYtUrl] = useState('')
  const [audioTitle, setAudioTitle] = useState('')
  const [lyrics, setLyrics] = useState('')
  const [selectedStyle, setSelectedStyle] = useState('')
  const [cguChecked, setCguChecked] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingYt, setLoadingYt] = useState(false)
  const [toast, setToast] = useState('')

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3500)
  }

  const loadYoutube = async () => {
    if (!ytUrl.includes('youtube.com') && !ytUrl.includes('youtu.be')) {
      showToast('⚠️ Veuillez entrer un lien YouTube valide')
      return
    }
    setLoadingYt(true)
    try {
      const res = await fetch(`/api/youtube-info?url=${encodeURIComponent(ytUrl)}`)
      const data = await res.json()
      setAudioTitle(data.title || 'Chanson YouTube')
      setLyrics(data.lyrics || '')
      setStep(2)
    } catch {
      showToast('❌ Impossible de charger la vidéo')
    }
    setLoadingYt(false)
  }

  const generateRemix = async () => {
    if (!selectedStyle) return showToast('⚠️ Choisissez un style')
    if (!cguChecked) return showToast('⚠️ Acceptez les conditions d\'utilisation')

    setLoading(true)
    try {
      // 1. Soumettre le remix
      const res = await fetch('/api/remix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ytUrl, lyrics, style: selectedStyle })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      const taskId = data.taskId
      if (!taskId) throw new Error('Pas de task ID reçu')

      // 2. Poller /api/remix/status toutes les 5s (max 5 min)
      let audioUrl = ''
      for (let i = 0; i < 60; i++) {
        await new Promise(r => setTimeout(r, 5000))
        const statusRes = await fetch(`/api/remix/status?id=${taskId}`)
        const statusData = await statusRes.json()

        if (statusData.done) {
          if (statusData.error) throw new Error(statusData.error)
          audioUrl = statusData.audioUrl || ''
          break
        }
      }

      if (!audioUrl) throw new Error('Timeout — le remix a pris trop longtemps')

      // 3. Sauvegarder
      const tracks = JSON.parse(localStorage.getItem('lenify_tracks') || '[]')
      tracks.unshift({
        id: Date.now().toString(),
        name: `${audioTitle} — ${selectedStyle}`,
        style: selectedStyle,
        date: new Date().toLocaleDateString('fr-FR'),
        audioUrl,
        shareId: Math.random().toString(36).substr(2, 9)
      })
      localStorage.setItem('lenify_tracks', JSON.stringify(tracks))

      showToast('🎉 Remix généré ! Redirection...')
      setTimeout(() => router.push('/library'), 1500)
    } catch (e: unknown) {
      showToast('❌ Erreur: ' + (e instanceof Error ? e.message : 'Réessayez'))
    }
    setLoading(false)
  }

  return (
    <>
      <Navbar />

      {/* LOADER */}
      {loading && (
        <div className={styles.loaderOverlay}>
          <div className={styles.loader} />
          <div className={styles.loaderText}>Génération en cours...</div>
          <div className={styles.loaderSub}>L&apos;IA compose votre remix 🎵</div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className={styles.toast}>
          <span className={styles.toastDot} />
          {toast}
        </div>
      )}

      <main className={styles.main}>
        <div className={styles.hero}>
          <h1 className={styles.title}>
            Remixez tous vos<br />
            <span className={styles.gradient}>sons préférés</span>
          </h1>

          <div className={styles.card}>

            {/* STEP 1 */}
            {step === 1 && (
              <div className={styles.section}>
                <div className={styles.label}>Lien YouTube</div>
                <div className={styles.inputRow}>
                  <div className={styles.ytIcon}>
                    <svg viewBox="0 0 24 24" fill="white" width="20" height="20">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                  </div>
                  <input
                    className={styles.input}
                    type="url"
                    value={ytUrl}
                    onChange={e => setYtUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    onKeyDown={e => e.key === 'Enter' && loadYoutube()}
                  />
                  <button className={styles.loadBtn} onClick={loadYoutube} disabled={loadingYt}>
                    {loadingYt ? '...' : 'Charger →'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <>
                {/* Audio preview */}
                <div className={`${styles.section} ${styles.borderBottom}`}>
                  <div className={styles.audioTitle}>🎵 {audioTitle}</div>
                  <div className={styles.audioPlayer}>
                    <button className={styles.playBtn}>
                      <svg viewBox="0 0 24 24" fill="black" width="14" height="14"><path d="M8 5v14l11-7z"/></svg>
                    </button>
                    <div className={styles.waveform}>
                      {Array.from({length: 40}).map((_, i) => (
                        <div key={i} className={styles.bar} style={{
                          height: `${Math.random() * 20 + 6}px`,
                          animationDelay: `${Math.random() * 0.8}s`,
                          background: i < 12 ? 'var(--pink)' : 'var(--border)'
                        }} />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Style selector */}
                <div className={`${styles.section} ${styles.borderBottom}`}>
                  <div className={styles.label}>Choisissez un style de remix</div>
                  <div className={styles.styleGrid}>
                    {STYLES.map(s => (
                      <button
                        key={s.label}
                        className={`${styles.chip} ${selectedStyle === s.label ? styles.chipSelected : ''}`}
                        onClick={() => setSelectedStyle(s.label)}
                      >
                        {s.emoji} {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Lyrics */}
                <div className={`${styles.section} ${styles.borderBottom}`}>
                  <div className={styles.lyricsHeader}>
                    <span className={styles.label} style={{margin:0}}>Paroles</span>
                    <span className={styles.badge}>✓ Détectées automatiquement</span>
                  </div>
                  <textarea
                    className={styles.textarea}
                    value={lyrics}
                    onChange={e => setLyrics(e.target.value)}
                    placeholder="Transcription des paroles..."
                  />
                </div>

                {/* CGU + Generate */}
                <div className={styles.section}>
                  <label className={styles.cgu}>
                    <input type="checkbox" checked={cguChecked} onChange={e => setCguChecked(e.target.checked)} />
                    <span>Je confirme que j&apos;utilise ce remix à titre personnel uniquement et j&apos;accepte les <a href="#" style={{color:'var(--pink)'}}>conditions d&apos;utilisation</a>.</span>
                  </label>
                  <button className={styles.generateBtn} onClick={generateRemix} disabled={loading}>
                    ✦ Générer le Remix
                  </button>
                  <button className={styles.backBtn} onClick={() => setStep(1)}>← Retour</button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </>
  )
}
