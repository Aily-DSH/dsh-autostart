/**
 * dsh-autostart — client half.
 *
 * 在「设置」里加一节「开机自启动」：一个开关 + 延迟秒数。
 * 只调用本插件的 host 路由，不碰注册表；写 Run 键的逻辑全在 lib/index.js。
 */
window.__ModuleLoader__.load({
  id: 'dsh-autostart',
  factory: (require) => {
    const module = { exports: {} }
    const react = require('react')
    const h = react.createElement

    const SECTION = 'settings.section'
    const SECTION_ID = 'dsh-autostart'
    const SECTION_ORDER = 156
    const STATE = 'api/dsh-autostart/state'
    const SET = 'api/dsh-autostart/set'
    const MAX_DELAY = 300

    const styles = {
      root: { display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 820, fontSize: 13 },
      header: { display: 'flex', flexDirection: 'column', gap: 6 },
      title: { fontSize: 15, fontWeight: 600, color: 'var(--dsw-alias-label-primary)', margin: 0 },
      subtitle: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', lineHeight: 1.6, margin: 0 },
      card: {
        border: '1px solid var(--dsw-alias-border-l2)',
        borderRadius: 12,
        background: 'var(--dsw-alias-bg-base)',
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      },
      row: { display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' },
      rowText: { display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 },
      rowTitle: { fontSize: 13, fontWeight: 500, color: 'var(--dsw-alias-label-primary)' },
      rowHint: { fontSize: 12, color: 'var(--dsw-alias-label-tertiary)', lineHeight: 1.55 },
      mono: {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: 11.5,
        color: 'var(--dsw-alias-label-tertiary)',
        overflowWrap: 'anywhere',
      },
      switch: (on, busy) => ({
        appearance: 'none',
        border: '1px solid ' + (on ? 'transparent' : 'var(--dsw-alias-border-l2)'),
        background: on ? 'var(--dsw-alias-state-business-primary)' : 'var(--dsw-alias-bg-base)',
        borderRadius: 999,
        width: 40,
        height: 22,
        flex: '0 0 auto',
        cursor: busy ? 'progress' : 'pointer',
        position: 'relative',
        opacity: busy ? 0.7 : 1,
        transition: 'background 120ms ease',
        padding: 0,
      }),
      knob: (on) => ({
        position: 'absolute',
        top: 2,
        left: on ? 20 : 2,
        width: 16,
        height: 16,
        borderRadius: '50%',
        background: on ? '#fff' : 'var(--dsw-alias-label-tertiary)',
        transition: 'left 120ms ease',
      }),
      delayRow: { display: 'flex', alignItems: 'center', gap: 10 },
      input: {
        width: 84,
        padding: '6px 8px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-border-l2)',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        fontSize: 13,
      },
      button: {
        padding: '6px 12px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-border-l2)',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        cursor: 'pointer',
        fontSize: 12,
      },
      note: (tone) => ({
        fontSize: 12,
        lineHeight: 1.6,
        color: tone === 'error' ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-label-secondary)',
      }),
    }

    function AutoStartPanel() {
      const [state, setState] = react.useState(null)
      const [delay, setDelay] = react.useState('15')
      const [busy, setBusy] = react.useState(false)
      const [error, setError] = react.useState('')
      const [note, setNote] = react.useState('')
      const dirtyRef = react.useRef(false)

      const load = react.useCallback(async () => {
        try {
          const response = await fetch(STATE, { credentials: 'same-origin', headers: { accept: 'application/json' } })
          const payload = await response.json().catch(() => null)
          if (!response.ok) throw new Error((payload && payload.error) || 'HTTP ' + response.status)
          setState(payload)
          if (!dirtyRef.current) setDelay(String((payload && payload.delaySeconds) ?? 15))
          setError('')
        } catch (cause) {
          setError('读取状态失败：' + (cause && cause.message ? cause.message : String(cause)))
        }
      }, [])

      react.useEffect(() => {
        load()
        const timer = setInterval(load, 30000)
        return () => clearInterval(timer)
      }, [load])

      const send = async (enabled, seconds) => {
        setBusy(true)
        setNote('')
        try {
          const rawSeconds = String(seconds ?? '').trim()
          const body = { enabled }
          if (rawSeconds !== '' && Number.isFinite(Number(rawSeconds))) body.delaySeconds = Number(rawSeconds)
          const response = await fetch(SET, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          })
          const payload = await response.json().catch(() => null)
          if (!response.ok) throw new Error((payload && payload.error) || 'HTTP ' + response.status)
          dirtyRef.current = false
          setState(payload)
          setDelay(String((payload && payload.delaySeconds) ?? seconds))
          setError('')
          setNote(enabled ? '已开启：下次登录 Windows 时会自动打开。' : '已关闭：不再随登录启动。')
        } catch (cause) {
          setError('保存失败：' + (cause && cause.message ? cause.message : String(cause)))
        } finally {
          setBusy(false)
        }
      }

      const supported = !state || state.supported !== false
      const on = Boolean(state && state.enabled)

      return h('div', { style: styles.root }, [
        h('header', { key: 'h', style: styles.header }, [
          h('h2', { key: 't', style: styles.title }, '开机自启动'),
          h('p', { key: 's', style: styles.subtitle },
            '登录 Windows 后自动打开 DeepSeek Harness。只写入当前用户（HKCU）的启动项，不需要管理员权限。'),
        ]),
        !supported
          ? h('div', { key: 'unsupported', style: styles.card }, [
            h('span', { key: 't', style: styles.rowTitle }, '当前系统不支持'),
            h('span', { key: 'd', style: styles.rowHint }, '开机自启动目前只实现了 Windows。'),
          ])
          : h('div', { key: 'card', style: styles.card }, [
            h('div', { key: 'row', style: styles.row }, [
              h('div', { key: 'txt', style: styles.rowText }, [
                h('span', { key: 't', style: styles.rowTitle }, '登录时自动启动'),
                h('span', { key: 'd', style: styles.rowHint },
                  on ? '已启用。启动器会在登录后等待程序就绪再打开，磁盘慢也不会失败。'
                    : '关闭时不会随登录启动，仍可手动打开。'),
              ]),
              h('button', {
                key: 'sw',
                role: 'switch',
                'aria-checked': on,
                'aria-label': on ? '关闭开机自启动' : '开启开机自启动',
                style: styles.switch(on, busy),
                disabled: busy || !state,
                onClick: () => send(!on, delay),
              }, h('span', { style: styles.knob(on) })),
            ]),
            state
              ? h('div', { key: 'meta', style: styles.rowText }, [
                h('span', { key: 'exe', style: styles.mono }, '目标程序　' + state.exe),
                h('span', { key: 'vbs', style: styles.mono }, '启动器　　' + state.launcher),
              ])
              : null,
            state && state.enabled && !state.managed
              ? h('div', { key: 'legacy', style: styles.note('error') },
                '检测到启动项由旧脚本设置（' + state.value + '）。在下面点一次「保存」就会改用本插件的启动器。')
              : null,
          ]),
        supported
          ? h('div', { key: 'delay', style: styles.card }, [
            h('div', { key: 'txt', style: styles.rowText }, [
              h('span', { key: 't', style: styles.rowTitle }, '启动延迟'),
              h('span', { key: 'd', style: styles.rowHint },
                '登录后等待多少秒再启动；D: 盘慢或开机自检时间长时可以调大。启动器还会继续等待程序文件出现，最多 5 分钟。'),
            ]),
            h('div', { key: 'row', style: styles.delayRow }, [
              h('input', {
                key: 'in',
                type: 'number',
                min: 0,
                max: MAX_DELAY,
                step: 1,
                value: delay,
                disabled: busy,
                style: styles.input,
                onChange: (event) => {
                  dirtyRef.current = true
                  setDelay(event.target.value)
                },
              }),
              h('span', { key: 'unit', style: styles.rowHint }, '秒'),
              h('button', {
                key: 'save',
                style: styles.button,
                disabled: busy || !state,
                onClick: () => send(on, delay),
              }, on ? '保存并更新启动器' : '保存延迟'),
            ]),
          ])
          : null,
        note ? h('div', { key: 'note', style: styles.note('ok') }, note) : null,
        error ? h('div', { key: 'err', style: styles.note('error') }, error) : null,
      ])
    }

    const inject = ['slots']

    function apply(ctx) {
      let dispose
      const mount = () => {
        if (dispose || !ctx.slots) return
        try {
          if (typeof ctx.slots.spec === 'function' && ctx.slots.spec(SECTION) === undefined) return
          dispose = ctx.slots.register({
            name: SECTION,
            id: SECTION_ID,
            order: SECTION_ORDER,
            label: () => '开机自启动',
            inject: () => ({}),
          }, AutoStartPanel)
        } catch (cause) {
          const message = cause && typeof cause.message === 'string' ? cause.message : ''
          if (message.includes('already has an entry with id')) return
          console.warn('[dsh-autostart] section mount failed', cause)
        }
      }
      mount()
      if (!dispose && typeof ctx.on === 'function') {
        try {
          ctx.on('slots/changed', mount)
        } catch {
          // Without the change feed the first attempt is all we get.
        }
      }
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => () => {
          if (typeof dispose === 'function') {
            try {
              dispose()
            } catch {
              // Already disposed.
            }
          }
          dispose = undefined
        }, 'dsh-autostart: settings section')
      }
    }

    module.exports.apply = apply
    module.exports.inject = inject
    return module.exports
  },
})
