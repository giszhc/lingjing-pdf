// 从公开仓库的最新正式版读取附件，同版本替换安装包后也能使用原下载入口。
async function loadDownloads() {
  const response = await fetch('https://api.github.com/repos/giszhc/lingjing-pdf/releases/latest', { cache: 'no-store' })
  if (!response.ok) throw new Error('无法读取最新正式版')
  const release = await response.json()
  const assets = release.assets.filter(asset => asset.state === 'uploaded')
  const windows = assets.filter(asset => /(?:x64|x86_64|amd64).*\.(exe|msi)$/i.test(asset.name))
  const mac = assets.filter(asset => /\.(dmg|pkg)$/i.test(asset.name))

  for (const [platform, title, installers] of [['win', 'Windows x64', windows], ['mac', 'macOS', mac]]) {
    const status = document.querySelector('#' + platform + '-status')
    status.textContent = title + ' · ' + release.tag_name
    if (!installers.length) {
      status.textContent += ' · 本版未提供安装包'
      continue
    }
    const links = installers.map(asset => {
      const link = document.createElement('a')
      const format = asset.name.split('.').pop().toUpperCase()
      let label = '下载 ' + format
      if (platform === 'mac') {
        if (/arm64|aarch64/i.test(asset.name)) label = 'Apple 芯片 · ' + format
        else if (/x86_64|amd64|x64|intel/i.test(asset.name)) label = 'Intel · ' + format
        else label = asset.name
      }
      link.textContent = label
      link.href = asset.browser_download_url
      link.className = 'outline'
      return link
    })
    document.querySelector('#' + platform + '-links').replaceChildren(...links)
  }
  const preferred = windows.find(asset => /\.exe$/i.test(asset.name)) || windows[0]
  if (preferred) document.querySelector('#hero-windows').href = preferred.browser_download_url
}

// 接口限流或离线时，HTML 按钮仍指向 GitHub 维护的最新正式版入口。
loadDownloads().catch(() => {})
