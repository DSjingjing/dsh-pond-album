/**
 * dsh-pond-album · Host 半身
 *
 * 职责：把包内的 album.json 与 39 张像素图，通过一条只读的 HTTP 前缀路由交给浏览器。
 * 依赖方向：本文件只依赖 node 内置模块与宿主注入的 webServer，不读其它插件的内部状态。
 *
 * 路由：GET /dsh-pond/album.json、GET /dsh-pond/<asset>.png
 * 只放行 assets/ 目录里真实存在的文件名：白名单启动时 readdir 一次，之后每次未命中再重读，
 * 所以往 assets 补图不用重启；反过来，删掉的图在下一次未命中时从白名单里消失，按 404 回。
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROUTE = '/dsh-pond'
const TYPES = {
  png: 'image/png',
  json: 'application/json; charset=utf-8',
}

/** 包根目录（index.js 所在目录）。 */
const PACKAGE_ROOT = fileURLToPath(new URL('./', import.meta.url))

/** Cordis 依赖声明：本插件必须拿到 webServer 才能提供图片路由。 */
export const inject = ['webServer']

/**
 * 注册图片路由。
 * @param {object} ctx Cordis Host 上下文。
 */
export function apply(ctx) {
  const webServer = ctx.webServer
  if (!webServer || typeof webServer.register !== 'function') {
    // 不静默失败：没有 HTTP 通道时留下可判定的日志，页面会显示「取不到图册」。
    console.warn('[pond-album] 宿主没有 webServer 服务，图册路由未注册，页面将取不到图片')
    return
  }

  // 白名单按需重读：往 assets 里补图（比如新形象）不用重启宿主，下一次请求就能拿到。
  let allowed = new Set()
  const refreshAllowed = () => {
    allowed = new Set(readdirSync(join(PACKAGE_ROOT, 'assets')).filter((name) => name.endsWith('.png')))
    allowed.add('album.json')
  }
  refreshAllowed()

  ctx.effect(() => webServer.register({
    kind: 'prefix',
    path: ROUTE,
    handler(req, res) {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('只支持 GET')
        return
      }
      let name
      try {
        name = decodeURIComponent(String(req.url ?? '').split('?')[0].slice(ROUTE.length + 1))
      } catch {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('路径编码不合法')
        return
      }
      if (!allowed.has(name)) {
        // 白名单没命中时重读一次磁盘：刚补进 assets 的图（新形象）不用重启也能取到。
        refreshAllowed()
      }
      if (!allowed.has(name)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('图册里没有这一张')
        return
      }
      const file = name.endsWith('.png') ? join(PACKAGE_ROOT, 'assets', name) : join(PACKAGE_ROOT, name)
      let bytes
      try {
        bytes = readFileSync(file)
      } catch (error) {
        if (error && error.code === 'ENOENT') {
          // 白名单是缓存：删掉的文件名还会留在集合里，先重读一次再按 404 回，
          // 否则「删掉的图」会被报成 500 读取失败。
          refreshAllowed()
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
          res.end('图册里没有这一张')
          return
        }
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('读取失败')
        console.warn('[pond-album] 读取失败', name, error && error.message)
        return
      }
      const ext = name.split('.').pop().toLowerCase()
      res.writeHead(200, {
        'Content-Type': TYPES[ext] ?? 'application/octet-stream',
        'Content-Length': String(bytes.byteLength),
        // 图不会变；索引可能随补介绍文字变动，所以只让图长缓存。
        'Cache-Control': ext === 'png' ? 'public, max-age=604800' : 'no-cache',
      })
      if (req.method === 'HEAD') res.end()
      else res.end(bytes)
    },
  }), 'pond-album: /dsh-pond 图册资源路由')
}
