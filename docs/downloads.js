// 分别寻找两个平台最近一次正式发布的安装包，允许只更新其中一个平台。
async function loadDownloads() {
  let url = 'https://api.github.com/repos/giszhc/lingjing-pdf/releases?per_page=30'
  let windowsFound = false
  let macFound = false
  while (url && (!windowsFound || !macFound)) {
    const response = await fetch(url)
    if (!response.ok) throw new Error('无法读取版本记录')
    for (const release of await response.json()) {
      if (release.draft || release.prerelease) continue
      const assets = release.assets.filter(asset => asset.state === 'uploaded')
      if (!macFound) {
        const installers = assets.filter(asset => /\.(dmg|pkg)$/i.test(asset.name))
        if (installers.length) {
          const links = installers.map(asset => {
            const name = asset.name.toLowerCase()
            let chip = ''
            if (/arm64|aarch64|apple.silicon/.test(name)) chip = 'Apple 芯片'
            else if (/x86_64|amd64|x64|intel/.test(name)) chip = 'Intel'
            else if (/universal/.test(name)) chip = '通用版'
            const format = name.split('.').pop().toUpperCase()
            const label = chip ? chip + ' · ' + format : (installers.length === 1 ? '下载 ' + format : asset.name)
            return downloadLink(asset, label)
          })
          document.querySelector('#mac-links').replaceChildren(...links)
          document.querySelector('#mac-status').textContent = 'macOS · ' + release.tag_name
          macFound = true
        }
      }
      if (!windowsFound) {
        const installers = assets.filter(asset => /(?:x64|x86_64|amd64).*\.(exe|msi)$/i.test(asset.name))
        if (installers.length) {
          const links = installers.map(asset => downloadLink(asset, '下载 ' + asset.name.split('.').pop().toUpperCase()))
          document.querySelector('#win-links').replaceChildren(...links)
          document.querySelector('#win-status').textContent = 'Windows x64 · ' + release.tag_name
          const preferred = links.find(link => link.textContent.endsWith('EXE')) || links[0]
          document.querySelector('#hero-windows').href = preferred.href
          windowsFound = true
        }
      }
    }
    // Release 可能只含某一平台，继续翻页直到找到另一平台或到达末页。
    url = response.headers.get('Link')?.match(/<([^>]+)>; rel="next"/)?.[1]
  }
  if (!macFound) {
    document.querySelector('#mac-status').textContent = 'macOS 安装包尚未发布。'
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'outline'
    button.disabled = true
    button.textContent = '下载 macOS 版'
    document.querySelector('#mac-links').replaceChildren(button)
  }
}

function downloadLink(asset, label) {
  const link = document.createElement('a')
  link.href = asset.browser_download_url + '?download=1'
  link.className = 'outline'
  link.textContent = label
  return link
}

// API 受限时保留 HTML 中的发布页入口和已验证的 Windows 安装包。
loadDownloads().catch(() => {})
