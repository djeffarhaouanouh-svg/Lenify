'use client'
import { useEffect, useState } from 'react'
import Navbar from '@/components/Navbar'
import styles from './library.module.css'
import Link from 'next/link'

interface Track {
  id: string
  name: string
  style: string
  date: string
  audioUrl: string
  shareId: string
}

export default function Library() {
  const [tracks, setTracks] = useState<Track[]>([])
  const [playing, setPlaying] = useState<string | null>(null)
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null)
  const [toast, setToast] = useState('')

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('lenify_tracks') || '[]')
    setTracks(saved)
  }, [])

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const playTrack = (track: Track) => {
    if (!track.audioUrl) return showToast('⚠️ Audio non disponible')
    if (audio) { audio.pause(); audio.src = '' }
    if (playing === track.id) { setPlaying(null); return }

    const a = new Audio(track.audioUrl)
    a.play()
    a.onended = () => setPlaying(null)
    setAudio(a)
    setPlaying(track.id)
  }

  const deleteTrack = (id: string) => {
    const updated = tracks.filter(t => t.id !== id)
    setTracks(updated)
    localStorage.setItem('lenify_tracks', JSON.stringify(updated))
  }

  const shareTrack = (shareId: string) => {
    const url = `${window.location.origin}/share/${shareId}`
    navigator.clipboard.writeText(url)
    showToast('🔗 Lien de partage copié !')
  }

  return (
    <>
      <Navbar />
      {toast && (
        <div className={styles.toast}>
          <span className={styles.toastDot} />
          {toast}
        </div>
      )}
      <main className={styles.main}>
        <div className={styles.inner}>
          <div className={styles.header}>
            <h1 className={styles.title}>Mes Musiques</h1>
            <span className={styles.count}>{tracks.length} remix</span>
          </div>

          {tracks.length === 0 ? (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}>🎵</div>
              <div className={styles.emptyTitle}>Aucun remix encore</div>
              <p className={styles.emptySub}>Créez votre premier remix depuis la page d&apos;accueil.</p>
              <Link href="/" className={styles.emptyCta}>Créer un remix →</Link>
            </div>
          ) : (
            <div className={styles.list}>
              {tracks.map(track => (
                <div key={track.id} className={styles.card}>
                  <div className={styles.accent} />
                  <button className={styles.playBtn} onClick={() => playTrack(track)}>
                    {playing === track.id
                      ? <svg viewBox="0 0 24 24" fill="white" width="16" height="16"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                      : <svg viewBox="0 0 24 24" fill="white" width="16" height="16"><path d="M8 5v14l11-7z"/></svg>
                    }
                  </button>
                  <div className={styles.info}>
                    <div className={styles.name}>{track.name}</div>
                    <div className={styles.meta}>
                      <span className={styles.styleTag}>{track.style}</span>
                      <span>{track.date}</span>
                      <span>{track.audioUrl ? '• Prêt' : '• En cours...'}</span>
                    </div>
                  </div>
                  <div className={styles.actions}>
                    {track.audioUrl && (
                      <a href={track.audioUrl} download className={styles.actionBtn} title="Télécharger">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                          <polyline points="7 10 12 15 17 10"/>
                          <line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                      </a>
                    )}
                    <button className={styles.actionBtn} onClick={() => shareTrack(track.shareId)} title="Partager">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
                        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                      </svg>
                    </button>
                    <button className={styles.actionBtn} onClick={() => deleteTrack(track.id)} title="Supprimer">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  )
}
