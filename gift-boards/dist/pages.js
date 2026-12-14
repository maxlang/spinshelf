// Pages hosts the repository as-is. Read only the stored WebP bytes we need.
// The extracted dist/ build and embedded standalone file keep their own sources.
;(() => {
  if (!location.hostname.endsWith('.github.io') && !document.querySelector('base[href="./dist/"]')) return

  const photos = new Map(), archives = new Map()
  let index
  function photoIndex() {
    if (!index) index = fetch('photo-index.json').then(response => {
      if (!response.ok) throw new Error('Photo index unavailable')
      return response.json()
    }).catch(error => { index = null; throw error })
    return index
  }

  async function readPhoto(id) {
    const [name, start, size] = (await photoIndex())[id]
    const url = new URL('../photo-packs/' + name, document.baseURI)
    const end = start + size - 1
    let bytes
    if (!archives.has(name)) {
      const response = await fetch(url, {headers: {Range: 'bytes=' + start + '-' + end}}).catch(() => null)
      if (response?.status === 206 && response.headers.get('content-range')?.startsWith('bytes ' + start + '-' + end + '/')) {
        bytes = await response.blob()
      } else if (!archives.has(name)) {
        // A host may ignore or refuse Range. Reuse the full response for this pack.
        const whole = response?.status === 200 ? Promise.resolve(response) : fetch(url)
        archives.set(name, whole.then(r => {
          if (r.status !== 200) throw new Error('Photo pack unavailable: ' + name)
          return r.blob()
        }).catch(error => { archives.delete(name); throw error }))
      }
    }
    if (!bytes) bytes = (await archives.get(name)).slice(start, end + 1)
    if (bytes.size !== size) throw new Error('Truncated photo for ' + id)
    return URL.createObjectURL(bytes.slice(0, size, 'image/webp'))
  }

  function urlFor(id) {
    if (!photos.has(id)) photos.set(id, readPhoto(id).catch(error => {
      photos.delete(id)
      throw error
    }))
    return photos.get(id)
  }
  window.pagesPhotos = {urlFor}

  async function show(img) {
    const id = img.dataset.photo
    try {
      const src = await urlFor(id)
      if (img.dataset.photo === id) img.src = src
    } catch (error) {
      console.warn(error)
    }
  }
  const lazy = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      lazy.unobserve(entry.target)
      show(entry.target)
    }
  }, {rootMargin: '160px'})
  function visit(nodes, update) {
    for (const node of nodes) if (node.nodeType === 1) {
      if (node.matches('img[data-photo]')) update(node)
      node.querySelectorAll('img[data-photo]').forEach(update)
    }
  }
  new MutationObserver(records => {
    for (const record of records) {
      visit(record.removedNodes, img => lazy.unobserve(img))
      visit(record.addedNodes, img => {
        if (img.isConnected && !img.hasAttribute('src')) {
          if (img.loading === 'lazy') lazy.observe(img)
          else show(img)
        }
      })
    }
  }).observe(document.body, {childList: true, subtree: true})
})()
