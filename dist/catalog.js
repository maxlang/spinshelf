// Read just the presentational subset of a UCP response. Never dereference
// a product page or an unknown media type as though it were an image.
export function safeURL(s) {
  try {
    const u = new URL(s);
    const localDemo = typeof location !== 'undefined' && u.origin === location.origin &&
      ['localhost','127.0.0.1'].includes(u.hostname) && /^\/assets\/[a-z-]+\.webp$/.test(u.pathname);
    if ((u.protocol !== 'https:' && !localDemo) || u.username || u.password) return '';
    return u.href;
  } catch { return ''; }
}

function mediaOf(record) {
  if (!record) return [];
  const list = Array.isArray(record.media) ? record.media : record.type ? [record] : [];
  const items = [];
  for (const m of list) {
    if (m?.type !== 'image') continue;
    const images = [m, ...(Array.isArray(m.sources) ? m.sources : [])]
      .filter(s => safeURL(s?.url) && (!s.mime_type || /^image\/(jpeg|png|webp|avif)$/i.test(s.mime_type)));
    // Pick just one rendition of each logical image, close to the pixel budget.
    const cost = s => {
      const long = Math.max(+s.height || 0,+s.width || 0);
      return long ? (long >= 720 ? long - 720 : 1300 + (720 - long)*3) : 1200;
    };
    images.sort((a,b) => cost(a)-cost(b));
    if (images.length) items.push({url:safeURL(images[0].url),alt:m.alt_text || m.name || '',hint:[m.name,m.alt_text].filter(Boolean).join(' ')});
  }
  const legacy = safeURL(record.image_url || record.image?.url || record.image);
  if (legacy) items.push({url: legacy,alt:''});
  // Posters are useful when there isn't a separate still.
  for (const m of list) if (safeURL(m?.preview?.url)) items.push({url:safeURL(m.preview.url),alt:m.alt_text || 'Media preview',poster:true});
  return items;
}

export function readCatalog(value,limit=100,firstOnly=false) {
  const result = [];
  let productId=0;
  const walk = (x, depth = 0) => {
    if (!x || depth > 12 || result.length >= limit) return;
    if (Array.isArray(x)) {
      for (const record of x.slice(0,limit)) walk(record, depth+1);
      return;
    }
    if (typeof x !== 'object') return;
    const images = mediaOf(x);
    const variants = Array.isArray(x.variants) ? x.variants : [];
    if (images.length || variants.length) {
      let found=0, galleryIndex=0;
      const group = productId++;
      const add = (y,photos) => {
        const seen = new Set(),gallery=group+'-'+galleryIndex++;
        for (const im of photos) {
          if (seen.has(im.url) || result.length >= limit) continue;
          seen.add(im.url);found++;
          const name = String(x.title || x.name || y.title || im.alt || 'Catalog product').trim().slice(0,96);
          const variant = y !== x && y.title && y.title !== name && y.title !== 'Default Title' ? String(y.title).slice(0,45) : '';
          const model = [y,x].flatMap(z=>Array.isArray(z.media)?z.media:[]).find(m=>m?.type==='model_3d' && safeURL(m.url));
          result.push({
            group,gallery,hint:im.hint||'',poster:!!im.poster,url:im.url, name: name+(variant?' · '+variant:''),
            detail: String(im.alt || 'Image '+(seen.size)).slice(0,80),
            listing:safeURL(y.url && !y.type ? y.url : x.type ? '' : x.url),
            model: safeURL(model?.url)
          });
          if(firstOnly)break;
        }
      };
      add(x, images);
      for (const v of variants.slice(0,limit)) if (v) add(v,mediaOf(v));
      if (found) return;
    }
    for (const k of ['result','structuredContent','data','products','product','items','item','line_items','results','variants','variant','catalog','checkout','cart']) {
      if (x[k]) walk(x[k],depth+1);
    }
    if (Array.isArray(x.content) && !x.structuredContent) {
      for (const rec of x.content.slice(0,30)) {
        if (rec?.type === 'text' && typeof rec.text === 'string') {
          try { walk(JSON.parse(rec.text),depth+1); } catch {}
        }
      }
    }
  };
  walk(value);
  if (!result.length) throw new Error('No HTTPS image found. Include media with type “image”, a preview, or an item.image_url. A model alone needs a still for this demo.');
  return result;
}

export const BYTE_LIMIT = 16*1024*1024;
export async function fetchPhoto(raw, signal) {
  const url = safeURL(raw);
  if (!url) throw new Error('Enter a direct HTTPS image address without a username or password.');
  const home = new URL(url).origin === location.origin;
  let res;
  try {
    res = await fetch(url, {mode:'cors', credentials:home?'same-origin':'omit', referrerPolicy:'no-referrer', cache:'no-store', signal});
  } catch (e) {
    if (signal.aborted) throw e;
    throw new Error('The image host may block browser access (CORS), or the network is offline. Try a different permitted URL or choose a local photo.');
  }
  if (!res.ok) throw new Error('The image host returned HTTP '+res.status+'. Try another direct image link.');
  if (Number(res.headers.get('content-length')) > BYTE_LIMIT) throw new Error('Choose an image smaller than 16 MB.');
  const type = res.headers.get('content-type')?.split(';')[0] || '';
  if (type && !/^image\/(png|jpe?g|webp|avif)$/i.test(type) && type !== 'application/octet-stream') {
    throw new Error('This link did not return a supported image. Use a direct JPG, PNG, WebP or AVIF link.');
  }
  if (!res.body) throw new Error('This image is empty.');
  const reader = res.body.getReader(), parts = [];
  let n = 0;
  while(true) {
    const {done,value}=await reader.read();
    if (done) break;
    n+=value.length;
    if (n > BYTE_LIMIT) { await reader.cancel(); throw new Error('Image exceeds the 16 MB limit.'); }
    parts.push(value);
  }
  return new Blob(parts,{type});
}

// A product and its variants can represent different colors or even shapes.
// Retain separate galleries even if they share a title or a media URL.
export function galleries(value){
  const groups=new Map();
  for(const entry of readCatalog(value)){
    if(!groups.has(entry.gallery))groups.set(entry.gallery,[]);
    groups.get(entry.gallery).push(entry);
  }
  return Array.from(groups.values());
}
