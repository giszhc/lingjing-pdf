// 官网脚本：票据样张模板、玻璃光效、入场动效、按最新正式版填充下载入口。
// 全部为渐进增强：脚本失效时页面仍能读到内容，按钮回落到 GitHub 正式版页面。

/* ---------- 1. 导航玻璃：滚过首屏后加深 ---------- */
const nav = document.getElementById('nav')
const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 24)
onScroll()
window.addEventListener('scroll', onScroll, { passive: true })

/* ---------- 2. 导航高亮：滚到哪个区块，就给对应链接加下划线 ---------- */
const sectionLinks = Array.from(document.querySelectorAll('.links a[href^="#"]'))
const sectionTargets = sectionLinks
  .map(link => ({ link, el: document.querySelector(link.getAttribute('href')) }))
  .filter(item => item.el)
const markActiveSection = () => {
  const line = window.innerHeight * 0.35
  let current = null
  sectionTargets.forEach(item => {
    if (item.el.getBoundingClientRect().top <= line) current = item
  })
  sectionLinks.forEach(link => link.classList.remove('is-active'))
  if (current) current.link.classList.add('is-active')
}
markActiveSection()
window.addEventListener('scroll', markActiveSection, { passive: true })

/* ---------- 3. 入场动效：只做一次，滚出视口不再回收 ---------- */
const revealTargets = document.querySelectorAll(
  '.hero-copy, .hero-art, .win, .feature-copy, .feature-art, .dl-head, .dl-card, .dl-foot'
)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
if ('IntersectionObserver' in window && !reduceMotion) {
  revealTargets.forEach((el, i) => {
    el.classList.add('rise')
    el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms'
  })
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return
      entry.target.classList.add('in')
      io.unobserve(entry.target)
    })
  }, { rootMargin: '0px 0px -12% 0px', threshold: .08 })
  revealTargets.forEach(el => io.observe(el))
}

/* ---------- 4. 下载卡的玻璃高光跟随指针 ---------- */
document.querySelectorAll('.dl-card').forEach(card => {
  card.addEventListener('pointermove', event => {
    const box = card.getBoundingClientRect()
    card.style.setProperty('--mx', ((event.clientX - box.left) / box.width * 100).toFixed(1) + '%')
    card.style.setProperty('--my', ((event.clientY - box.top) / box.height * 100).toFixed(1) + '%')
  })
})

/* ---------- 5. 下载入口：读公开仓库最新正式版 ----------
   三张卡分别对应 Windows x64、macOS Apple 芯片、macOS Intel。
   接口限流、离线或某平台缺包时，卡片保持 HTML 里写好的兜底链接与文案。 */
const RELEASE_API = 'https://api.github.com/repos/giszhc/lingjing-pdf/releases/latest'
const RELEASES_PAGE = 'https://github.com/giszhc/lingjing-pdf/releases'

const formatSize = bytes => (bytes / 1048576).toFixed(1) + ' MB'
const formatExt = name => '.' + name.split('.').pop().toLowerCase()

// 按文件名挑出三个平台的安装包，排除签名与更新用的元数据
function pickInstallers(assets) {
  const files = assets.filter(asset =>
    asset.state === 'uploaded' && !/\.(sig|json|tar\.gz)$/i.test(asset.name)
  )
  const dmgs = files.filter(asset => /\.dmg$/i.test(asset.name))
  return {
    'win': files.find(asset => /\.exe$/i.test(asset.name)) || files.find(asset => /\.msi$/i.test(asset.name)),
    'mac-arm': dmgs.find(asset => /aarch64|arm64|universal/i.test(asset.name)),
    'mac-intel': dmgs.find(asset =>
      /x64|x86_64|amd64|intel/i.test(asset.name) && !/aarch64|arm64/i.test(asset.name)
    )
  }
}

function fillDownloadCards(release) {
  const installers = pickInstallers(release.assets || [])
  document.querySelectorAll('[data-fill="ver"]').forEach(el => { el.textContent = release.tag_name })

  document.querySelectorAll('.dl-card[data-platform]').forEach(card => {
    const asset = installers[card.dataset.platform]
    const link = card.querySelector('[data-fill="link"]')
    if (!asset) {
      card.classList.add('is-missing')
      link.href = RELEASES_PAGE
      link.firstChild.textContent = '本版暂未提供 '
      return
    }
    card.querySelector('[data-fill="size"]').textContent = formatSize(asset.size)
    card.querySelector('[data-fill="fmt"]').textContent = formatExt(asset.name)
    link.href = asset.browser_download_url
  })
}

// 标出当前设备对应的卡；只有确认了系统与架构才标记，避免给 Intel 用户指错包
async function markCurrentPlatform() {
  const ua = navigator.userAgent
  let platform = null
  if (/Windows/i.test(ua)) platform = 'win'
  else if (/Macintosh|Mac OS X/i.test(ua)) platform = 'mac'

  if (platform === 'mac') {
    let arch = null
    try {
      const data = await navigator.userAgentData.getHighEntropyValues(['architecture'])
      arch = data.architecture
    } catch (error) {
      arch = null
    }
    platform = arch === 'arm' ? 'mac-arm' : arch === 'x86' ? 'mac-intel' : null
  }
  if (!platform) return
  const card = document.querySelector(`.dl-card[data-platform="${platform}"]`)
  if (card) card.classList.add('is-current')
}

fetch(RELEASE_API, { cache: 'no-store' })
  .then(response => (response.ok ? response.json() : Promise.reject(response.status)))
  .then(fillDownloadCards)
  .catch(() => {}) // 接口不可用时保留静态兜底
markCurrentPlatform()
