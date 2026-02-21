'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './Navbar.module.css'

export default function Navbar() {
  const path = usePathname()

  return (
    <nav className={styles.nav}>
      <div className={styles.logo}>Lenify</div>
      <div className={styles.links}>
        <Link href="/" className={`${styles.link} ${path === '/' ? styles.active : ''}`}>
          ✦ Créer
        </Link>
        <Link href="/library" className={`${styles.link} ${path === '/library' ? styles.active : ''}`}>
          Mes Musiques
        </Link>
      </div>
    </nav>
  )
}
