/**
 * dsh-pond-album · Client 半身（0.3.0 · 每天来一次）
 *
 * 职责：四个页签——今日（来或没来、进一个景点、拿一张明信片）、时间线、美食线、形象。
 * 依赖方向：只用浏览器模块表里的 react 与宿主的 slots / layout；状态存 localStorage。
 *
 * 每日规则：一天只掷一次骰子（概率写在 album.json 的 visit.chance）。
 * 来了就随机挑一个还有明信片的景点，随机给其中一张；没来就只留一句提示。
 */
window.__ModuleLoader__.load({
  id: 'dsh-pond-album',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useRef, useCallback } = React

    const BASE = 'dsh-pond'
    const PANEL_KEY = 'pond'
    const KEY_VISIT = 'pond.visit.v1'
    const KEY_COLLECT = 'pond.collection.v1'
    const KEY_AVATAR = 'pond.avatar.v1'

    const css = `
.pond-page{height:100%;overflow-y:auto;padding:26px 30px 60px;color:inherit;font:inherit;line-height:1.65}
.pond-wrap{max-width:1060px;margin:0 auto}
.pond-eyebrow{font-size:11px;letter-spacing:.2em;opacity:.5}
.pond-title{font-size:25px;font-weight:600;margin:6px 0 2px}
.pond-note{opacity:.62;font-size:13px;margin:0 0 16px}
.pond-tabs{display:flex;gap:8px;margin:0 0 20px;flex-wrap:wrap}
.pond-tab{padding:6px 14px;border-radius:999px;cursor:pointer;font-size:13px;border:1px solid rgba(128,128,128,.34);background:transparent;color:inherit}
.pond-tab[data-on="1"]{border-color:currentColor;font-weight:600}
.pond-today{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:22px;align-items:start;padding:18px;border:1px solid rgba(128,128,128,.28);border-radius:16px}
.pond-avatar{width:120px;height:auto;image-rendering:pixelated;border-radius:10px;display:block}
.pond-today-side{display:flex;flex-direction:column;gap:10px}
.pond-status{font-size:17px;font-weight:600}
.pond-date{font-size:12px;opacity:.55}
.pond-post-wrap{position:relative;border-radius:12px;overflow:hidden}
.pond-post-wrap img{width:100%;display:block;image-rendering:pixelated}
.pond-sign{position:absolute;right:10px;bottom:10px;padding:6px 10px;border-radius:8px;background:rgba(0,0,0,.55);color:#fff;font-size:11px;line-height:1.4;text-align:right;backdrop-filter:blur(2px)}
.pond-sign b{font-size:13px;font-weight:600;letter-spacing:.04em}
.pond-marks{display:flex;gap:5px;justify-content:flex-end;margin-top:3px;opacity:.85}
.pond-stop{padding:20px 0 26px;border-top:1px solid rgba(128,128,128,.22)}
.pond-stop-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.pond-stop-no{font-size:12px;opacity:.45;font-variant-numeric:tabular-nums}
.pond-stop-title{font-size:19px;font-weight:600}
.pond-stop-date{font-size:12px;opacity:.5}
.pond-stop-intro{opacity:.75;font-size:14px;margin:6px 0 14px;max-width:70ch}
.pond-strip{display:flex;gap:12px;overflow-x:auto;padding-bottom:6px}
.pond-shot{flex:0 0 auto;width:210px;border:none;background:transparent;color:inherit;padding:0;cursor:pointer;text-align:left}
.pond-shot img{width:210px;height:145px;object-fit:cover;border-radius:10px;display:block;image-rendering:pixelated}
.pond-shot-name{font-size:12px;margin-top:5px;opacity:.8}
.pond-event{position:relative;border-radius:14px;overflow:hidden;margin:14px 0;min-height:150px;display:flex;align-items:flex-end}
.pond-event-bg{position:absolute;inset:0;background-size:cover;background-position:center;image-rendering:pixelated}
.pond-event-mask{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.15),rgba(0,0,0,.68))}
.pond-event-body{position:relative;padding:16px;color:#fff}
.pond-event-tag{font-size:11px;letter-spacing:.16em;opacity:.8;margin-bottom:4px}
.pond-post-card{margin-top:18px;padding:16px;border:1px solid rgba(128,128,128,.3);border-radius:14px}
.pond-post-label{font-size:11px;letter-spacing:.18em;opacity:.55;margin-bottom:10px}
.pond-post-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}
.pond-post img{width:100%;border-radius:10px;display:block;image-rendering:pixelated;cursor:zoom-in}
.pond-post-name{font-size:12.5px;margin-top:6px}
.pond-chars{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}
.pond-char{padding:8px;border-radius:12px;cursor:pointer;border:1px solid rgba(128,128,128,.26);background:transparent;color:inherit;text-align:center}
.pond-char[data-on="1"]{border-color:currentColor;font-weight:600}
.pond-char img{width:100%;height:auto;image-rendering:pixelated;border-radius:8px;display:block}
.pond-char-name{font-size:12px;margin-top:6px}
.pond-empty{opacity:.6;font-size:13px;padding:10px 0}
.pond-btn{padding:7px 14px;border-radius:10px;cursor:pointer;font-size:13px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit;align-self:flex-start}
.pond-modal{position:fixed;inset:0;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:32px;z-index:60;cursor:zoom-out}
.pond-modal-inner{max-width:min(1100px,92vw);max-height:92vh;overflow:auto;background:Canvas;color:CanvasText;border-radius:14px;padding:18px}
.pond-modal-inner img{width:100%;display:block;border-radius:10px;image-rendering:pixelated}
.pond-modal h3{margin:12px 0 4px;font-size:17px}
.pond-modal p{opacity:.8;font-size:13.5px;margin:6px 0 0}
.pond-err{padding:18px;border-radius:12px;border:1px solid rgba(200,80,80,.55);font-size:13px}
@media(max-width:760px){.pond-today{grid-template-columns:1fr}}
`

    const todayKey = () => {
      const d = new Date()
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    }
    const readLS = (key, fallback) => {
      try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback } catch { return fallback }
    }
    const writeLS = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* 存不了就只在内存里活一轮 */ } }

    /** 同一个日子 + 同一组，掷同一个结果：刷新页面不会换事件。 */
    function seeded(seedStr) {
      let x = 2166136261
      for (let i = 0; i < seedStr.length; i++) { x ^= seedStr.charCodeAt(i); x = Math.imul(x, 16777619) }
      return ((x >>> 0) % 10000) / 10000
    }

    function rollVisit(album) {
      const day = todayKey()
      const came = Math.random() < (album.visit?.chance ?? 0.55)
      if (!came) return { day, came: false }
      const candidates = album.groups.filter((g) => (g.postcards || []).length > 0)
      const group = candidates[Math.floor(Math.random() * candidates.length)]
      const card = group.postcards[Math.floor(Math.random() * group.postcards.length)]
      return { day, came: true, groupId: group.id, file: card.file, name: card.name, text: card.text }
    }

    function useAlbum() {
      const [state, setState] = useState({ status: 'loading', album: null, error: null })
      useEffect(() => {
        let alive = true
        fetch(`${BASE}/album.json`, { credentials: 'same-origin' })
          .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() })
          .then((album) => { if (alive) setState({ status: 'ready', album, error: null }) })
          .catch((e) => { if (alive) setState({ status: 'failed', album: null, error: String(e && e.message ? e.message : e) }) })
        return () => { alive = false }
      }, [])
      return state
    }

    function Signature({ marks }) {
      if (!marks) return null
      return h('div', { className: 'pond-sign' },
        h('b', null, marks.signature),
        h('div', null, marks.line),
        h('div', { className: 'pond-marks' }, (marks.marks || []).map((m, i) => h('span', { key: i }, m))))
    }

    function EventCard({ ev }) {
      const bg = ev.bg ? `${BASE}/${ev.bg}` : null
      const body = ev.kind === 'food' && ev.item
        ? h('div', null, h('div', { style: { fontWeight: 600 } }, ev.item.name), h('div', { style: { marginTop: '4px' } }, ev.item.text))
        : h('div', null, ev.text)
      if (!bg) {
        return h('div', { className: 'pond-post-card' },
          h('div', { className: 'pond-post-label' }, ev.title || '小插曲'), body)
      }
      return h('div', { className: 'pond-event' },
        h('div', { className: 'pond-event-bg', style: { backgroundImage: `url(${bg})` } }),
        h('div', { className: 'pond-event-mask' }),
        h('div', { className: 'pond-event-body' },
          h('div', { className: 'pond-event-tag' }, ev.title || '小插曲'), body))
    }

    function PondPage() {
      const { status, album, error } = useAlbum()
      const [view, setView] = useState('today')
      const [open, setOpen] = useState(null)
      const [visit, setVisit] = useState(null)
      const [avatar, setAvatar] = useState('')
      const [collection, setCollection] = useState([])
      const inited = useRef(false)

      // 读本地状态；今天还没掷过就掷一次
      useEffect(() => {
        if (!album || inited.current) return
        inited.current = true
        // 形象换过好几轮，旧 localStorage 里可能存着已删掉的文件名，兜回第一张
        const charFiles = (album.characters || []).map((c) => c.file)
        const savedAvatar = readLS(KEY_AVATAR, charFiles[0] || '')
        setAvatar(charFiles.includes(savedAvatar) ? savedAvatar : (charFiles[0] || ''))
        const saved = readLS(KEY_VISIT, null)
        let v = saved
        if (!v || v.day !== todayKey()) {
          v = rollVisit(album)
          writeLS(KEY_VISIT, v)
          if (v.came) {
            const list = readLS(KEY_COLLECT, [])
            if (!list.some((x) => x.day === v.day && x.file === v.file)) {
              list.push({ day: v.day, file: v.file, name: v.name })
              writeLS(KEY_COLLECT, list)
            }
            setCollection(list)
          }
        }
        setCollection(readLS(KEY_COLLECT, []))
        setVisit(v)
      }, [album])

      useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') setOpen(null) }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [])

      const reroll = useCallback(() => {
        if (!album) return
        const v = rollVisit(album)
        writeLS(KEY_VISIT, v)
        if (v.came) {
          const list = readLS(KEY_COLLECT, [])
          if (!list.some((x) => x.day === v.day && x.file === v.file)) {
            list.push({ day: v.day, file: v.file, name: v.name })
            writeLS(KEY_COLLECT, list)
            setCollection(list)
          }
        }
        setVisit(v)
      }, [album])

      const pickAvatar = useCallback((file) => { setAvatar(file); writeLS(KEY_AVATAR, file) }, [])

      const events = useMemo(() => {
        if (!album || !visit || !visit.came) return []
        const g = album.groups.find((x) => x.id === visit.groupId)
        if (!g) return []
        const out = []
        for (const ev of g.events || []) {
          const chance = typeof ev.chance === 'number' ? ev.chance : 0.35
          if (seeded(`${visit.day}|${g.id}|${ev.title || ev.kind || ''}`) < chance) out.push(ev)
        }
        return out
      }, [album, visit])

      if (status === 'loading') return h('div', { className: 'pond-page' }, h('style', null, css), h('div', { className: 'pond-wrap' }, h('p', { className: 'pond-note' }, '图册翻着呢…')))
      if (status === 'failed') return h('div', { className: 'pond-page' }, h('style', null, css), h('div', { className: 'pond-wrap' }, h('div', { className: 'pond-err' }, `图册没取到：${error}`)))

      const group = visit && visit.came ? album.groups.find((g) => g.id === visit.groupId) : null
      const marks = album.postcardMarks

      const todayView = !visit ? h('div', { className: 'pond-empty' }, '正在掷今天的骰子…') : (visit.came && group
        ? h('div', { className: 'pond-today' },
            h('div', null,
              h('div', { className: 'pond-post-wrap' },
                h('img', { src: `${BASE}/${visit.file}`, alt: visit.name }),
                h(Signature, { marks })),
              h('div', { style: { marginTop: '10px' } },
                h('div', { style: { fontWeight: 600, fontSize: '15px' } }, visit.name),
                h('div', { className: 'pond-note', style: { margin: '4px 0 0' } }, visit.text || ''))),
            h('div', { className: 'pond-today-side' },
              avatar ? h('img', { className: 'pond-avatar', src: `${BASE}/${avatar}`, alt: '今日的鲸鲸' }) : null,
              h('div', { className: 'pond-status' }, album.visit?.comeText || '今天鲸鲸来了。'),
              h('div', { className: 'pond-date' }, todayKey()),
              h('div', { className: 'pond-note', style: { margin: '0' } }, `今天去的地方：${group.title}`),
              h('div', { className: 'pond-note', style: { margin: '0', opacity: .7 } }, group.intro),
              h('div', { className: 'pond-empty', style: { padding: 0 } }, `已经收集 ${collection.length} 张明信片`)))
        : h('div', { className: 'pond-today' },
            h('div', null,
              avatar ? h('img', { className: 'pond-avatar', src: `${BASE}/${avatar}`, alt: '今日的鲸鲸' }) : null),
            h('div', { className: 'pond-today-side' },
              h('div', { className: 'pond-status' }, album.visit?.absentText || '今天鲸鲸没来。'),
              h('div', { className: 'pond-date' }, todayKey()),
              h('div', { className: 'pond-note', style: { margin: 0 } }, album.visit?.absentHint || '明天再来看看？'),
              h('div', { className: 'pond-empty', style: { padding: 0 } }, `已经收集 ${collection.length} 张明信片`),
              h('button', { className: 'pond-btn', onClick: reroll }, '再掷一次（测试用）'))))

      const timeline = album.groups.map((g, i) => h('section', { className: 'pond-stop', key: g.id },
        h('div', { className: 'pond-stop-head' },
          h('span', { className: 'pond-stop-no' }, String(i + 1).padStart(2, '0')),
          h('span', { className: 'pond-stop-title' }, g.title),
          h('span', { className: 'pond-stop-date' }, g.date)),
        h('div', { className: 'pond-stop-intro' }, g.intro),
        g.scenes.length
          ? h('div', { className: 'pond-strip' }, g.scenes.map((it) =>
              h('button', { key: it.file, className: 'pond-shot', onClick: () => setOpen(it) },
                h('img', { src: `${BASE}/${it.file}`, alt: it.name, loading: 'lazy' }),
                h('div', { className: 'pond-shot-name' }, it.name))))
          : null,
        g.postcards.length
          ? h('div', { className: 'pond-post-card' },
              h('div', { className: 'pond-post-label' }, `这一站做成的明信片 · ${g.postcards.length} 张`),
              h('div', { className: 'pond-post-grid' }, g.postcards.map((it) =>
                h('div', { key: it.file, className: 'pond-post' },
                  h('img', { src: `${BASE}/${it.file}`, alt: it.name, loading: 'lazy', onClick: () => setOpen(it) }),
                  h('div', { className: 'pond-post-name' }, it.name)))))
          : null))

      const foodView = h('div', null,
        h('p', { className: 'pond-note' }, '这趟吃到的都收在这条线上：'),
        h('div', { className: 'pond-post-grid' }, album.foodLine.map((it) =>
          h('div', { key: it.file, className: 'pond-post' },
            h('img', { src: `${BASE}/${it.file}`, alt: it.name, loading: 'lazy', onClick: () => setOpen(it) }),
            h('div', { className: 'pond-post-name' }, it.name)))))

      const charView = h('div', null,
        h('p', { className: 'pond-note' }, '挑一个今天来做客的样子：'),
        h('div', { className: 'pond-chars' }, (album.characters || []).map((c) =>
          h('button', { key: c.file, className: 'pond-char', 'data-on': avatar === c.file ? '1' : '0', onClick: () => pickAvatar(c.file) },
            h('img', { src: `${BASE}/${c.file}`, alt: c.name, loading: 'lazy' }),
            h('div', { className: 'pond-char-name' }, c.name)))))

      return h('div', { className: 'pond-page' },
        h('style', null, css),
        h('div', { className: 'pond-wrap' },
          h('div', { className: 'pond-eyebrow' }, album.subtitle),
          h('h1', { className: 'pond-title' }, album.title),
          h('div', { className: 'pond-tabs' },
            h('button', { className: 'pond-tab', 'data-on': view === 'today' ? '1' : '0', onClick: () => setView('today') }, '今日'),
            h('button', { className: 'pond-tab', 'data-on': view === 'timeline' ? '1' : '0', onClick: () => setView('timeline') }, '时间线'),
            h('button', { className: 'pond-tab', 'data-on': view === 'food' ? '1' : '0', onClick: () => setView('food') }, `美食线 ${album.foodLine.length}`),
            h('button', { className: 'pond-tab', 'data-on': view === 'chars' ? '1' : '0', onClick: () => setView('chars') }, `形象 ${(album.characters || []).length}`)),
          view === 'today' ? todayView : view === 'timeline' ? timeline : view === 'food' ? foodView : charView,
          view === 'today' && visit && visit.came && group && (group.scenes.length || events.length)
            ? h('div', null,
                h('div', { className: 'pond-stop-head', style: { marginTop: '26px' } },
                  h('span', { className: 'pond-stop-title', style: { fontSize: '17px' } }, `${group.title} · 这一站`),
                  h('span', { className: 'pond-stop-date' }, group.date)),
                group.scenes.length ? h('div', { className: 'pond-strip' }, group.scenes.map((it) =>
                  h('button', { key: it.file, className: 'pond-shot', onClick: () => setOpen(it) },
                    h('img', { src: `${BASE}/${it.file}`, alt: it.name, loading: 'lazy' }),
                    h('div', { className: 'pond-shot-name' }, it.name)))) : null,
                events.map((ev, k) => h(EventCard, { key: k, ev })))
            : null,
        ),
        open ? h('div', { className: 'pond-modal', onClick: () => setOpen(null) },
          h('div', { className: 'pond-modal-inner', onClick: (e) => e.stopPropagation() },
            h('img', { src: `${BASE}/${open.file}`, alt: open.name }),
            h('h3', null, open.name),
            h('p', null, open.text))) : null,
      )
    }

    function PondEntry(props, ctx) {
      return h('button', {
        type: 'button', title: '大肥鱼的快乐鱼塘',
        onClick: () => { if (ctx && ctx.layout) ctx.layout.selectPanel(PANEL_KEY) },
        style: {
          display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 8px',
          borderRadius: '8px', cursor: 'pointer', border: '1px solid transparent',
          background: 'transparent', color: 'inherit', font: 'inherit', fontSize: '12px',
        },
      }, h('span', { 'aria-hidden': true }, '🐟'), h('span', null, '鱼塘'))
    }

    return {
      inject: ['slots', 'layout'],
      apply(ctx) {
        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register(
          { name: 'main', key: PANEL_KEY }, PondPage,
        )), 'pond-album: 整页图册')
        ctx.effect(() => ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register(
          { name: 'sidebar.footer.action', id: PANEL_KEY, order: 5, label: '鱼塘' },
          (props) => PondEntry(props, ctx),
        )), 'pond-album: 侧栏入口')
      },
    }
  },
})
