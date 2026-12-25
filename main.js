// Mangetsu landing page — interactions.
// Kept small and framework-free. Everything is progressive: with JavaScript
// turned off the page still shows all content.

// Single source of truth for the GitHub repository. Change this one value if
// the repository is ever renamed or moved.
const REPO = 'maxlander2004/Mangetsu'
const RELEASE_API = 'https://api.github.com/repos/' + REPO + '/releases/latest'
const RELEASE_CACHE_KEY = 'mangetsu:latest-release:v1'
const RELEASES_PAGE = 'https://github.com/' + REPO + '/releases'
// Tried again after a short wait before we give up on the live check.
const RELEASE_RETRY_DELAYS = [1200, 2400]
// Static fallback: only shown as "last known" when no newer release is known.
const FALLBACK_RELEASE = {
  tag_name: 'v1.12.56',
  published_at: '',
  assets: [
    {
      name: 'Mangetsu-universal-v1.12.56.apk',
      size: 76441508,
      browser_download_url:
        'https://github.com/maxlander2004/Mangetsu/releases/download/v1.12.56/Mangetsu-universal-v1.12.56.apk',
    },
  ],
}
const ARCH_ORDER = ['arm64-v8a', 'universal', 'armeabi-v7a', 'x86_64', 'x86']
const ARCH_NOTES = {
  'arm64-v8a': 'Recommended · most phones',
  'universal': 'Works on any phone · largest file',
  'armeabi-v7a': 'Older 32-bit phones',
  'x86_64': 'Emulators and Intel devices',
  'x86': 'Emulators and older Intel devices',
}

// Release currently shown on the page, and whether GitHub confirmed it as the
// newest release in this session.
let displayedRelease = null
let releaseConfirmed = false

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)')

// Safety signal for the inline fallback script in <head>.
window.__mangetsuRevealReady = true

// ---------- Scroll progress + sticky header state ----------
const header = document.getElementById('siteHeader')
const progress = document.getElementById('scrollProgress')
let ticking = false

function onScroll() {
  if (ticking) return
  ticking = true
  requestAnimationFrame(() => {
    const y = window.scrollY
    const h = document.documentElement.scrollHeight - window.innerHeight
    const ratio = h > 0 ? Math.min(1, y / h) : 0
    if (progress) progress.style.transform = 'scaleX(' + ratio.toFixed(4) + ')'
    if (header) header.classList.toggle('is-scrolled', y > 24)
    ticking = false
  })
}

window.addEventListener('scroll', onScroll, { passive: true })
onScroll()

// ---------- Scroll reveal ----------
const revealEls = Array.from(document.querySelectorAll('.reveal'))
const revealed = new Set()

function reveal(el) {
  if (revealed.has(el)) return
  revealed.add(el)
  el.classList.add('is-in')
  // Clean up the helper classes once the transition is done so they stop
  // fighting with hover transforms and other transitions.
  const delay = parseInt(getComputedStyle(el).getPropertyValue('--d')) || 0
  const total = 850 + delay
  window.setTimeout(() => {
    el.classList.remove('reveal', 'is-in')
  }, total)
}

if (reduceMotion.matches) {
  revealEls.forEach(reveal)
} else if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          reveal(entry.target)
          io.unobserve(entry.target)
        }
      })
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  )
  revealEls.forEach((el) => io.observe(el))
} else {
  revealEls.forEach(reveal)
}

// ---------- Count-up numbers ----------
const counters = Array.from(document.querySelectorAll('[data-count]'))

function runCounter(el) {
  if (el.dataset.done) return
  el.dataset.done = '1'
  const target = Number(el.dataset.count)
  const suffix = el.dataset.suffix || ''
  const dur = 1200
  const start = performance.now()
  const ease = (t) => 1 - Math.pow(1 - t, 3)
  const tick = (now) => {
    const p = Math.min(1, (now - start) / dur)
    const v = Math.round(target * ease(p))
    el.textContent = v.toLocaleString('en-US') + (p === 1 ? suffix : '')
    if (p < 1) requestAnimationFrame(tick)
  }
  if (reduceMotion.matches) {
    el.textContent = target.toLocaleString('en-US') + suffix
    return
  }
  requestAnimationFrame(tick)
}

if (counters.length) {
  if (reduceMotion.matches) {
    counters.forEach(runCounter)
  } else if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            runCounter(entry.target)
            cio.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.35 }
    )
    counters.forEach((el) => cio.observe(el))
  } else {
    counters.forEach(runCounter)
  }
}

// ---------- Hero phone pager ----------
const pager = document.querySelector('[data-pager]')
if (pager) {
  const dots = Array.from(document.querySelectorAll('[data-pager-dots] i'))
  const pages = pager.querySelectorAll('.page')
  const count = pages.length
  let index = 0
  let timer = null

  const show = (n) => {
    index = ((n % count) + count) % count
    pager.style.setProperty('--i', String(index))
    dots.forEach((d, i) => d.classList.toggle('is-on', i === index))
  }

  const stop = () => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  const start = () => {
    if (reduceMotion.matches || timer || document.hidden) return
    timer = window.setInterval(() => show(index + 1), 3400)
  }

  dots.forEach((d, i) =>
    d.addEventListener('click', () => {
      show(i)
      stop()
      start()
    })
  )

  if ('IntersectionObserver' in window) {
    const po = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) start()
      else stop()
    }, { threshold: 0.2 })
    po.observe(pager)
  } else {
    start()
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
    else start()
  })

  reduceMotion.addEventListener?.('change', () => {
    if (reduceMotion.matches) stop()
    else start()
  })
}

// ---------- Feature card tilt + spotlight ----------
if (canHover.matches && !reduceMotion.matches) {
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width - 0.5
      const py = (e.clientY - r.top) / r.height - 0.5
      card.style.setProperty('--ry', (px * 7).toFixed(2) + 'deg')
      card.style.setProperty('--rx', (-py * 7).toFixed(2) + 'deg')
      card.style.setProperty('--mx', ((px + 0.5) * 100).toFixed(1) + '%')
      card.style.setProperty('--my', ((py + 0.5) * 100).toFixed(1) + '%')
      card.classList.add('is-tilting')
    })
    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-tilting')
      card.style.setProperty('--rx', '0deg')
      card.style.setProperty('--ry', '0deg')
    })
  })
}

// ---------- FAQ accordion: close siblings ----------
document.querySelectorAll('.faq-item').forEach((item) => {
  item.addEventListener('toggle', () => {
    if (!item.open) return
    document.querySelectorAll('.faq-item').forEach((other) => {
      if (other !== item && other.open) other.open = false
    })
  })
})

// ---------- Share buttons ----------
const pageUrl = encodeURIComponent(window.location.href)
const pageTitle = encodeURIComponent(document.title)

const shareTargets = {
  x: 'https://twitter.com/intent/tweet?url=' + pageUrl + '&text=' + pageTitle,
  reddit: 'https://www.reddit.com/submit?url=' + pageUrl + '&title=' + pageTitle,
  telegram: 'https://t.me/share/url?url=' + pageUrl + '&text=' + pageTitle,
  whatsapp: 'https://wa.me/?text=' + pageTitle + '%20' + pageUrl,
}

document.querySelectorAll('[data-share]').forEach((el) => {
  const key = el.dataset.share
  if (shareTargets[key]) el.setAttribute('href', shareTargets[key])
})

const copyBtn = document.querySelector('[data-copy-link]')
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    const label = copyBtn.querySelector('[data-copy-label]')
    const original = label ? label.textContent : 'Copy link'
    try {
      await navigator.clipboard.writeText(window.location.href)
      copyBtn.classList.add('is-copied')
      if (label) label.textContent = 'Copied!'
      window.setTimeout(() => {
        copyBtn.classList.remove('is-copied')
        if (label) label.textContent = original
      }, 1800)
    } catch (err) {
      // Fallback for older browsers.
      const ta = document.createElement('textarea')
      ta.value = window.location.href
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try { document.execCommand('copy') } catch (e) {}
      document.body.removeChild(ta)
      if (label) {
        label.textContent = 'Copied!'
        window.setTimeout(() => { label.textContent = original }, 1800)
      }
    }
  })
}

const nativeBtn = document.querySelector('[data-native-share]')
if (nativeBtn && 'share' in navigator) {
  nativeBtn.hidden = false
  nativeBtn.addEventListener('click', () => {
    navigator.share({ title: document.title, url: window.location.href }).catch(() => {})
  })
}


// ---------- Build picker (opened by Download buttons) ----------
const picker = document.getElementById('picker')
const pickerList = document.querySelector('[data-picker-list]')
const pickerVersion = document.querySelector('[data-picker-version]')

function buildPicker() {
  if (!pickerList) return
  var data = displayedRelease || FALLBACK_RELEASE
  var versionNum = String(data.tag_name || FALLBACK_RELEASE.tag_name).replace(/^v/i, '')

  // Without a confirmed release, never offer a stale APK link. Send the user
  // to the releases page instead.
  if (!releaseConfirmed) {
    pickerList.innerHTML =
      '<li class="picker__item">' +
      '<div class="picker__main">' +
      '<span class="picker__arch">releases</span>' +
      '<span class="picker__note">Open the GitHub releases page for the newest build</span>' +
      '</div>' +
      '<a class="picker__get" href="' + esc(RELEASES_PAGE) + '" target="_blank" rel="noopener" aria-label="Open the Mangetsu releases page">' +
      'Open</a></li>'
    if (pickerVersion) {
      pickerVersion.textContent = 'Last known version ' + versionNum + ' · newest release not confirmed'
    }
    return
  }

  var assets = data.assets
    .filter(function (a) { return /\.apk$/i.test(a.name || '') })
    .map(function (a) {
      return { name: a.name, size: a.size, url: a.browser_download_url, arch: archOf(a.name) }
    })
    .filter(function (a) { return a.arch && a.url })
  if (!assets.length) assets = fallbackPickerAssets()
  assets = assets.slice().sort(function (a, b) {
    var ia = ARCH_ORDER.indexOf(a.arch)
    var ib = ARCH_ORDER.indexOf(b.arch)
    if (ia === -1) ia = 99
    if (ib === -1) ib = 99
    return ia - ib
  })
  pickerList.innerHTML = assets
    .map(function (a) {
      var note = ARCH_NOTES[a.arch] || ''
      var mb = formatMB(a.size)
      return (
        '<li class="picker__item">' +
        '<div class="picker__main">' +
        '<span class="picker__arch">' + esc(a.arch) + '</span>' +
        '<span class="picker__note">' + esc(note) + '</span>' +
        '</div>' +
        '<span class="picker__size">' + esc(mb) + ' MB</span>' +
        '<a class="picker__get" href="' + esc(a.url) + '" aria-label="Download the ' + esc(a.arch) + ' APK (' + esc(mb) + ' MB)">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>' +
        'Download</a></li>'
      )
    })
    .join('')
  if (pickerVersion) {
    var dateStr = data.published_at
      ? new Date(data.published_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
      : ''
    var parts = ['Version ' + versionNum]
    if (dateStr) parts.push('released ' + dateStr)
    pickerVersion.textContent = parts.join(' · ')
  }
}

function fallbackPickerAssets() {
  return FALLBACK_RELEASE.assets.map(function (a) {
    return { name: a.name, size: a.size, url: a.browser_download_url, arch: archOf(a.name) || 'universal' }
  })
}

function openPicker() {
  if (!picker) return
  buildPicker()
  picker.hidden = false
  picker.setAttribute('aria-hidden', 'false')
  document.body.style.overflow = 'hidden'
}

function closePicker() {
  if (!picker) return
  picker.hidden = true
  picker.setAttribute('aria-hidden', 'true')
  document.body.style.overflow = ''
}

if (picker) {
  picker.querySelectorAll('[data-picker-close]').forEach(function (el) {
    el.addEventListener('click', closePicker)
  })
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && picker && !picker.hidden) closePicker()
  })
}

document.querySelectorAll('[data-main-download]').forEach(function (el) {
  el.addEventListener('click', function (e) {
    // When the newest release is not confirmed, the href points at the releases
    // page, so let the browser follow it instead of opening the picker.
    if (!releaseConfirmed) return
    e.preventDefault()
    openPicker()
  })
})

document.querySelectorAll('[data-open-picker]').forEach(function (el) {
  el.addEventListener('click', function (e) {
    e.preventDefault()
    openPicker()
  })
})


// ---------- Live GitHub release ----------
function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatMB(bytes) {
  if (!bytes || isNaN(bytes)) return '0'
  return (bytes / (1024 * 1024)).toFixed(1)
}

function archOf(name) {
  return ARCH_ORDER.find(function (a) { return String(name).indexOf(a) !== -1 }) || null
}

function relativeTime(iso) {
  if (!iso) return ''
  var then = new Date(iso).getTime()
  if (isNaN(then)) return ''
  var sec = Math.round((Date.now() - then) / 1000)
  if (sec < 60) return 'just now'
  var min = Math.round(sec / 60)
  if (min < 60) return min + ' min ago'
  var hr = Math.round(min / 60)
  if (hr < 24) return hr + ' h ago'
  var day = Math.round(hr / 24)
  if (day < 30) return day + ' day' + (day === 1 ? '' : 's') + ' ago'
  var mo = Math.round(day / 30)
  if (mo < 12) return mo + ' month' + (mo === 1 ? '' : 's') + ' ago'
  var yr = Math.round(mo / 12)
  return yr + ' year' + (yr === 1 ? '' : 's') + ' ago'
}

function versionParts(v) {
  return String(v || '')
    .replace(/^v/i, '')
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map(Number)
}

// True when version a is newer than version b.
function isNewerVersion(a, b) {
  var pa = versionParts(a)
  var pb = versionParts(b)
  var len = Math.max(pa.length, pb.length)
  for (var i = 0; i < len; i++) {
    var x = pa[i] || 0
    var y = pb[i] || 0
    if (x !== y) return x > y
  }
  return false
}

// Apply a release to the page. When confirmed is false, the version is shown
// as "last known" and every download button points at the releases page.
function applyRelease(data, confirmed) {
  if (!data || !data.tag_name || !Array.isArray(data.assets)) return false
  var assets = data.assets
    .filter(function (a) { return /\.apk$/i.test(a.name || '') })
    .map(function (a) {
      return { name: a.name, size: a.size, url: a.browser_download_url, arch: archOf(a.name) }
    })
    .filter(function (a) { return a.arch && a.url })
  if (!assets.length) return false

  var sorted = assets.slice().sort(function (a, b) {
    var ia = ARCH_ORDER.indexOf(a.arch)
    var ib = ARCH_ORDER.indexOf(b.arch)
    if (ia === -1) ia = 99
    if (ib === -1) ib = 99
    return ia - ib
  })

  var main = sorted.find(function (a) { return a.arch === 'universal' }) || sorted.find(function (a) { return a.arch === 'arm64-v8a' }) || sorted[0]
  var isConfirmed = !!confirmed
  displayedRelease = data
  releaseConfirmed = isConfirmed
  var version = data.tag_name
  var versionNum = version.replace(/^v/i, '')
  var sizeMB = formatMB(main.size)
  var releasePage = 'https://github.com/' + REPO + '/releases/tag/' + encodeURIComponent(version)
  var downloadUrl = isConfirmed ? main.url : RELEASES_PAGE
  var kicker = isConfirmed ? 'Latest release · GitHub' : 'Last known release · GitHub'

  document.querySelectorAll('[data-rv]').forEach(function (el) { el.textContent = 'Version ' + versionNum })
  document.querySelectorAll('[data-rs]').forEach(function (el) { el.textContent = sizeMB + ' MB APK' })
  document.querySelectorAll('[data-rstate]').forEach(function (el) { el.textContent = isConfirmed ? 'latest' : 'last known' })
  document.querySelectorAll('[data-dv]').forEach(function (el) { el.textContent = version })
  document.querySelectorAll('[data-ds]').forEach(function (el) { el.textContent = sizeMB + ' MB' })
  document.querySelectorAll('[data-df]').forEach(function (el) { el.textContent = main.name })
  document.querySelectorAll('[data-main-download]').forEach(function (el) { el.setAttribute('href', downloadUrl) })
  document.querySelectorAll('[data-all-builds]').forEach(function (el) { el.setAttribute('href', releasePage) })
  document.querySelectorAll('[data-dkicker],[data-pkicker]').forEach(function (el) { el.textContent = kicker })

  document.querySelectorAll('[data-variants]').forEach(function (ul) {
    ul.setAttribute('aria-label', 'All APK builds for version ' + version)
    ul.innerHTML = sorted.map(function (a) {
      var isPick = a.arch === 'arm64-v8a'
      var note = ARCH_NOTES[a.arch] || ''
      var mb = formatMB(a.size)
      return (
        '<li class="variant' + (isPick ? ' variant--pick' : '') + '">' +
        '<div class="variant__main">' +
        '<span class="variant__arch">' + esc(a.arch) + '</span>' +
        '<span class="variant__note">' + esc(note) + '</span>' +
        '</div>' +
        '<span class="variant__size">' + esc(mb) + ' MB</span>' +
        '<a class="variant__get" href="' + esc(isConfirmed ? a.url : RELEASES_PAGE) + '" aria-label="Download the ' + esc(a.arch) + ' APK (' + esc(mb) + ' MB)">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>' +
        'Download</a></li>'
      )
    }).join('')
  })

  return true
}

function showStatus(kind, data, fetchedAt) {
  var tag = data && data.tag_name ? data.tag_name : FALLBACK_RELEASE.tag_name
  var dateStr = data && data.published_at
    ? new Date(data.published_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    : ''
  var parts
  if (kind === 'latest') {
    parts = ['Latest release ' + tag]
    if (dateStr) parts.push('released ' + dateStr)
    parts.push('updated just now')
  } else {
    parts = ['Last known version ' + tag]
    if (fetchedAt && !isNaN(fetchedAt)) parts.push('saved ' + relativeTime(new Date(fetchedAt).toISOString()))
    parts.push(kind === 'checking' ? 'checking GitHub for the newest release' : 'could not confirm the newest release')
  }
  document.querySelectorAll('[data-du]').forEach(function (el) {
    el.textContent = parts.join(' · ')
    el.hidden = false
  })
}

function readCachedRelease() {
  try {
    var cached = JSON.parse(localStorage.getItem(RELEASE_CACHE_KEY) || 'null')
    if (!cached || !cached.data || !cached.data.tag_name) return null
    return cached
  } catch (e) { return null }
}

function writeCachedRelease(data) {
  try {
    localStorage.setItem(RELEASE_CACHE_KEY, JSON.stringify({ data: data, fetchedAt: Date.now() }))
  } catch (e) {}
}

function fetchReleaseOnce() {
  return fetch(RELEASE_API, {
    headers: { Accept: 'application/vnd.github+json' },
    cache: 'no-store',
  }).then(function (res) {
    if (!res.ok) throw new Error('http ' + res.status)
    return res.json()
  }).then(function (data) {
    if (!data || !data.tag_name || !Array.isArray(data.assets)) throw new Error('bad release data')
    return data
  })
}

function loadRelease() {
  // Show a cached version right away, but mark it as last known. A cached
  // version older than the built-in fallback is ignored.
  var cached = readCachedRelease()
  var usableCache = cached && !isNewerVersion(FALLBACK_RELEASE.tag_name, cached.data.tag_name) ? cached : null
  if (usableCache && applyRelease(usableCache.data, false)) {
    showStatus('checking', usableCache.data, usableCache.fetchedAt)
  } else {
    applyRelease(FALLBACK_RELEASE, false)
    showStatus('checking', FALLBACK_RELEASE, null)
  }

  // Retry a couple of times in the background. The page stays usable while
  // waiting, and keeps showing the last known version if every try fails.
  var attempt = 0
  function tryFetch() {
    attempt += 1
    fetchReleaseOnce()
      .then(function (data) {
        if (!applyRelease(data, true)) throw new Error('bad release data')
        writeCachedRelease(data)
        showStatus('latest', data, null)
      })
      .catch(function () {
        if (attempt <= RELEASE_RETRY_DELAYS.length) {
          window.setTimeout(tryFetch, RELEASE_RETRY_DELAYS[attempt - 1])
          return
        }
        // Could not confirm the newest release. Keep the last known version
        // (newer cache, else static fallback) and point downloads at Releases.
        var shown = displayedRelease || FALLBACK_RELEASE
        if (applyRelease(shown, false)) {
          showStatus('failed', shown, usableCache && shown === usableCache.data ? usableCache.fetchedAt : null)
        }
      })
  }
  tryFetch()
}

// Run after the page is ready. Defer slightly so reveals/paint are not blocked.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () { window.setTimeout(loadRelease, 0) })
} else {
  window.setTimeout(loadRelease, 0)
}
