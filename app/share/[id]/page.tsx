'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import styles from './share.module.css'

interface Track {
  id: string
  name: string
  style: string
  date: string
  audioUrl: string
  shareId: string
}

export default function SharePage() {
  const { id } = useParams()
  const [track, setTrack] = useState<Track | null>(null)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    const tracks: Track[] = JSON.parse(localStorage.getItem('lenify_tracks') || '[]')
    const found = tracks.find(t => t.shareId === id)
    if (found) setTrack(found)
    else setNotFound(true)
  }, [id])

  if (notFound) return (
    <div className={styles.center}>
      <div className={styles.logo}>Lenify</div>
      <div className={styles.notFound}>🎵 Ce remix n&apos;existe plus ou le lien est invalide.</div>
      <Link href="/" className={styles.cta}>Créer un remix →</Link>
    </div>
  )

  if (!track) return (
    <div className={styles.center}>
      <div className={styles.logo}>Lenify</div>
      <div className={styles.loading}>Chargement...</div>
    </div>
  )

  return (
    <div className={styles.center}>
      <div className={styles.logo}>Lenify</div>
      <div className={styles.card}>
        <div className={styles.icon}>🎵</div>
        <h1 className={styles.name}>{track.name}</h1>
        <div className={styles.meta}>
          <span className={styles.style}>{track.style}</span>
          <span className={styles.date}>{track.date}</span>
        </div>
        <div className={styles.disclaimer}>Usage personnel uniquement · Lenify</div>
        {track.audioUrl && (
          <audio controls className={styles.player} src={track.audioUrl} />
        )}
      </div>
      <Link href="/" className={styles.cta}>Créer votre propre remix →</Link>
    </div>
  )
}
