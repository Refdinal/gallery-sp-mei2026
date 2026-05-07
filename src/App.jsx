import { useState, useEffect, useCallback, useRef } from 'react'
import { PHOTOS, thumbUrl, fullUrl, downloadUrl, placeholderUrl } from './data'

// ========== Gallery Photo ==========
function GalleryPhoto({ photo, index, onClick }) {
  const [loaded, setLoaded] = useState(false)
  const [inView, setInView] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); observer.disconnect() } },
      { rootMargin: '200px' }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className="masonry-item mb-2 sm:mb-3 md:mb-4 relative rounded-lg sm:rounded-xl overflow-hidden cursor-pointer bg-dark-700 group animate-fade-in-scale transition-all duration-400 hover:-translate-y-1 hover:shadow-[0_0_40px_rgba(139,92,246,0.15),0_12px_40px_rgba(0,0,0,0.4)]"
      onClick={() => onClick(index)}
      style={{ animationDelay: `${(index % 12) * 0.05}s` }}
    >
      {inView && (
        <>
          {!loaded && (
            <img src={placeholderUrl(photo.id)} alt="" className="w-full blur-[20px] scale-110" style={{ aspectRatio: `${photo.w}/${photo.h}` }} />
          )}
          <img
            src={thumbUrl(photo.id)} alt={`Foto ${index + 1}`} loading="lazy"
            onLoad={() => setLoaded(true)}
            className={`w-full h-auto block transition-transform duration-600 ease-out group-hover:scale-105 ${loaded ? 'opacity-100 relative' : 'opacity-0 absolute top-0 left-0'}`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-400 flex flex-col justify-between p-3 sm:p-4">
            <div className="flex justify-start">
              <span className="inline-flex items-center gap-1.5 text-[0.65rem] sm:text-xs text-white/90 uppercase tracking-wider font-medium bg-black/30 backdrop-blur-sm px-2 py-1 sm:px-3 sm:py-1.5 rounded-full border border-white/10">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                Foto {String(index + 1).padStart(2, '0')}
              </span>
            </div>
            <div className="hidden sm:flex justify-end">
              <span className="inline-flex items-center gap-2 text-xs sm:text-sm text-white font-medium bg-accent-violet/50 backdrop-blur-sm px-3 py-1.5 sm:px-4 sm:py-2 rounded-full border border-accent-violet/30 hover:bg-accent-violet/70 transition-colors">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
                Lihat
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// ========== Lightbox ==========
function Lightbox({ photos, currentIndex, isOpen, onClose, onPrev, onNext }) {
  const [imgLoaded, setImgLoaded] = useState(false)
  const [dir, setDir] = useState(0)
  const touchX = useRef(null)
  const touchY = useRef(null)

  useEffect(() => { setImgLoaded(false) }, [currentIndex])

  useEffect(() => {
    if (!isOpen) return
    const preload = [(currentIndex + 1) % photos.length, (currentIndex - 1 + photos.length) % photos.length]
    preload.forEach(i => { const img = new Image(); img.src = fullUrl(photos[i].id) })
  }, [currentIndex, isOpen, photos])

  useEffect(() => {
    const h = (e) => {
      if (!isOpen) return
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') { setDir(-1); onPrev() }
      if (e.key === 'ArrowRight') { setDir(1); onNext() }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [isOpen, onClose, onPrev, onNext])

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  const onTS = useCallback(e => { touchX.current = e.touches[0].clientX; touchY.current = e.touches[0].clientY }, [])
  const onTE = useCallback(e => {
    if (touchX.current === null) return
    const dx = e.changedTouches[0].clientX - touchX.current
    const dy = e.changedTouches[0].clientY - touchY.current
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
      if (dx > 0) { setDir(-1); onPrev() } else { setDir(1); onNext() }
    }
    touchX.current = null; touchY.current = null
  }, [onPrev, onNext])

  const handleDL = useCallback(async () => {
    try {
      const res = await fetch(downloadUrl(photos[currentIndex].id))
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href = url; a.download = `foto_${currentIndex + 1}.jpg`
      document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url)
    } catch { window.open(fullUrl(photos[currentIndex].id), '_blank') }
  }, [currentIndex, photos])

  if (!isOpen || currentIndex < 0 || currentIndex >= photos.length) return null

  return (
    <div className={`fixed inset-0 bg-black/96 backdrop-blur-xl z-[1000] flex items-center justify-center transition-all duration-400 ${isOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
      onClick={onClose} onTouchStart={onTS} onTouchEnd={onTE}>
      <div className="relative max-w-[90vw] max-h-[90vh] flex items-center justify-center" onClick={e => e.stopPropagation()}>
        {!imgLoaded && <div className="absolute flex items-center justify-center"><div className="w-12 h-12 border-3 border-white/10 border-t-accent-violet rounded-full animate-spin-loader" /></div>}
        <img key={currentIndex} src={fullUrl(photos[currentIndex].id)} alt={`Foto ${currentIndex + 1}`}
          onLoad={() => setImgLoaded(true)}
          className={`max-w-[90vw] max-h-[85vh] object-contain rounded-xl shadow-2xl transition-all duration-500 ${imgLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-90'} ${imgLoaded && dir < 0 ? 'animate-slide-from-left' : ''} ${imgLoaded && dir > 0 ? 'animate-slide-from-right' : ''}`}
        />
      </div>

      {/* Toolbar */}
      <div className="fixed top-3 right-3 sm:top-5 sm:right-5 flex gap-2 z-[1001]">
        <button onClick={e => { e.stopPropagation(); handleDL() }} aria-label="Download" className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-glass backdrop-blur-xl border border-white/10 text-white flex items-center justify-center hover:bg-glass-hover hover:scale-105 transition-all cursor-pointer">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        </button>
        <button onClick={onClose} aria-label="Tutup" className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-glass backdrop-blur-xl border border-white/10 text-white flex items-center justify-center hover:bg-red-500/30 hover:border-red-500/40 hover:scale-105 transition-all cursor-pointer">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      {/* Nav */}
      <button onClick={e => { e.stopPropagation(); setDir(-1); onPrev() }} aria-label="Sebelumnya" className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-13 sm:h-13 rounded-full bg-glass backdrop-blur-xl border border-white/10 text-white flex items-center justify-center hover:border-accent-violet hover:shadow-[0_0_40px_rgba(139,92,246,0.15)] hover:scale-108 transition-all z-[1001] cursor-pointer">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <button onClick={e => { e.stopPropagation(); setDir(1); onNext() }} aria-label="Selanjutnya" className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-13 sm:h-13 rounded-full bg-glass backdrop-blur-xl border border-white/10 text-white flex items-center justify-center hover:border-accent-violet hover:shadow-[0_0_40px_rgba(139,92,246,0.15)] hover:scale-108 transition-all z-[1001] cursor-pointer">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
      </button>

      {/* Counter */}
      <div className="fixed bottom-4 sm:bottom-7 left-1/2 -translate-x-1/2 flex items-center gap-1 text-sm font-medium bg-glass backdrop-blur-xl px-4 py-2 sm:px-5 sm:py-2.5 rounded-full border border-white/10 z-[1001]">
        <span className="text-white font-bold">{currentIndex + 1}</span>
        <span className="text-gray-500 mx-0.5">/</span>
        <span className="text-gray-400">{photos.length}</span>
      </div>
    </div>
  )
}

// ========== Back to Top ==========
function BackToTop() {
  const [vis, setVis] = useState(false)
  useEffect(() => {
    const h = () => setVis(window.scrollY > 600)
    window.addEventListener('scroll', h, { passive: true })
    return () => window.removeEventListener('scroll', h)
  }, [])

  return (
    <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Kembali ke atas"
      className={`fixed bottom-4 right-4 sm:bottom-7 sm:right-7 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-glass backdrop-blur-xl border border-white/10 text-gray-400 flex items-center justify-center z-50 shadow-lg hover:bg-accent-violet hover:text-white hover:border-accent-violet hover:-translate-y-0.5 hover:shadow-[0_0_40px_rgba(139,92,246,0.15)] transition-all duration-400 cursor-pointer ${vis ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible translate-y-5'}`}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
    </button>
  )
}

// ========== Main App ==========
export default function App() {
  const [lbOpen, setLbOpen] = useState(false)
  const [curPhoto, setCurPhoto] = useState(0)
  const openLb = useCallback(i => { setCurPhoto(i); setLbOpen(true) }, [])
  const closeLb = useCallback(() => setLbOpen(false), [])
  const prevP = useCallback(() => setCurPhoto(p => (p === 0 ? PHOTOS.length - 1 : p - 1)), [])
  const nextP = useCallback(() => setCurPhoto(p => (p === PHOTOS.length - 1 ? 0 : p + 1)), [])

  return (
    <div className="bg-dark-900 text-gray-100 min-h-screen font-sans">
      {/* Hero */}
      <section className="relative min-h-[70vh] sm:min-h-[80vh] flex flex-col items-center justify-center text-center px-5 sm:px-6 py-16 sm:py-20 pb-24 sm:pb-28 overflow-hidden">
        <div className="absolute w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] rounded-full bg-accent-violet/12 blur-[80px] -top-[10%] -left-[5%] animate-float-orb-1 pointer-events-none opacity-50" />
        <div className="absolute w-[250px] sm:w-[400px] h-[250px] sm:h-[400px] rounded-full bg-accent-pink/10 blur-[80px] top-[20%] -right-[10%] animate-float-orb-2 pointer-events-none opacity-50" />
        <div className="absolute w-[200px] sm:w-[300px] h-[200px] sm:h-[300px] rounded-full bg-accent-amber/8 blur-[80px] -bottom-[5%] left-[30%] animate-float-orb-3 pointer-events-none opacity-50" />

        <div className="relative z-10 inline-flex items-center gap-2 px-4 py-2 bg-glass backdrop-blur-xl border border-white/6 rounded-full text-xs sm:text-sm font-medium text-gray-400 uppercase tracking-wider mb-6 sm:mb-8 animate-fade-in-up">
          <span className="w-1.5 h-1.5 bg-accent-violet rounded-full animate-pulse-dot shadow-[0_0_8px_rgba(139,92,246,0.3)]" />
          Galeri Foto
        </div>

        <h1 className="relative z-10 font-[family-name:var(--font-family-display)] text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.1] tracking-tight mb-5 sm:mb-6 animate-fade-in-up delay-100">
          Bidang Statistik Sektoral{' '}<br className="hidden sm:block" />
          <span className="bg-gradient-to-r from-accent-violet via-accent-pink to-accent-amber bg-clip-text text-transparent">&amp; Persandian</span>
        </h1>

        <p className="relative z-10 text-sm sm:text-base md:text-lg text-gray-400 max-w-xl font-light leading-relaxed mb-8 sm:mb-12 animate-fade-in-up delay-200 px-2">
          Dokumentasi kegiatan foto bersama Bidang Statistik Sektoral dan Persandian Daerah — Dinas Komunikasi dan Informatika Kota Padang, 7 Mei 2026.
        </p>

        <div className="relative z-10 flex items-center gap-5 sm:gap-8 bg-glass backdrop-blur-xl border border-white/6 rounded-2xl sm:rounded-3xl px-6 py-4 sm:px-10 sm:py-5 animate-fade-in-up delay-300">
          <div className="text-center">
            <div className="text-xl sm:text-2xl font-extrabold bg-gradient-to-r from-accent-violet via-accent-pink to-accent-amber bg-clip-text text-transparent">{PHOTOS.length}</div>
            <div className="text-[0.6rem] sm:text-xs text-gray-500 uppercase tracking-widest mt-1">Foto</div>
          </div>
          <div className="w-px h-8 sm:h-10 bg-white/6" />
          <div className="text-center">
            <div className="text-xl sm:text-2xl font-extrabold bg-gradient-to-r from-accent-violet via-accent-pink to-accent-amber bg-clip-text text-transparent">1</div>
            <div className="text-[0.6rem] sm:text-xs text-gray-500 uppercase tracking-widest mt-1">Koleksi</div>
          </div>
          <div className="w-px h-8 sm:h-10 bg-white/6" />
          <div className="text-center">
            <div className="text-xl sm:text-2xl font-extrabold bg-gradient-to-r from-accent-violet via-accent-pink to-accent-amber bg-clip-text text-transparent">HD</div>
            <div className="text-[0.6rem] sm:text-xs text-gray-500 uppercase tracking-widest mt-1">Kualitas</div>
          </div>
        </div>

        <div className="absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-gray-500 text-[0.6rem] sm:text-xs uppercase tracking-[0.15em] z-10 animate-fade-in-up delay-500">
          <span>Scroll untuk jelajahi</span>
          <div className="animate-bounce-down text-accent-violet-light">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </div>
        </div>
      </section>

      {/* Divider */}
      <div className="relative h-px max-w-7xl mx-auto px-6">
        <div className="w-full h-px bg-gradient-to-r from-transparent via-accent-violet to-transparent opacity-40" />
      </div>

      {/* Gallery */}
      <section className="px-3 sm:px-6 py-10 sm:py-12 max-w-7xl mx-auto" id="gallery">
        <div className="flex items-center justify-between mb-6 sm:mb-10 flex-wrap gap-4">
          <div className="inline-flex items-center gap-2.5 text-base sm:text-lg font-semibold text-gray-100">
            <svg className="text-accent-violet-light" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            Galeri
          </div>
          <div className="text-xs sm:text-sm text-gray-500">
            Menampilkan <span className="text-accent-violet-light font-semibold">{PHOTOS.length}</span> foto
          </div>
        </div>

        <div className="masonry-grid">
          {PHOTOS.map((photo, i) => (
            <GalleryPhoto key={photo.id} photo={photo} index={i} onClick={openLb} />
          ))}
        </div>
      </section>

      <Lightbox photos={PHOTOS} currentIndex={curPhoto} isOpen={lbOpen} onClose={closeLb} onPrev={prevP} onNext={nextP} />
      <BackToTop />

      {/* Footer */}
      <footer className="border-t border-white/6 bg-dark-800">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 py-8 sm:py-12">
          <div className="text-center mb-5 sm:mb-6">
            <div className="inline-flex items-center gap-2.5 text-base sm:text-lg font-semibold text-gray-100 mb-2">
              <svg className="text-accent-violet-light" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              Bidang Statistik &amp; Persandian
            </div>
            <p className="text-xs sm:text-sm text-gray-500 font-light">Dinas Komunikasi dan Informatika Kota Padang</p>
          </div>
          <div className="w-12 sm:w-16 h-0.5 bg-gradient-to-r from-accent-violet via-accent-pink to-accent-amber mx-auto mb-5 sm:mb-6 rounded-full" />
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-gray-500 text-xs sm:text-sm">
            <p>© 2026 Diskominfo Kota Padang</p>
            <p className="inline-flex items-center gap-1.5">
              Made with
              <svg className="text-red-500 animate-heartbeat" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
