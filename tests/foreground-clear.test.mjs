// SPDX-License-Identifier: LicenseRef-MITNC-1.1
// Rights-Reserved: TDM reserved under EU 2019/790 Art. 4(3), subject to LICENSE
/**
 * Behaviour tests for foreground (focus) clearing of live notifications.
 *
 * Returning to a visible, focused window — or entering a session in the main
 * view while foregrounded — closes that root session's live notifications.
 * A notification click owns its activation instead: clicking A never clears
 * the session B that stays on screen when navigation degrades.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { createHarness, flattenTree, session } from './helpers/client-harness.mjs'

/** Create a settings test notification through the real button handler. */
function sendTestNotification(h) {
  const component = h.registration.component
  const tree = component({ view: 'page', form: h.form, t: h.ctx.locale.bind('notice'), ...h.registration.injectFace })
  const button = flattenTree(tree).find((node) => node !== null && typeof node === 'object' && node.type === 'Button')
  button.props.onClick({})
  return h.notifications().at(-1)
}

test('refocusing the window clears only the current main-view session, after ~100 ms', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1', { retainedBy: { mainView: 1 } }),
      s2: session('s2'),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  h.emit('api-session/error', 's2', 'boom')
  const [first, second] = h.notifications()

  h.activateForeground()
  assert.equal(first.closed, false, 'the merge window delays the clear')
  h.advance(100)

  assert.equal(first.closed, true, 'current session cleared on focus')
  assert.equal(second.closed, false, 'other session untouched')
})

test('mounting and same-root list events do not clear anything', () => {
  const h = createHarness({ summaries: { s1: session('s1', { retainedBy: { mainView: 1 } }) } })
  h.emit('api-session/error', 's1', 'boom')
  const [notification] = h.notifications()

  h.advance(1000)
  assert.equal(notification.closed, false, 'mount alone never clears')

  // A list event that keeps the same main-view root is not a new entry.
  h.focusDocument(true)
  h.setMainRetained({ s1: 1 })
  h.advance(100)
  assert.equal(notification.closed, false, 'same-root list event is a no-op')
})

test('entering a session in the main view while foregrounded clears that session', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1', { retainedBy: { mainView: 1 } }),
      s2: session('s2'),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  h.emit('api-session/error', 's2', 'boom')
  const [first, second] = h.notifications()

  h.focusDocument(true)
  h.setMainRetained({ s2: 1 })
  h.advance(100)

  assert.equal(second.closed, true, 'entered session cleared')
  assert.equal(first.closed, false, 'previous session untouched by the switch itself')
})

test('a programmatic switch while in the background does not clear, until the next focus', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1', { retainedBy: { mainView: 1 } }),
      s2: session('s2'),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  h.emit('api-session/error', 's2', 'boom')
  const [first, second] = h.notifications()

  h.focusDocument(false)
  h.setVisibilityState('hidden')
  h.setMainRetained({ s2: 1 })
  h.advance(300)
  assert.equal(first.closed, false)
  assert.equal(second.closed, false, 'background switch clears nothing')

  h.activateForeground()
  h.advance(100)
  assert.equal(second.closed, true, 'focusing afterwards clears the now-current session')
  assert.equal(first.closed, false)
})

test('focus events while hidden or unfocused clear nothing', () => {
  for (const setup of [
    (h) => {
      h.setVisibilityState('hidden')
      h.focusDocument(true)
    },
    (h) => {
      h.setVisibilityState('visible')
      h.focusDocument(false)
    },
  ]) {
    const h = createHarness({ summaries: { s1: session('s1', { retainedBy: { mainView: 1 } }) } })
    h.emit('api-session/error', 's1', 'boom')
    const [notification] = h.notifications()
    setup(h)
    h.fireWindowFocus()
    h.fireVisibilityChange()
    h.advance(200)
    assert.equal(notification.closed, false, 'both visible and focused are required')
  }
})

test('no current session (home/settings style) clears nothing', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1', { retainedBy: { mainView: 1 } }),
      s2: session('s2'),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  const [notification] = h.notifications()

  h.setMainRetained({})
  h.activateForeground()
  h.advance(200)
  assert.equal(notification.closed, false, 'no retained main-view session means no-op')
})

test('a subagent or side session in the main view maps to its root', () => {
  for (const origin of ['subagent', 'side']) {
    const h = createHarness({
      summaries: {
        root1: session('root1'),
        child: session('child', { origin, parentId: 'root1', retainedBy: { mainView: 1 } }),
        other: session('other'),
      },
    })
    h.emit('api-session/error', 'root1', 'boom')
    h.emit('api-session/error', 'other', 'boom')
    const [rootNotification, otherNotification] = h.notifications()

    h.activateForeground()
    h.advance(100)

    assert.equal(rootNotification.closed, true, `${origin} in main view clears its root`)
    assert.equal(otherNotification.closed, false)
  }
})

test('a side-child notification is grouped under its root on focus', () => {
  const h = createHarness({
    summaries: {
      root1: session('root1', { retainedBy: { mainView: 1 } }),
      sideChild: session('sideChild', { origin: 'side', parentId: 'root1' }),
    },
    value: { replaceBySession: false },
  })
  h.emit('api-session/error', 'sideChild', 'boom')
  h.emit('api-session/error', 'root1', 'boom')
  const [sideNotification, rootNotification] = h.notifications()

  h.activateForeground()
  h.advance(100)

  assert.equal(sideNotification.closed, true, 'side child notification belongs to the root')
  assert.equal(rootNotification.closed, true)
})

test('an unresolvable main-view chain (cycle or missing parent) clears nothing', () => {
  const cases = [
    {
      a: session('a', { origin: 'subagent', parentId: 'b', retainedBy: { mainView: 1 } }),
      b: session('b', { origin: 'subagent', parentId: 'a' }),
    },
    {
      a: session('a', { origin: 'side', parentId: 'ghost', retainedBy: { mainView: 1 } }),
    },
  ]
  for (const summaries of cases) {
    const h = createHarness({ summaries: { ...summaries, root1: session('root1') } })
    h.emit('api-session/error', 'root1', 'boom')
    const [notification] = h.notifications()
    h.activateForeground()
    h.advance(200)
    assert.equal(notification.closed, false, 'unconfirmable attribution stays conservative')
  }
})

test('focus clears every live notification of the root, not just the latest', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1', { retainedBy: { mainView: 1 } }),
      s2: session('s2'),
    },
    value: { replaceBySession: false },
  })
  h.emit('api-session/error', 's1', 'first')
  h.emit('api-session/error', 's1', 'second')
  h.emit('api-session/error', 's2', 'boom')
  const [first, second, other] = h.notifications()

  h.activateForeground()
  h.advance(100)

  assert.equal(first.closed, true)
  assert.equal(second.closed, true)
  assert.equal(other.closed, false)
})

test('test notifications never take part in foreground clearing', () => {
  const h = createHarness({ summaries: { s1: session('s1', { retainedBy: { mainView: 1 } }) } })
  h.emit('api-session/error', 's1', 'boom')
  const testNotification = sendTestNotification(h)
  const [sessionNotification] = h.notifications()

  h.activateForeground()
  h.advance(200)

  assert.equal(sessionNotification.closed, true)
  assert.equal(testNotification.closed, false, 'the settings test notification is untouched')
})

test('repeated focus/visibility events are idempotent', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1', { retainedBy: { mainView: 1 } }),
      s2: session('s2'),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  h.emit('api-session/error', 's2', 'boom')
  const [first, second] = h.notifications()

  h.activateForeground()
  h.activateForeground()
  h.fireWindowFocus()
  h.fireVisibilityChange()
  h.advance(100)
  h.activateForeground()
  h.advance(100)

  assert.equal(first.closed, true)
  assert.equal(second.closed, false)
})

test('two retained roots (navigation transient) keep the original root selected', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1', { retainedBy: { mainView: 1 } }),
      s2: session('s2'),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  h.emit('api-session/error', 's2', 'boom')
  const [first, second] = h.notifications()

  h.focusDocument(true)
  h.setMainRetained({ s1: 1, s2: 1 })
  h.advance(200)
  assert.equal(first.closed, false, 'the transient alone enters no new session')
  assert.equal(second.closed, false)

  h.fireWindowFocus()
  h.advance(100)
  assert.equal(first.closed, true, 'the still-retained original root keeps the selection')
  assert.equal(second.closed, false)

  h.setMainRetained({ s2: 1 })
  h.advance(100)
  assert.equal(second.closed, true, 'once the transient settles, the new root is entered')
})

test('clicking a notification closes every live notification of its root only', () => {
  const h = createHarness({
    summaries: { s1: session('s1'), s2: session('s2') },
    value: { replaceBySession: false },
  })
  h.emit('api-session/error', 's1', 'first')
  h.emit('api-session/error', 's1', 'second')
  h.emit('api-session/error', 's2', 'boom')
  const [first, second, other] = h.notifications()

  first.onclick()

  assert.deepEqual(h.navigations(), ['s1'])
  assert.equal(first.closed, true)
  assert.equal(second.closed, true, 'same-root notifications close together')
  assert.equal(other.closed, false)
})

test('a click whose navigation succeeds does not clear the session it navigated away from', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1'),
      s2: session('s2', { retainedBy: { mainView: 1 } }),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  h.emit('api-session/error', 's2', 'boom')
  const [clicked, other] = h.notifications()

  h.focusDocument(true)
  clicked.onclick()
  // Navigation lands on s1; its list event arrives inside the merge window.
  h.setMainRetained({ s1: 1 })
  h.advance(300)

  assert.deepEqual(h.navigations(), ['s1'])
  assert.equal(clicked.closed, true)
  assert.equal(other.closed, false, 'the click activation clears only the clicked root')
})

test('failed click navigation (archived, missing service, throw) never clears the displayed session', () => {
  const setups = [
    ['archived', (h) => h.setArchivedSessionIds(['s1'])],
    ['missing-service', null],
    ['throw', (h) => h.setOpenSessionThrows(true)],
  ]
  for (const [name, setup] of setups) {
    const options = { summaries: { s1: session('s1'), s2: session('s2', { retainedBy: { mainView: 1 } }) } }
    if (name === 'missing-service') options.uiWorkspaceAvailable = false
    const h = createHarness(options)
    if (setup !== null) setup(h)
    h.emit('api-session/error', 's1', 'boom')
    h.emit('api-session/error', 's2', 'boom')
    const [clicked, displayed] = h.notifications()

    h.focusDocument(true)
    const originalWarn = console.warn
    console.warn = () => {}
    try {
      clicked.onclick()
    } finally {
      console.warn = originalWarn
    }
    // The focus event trailing the click is part of the same activation.
    h.fireWindowFocus()
    h.advance(300)

    assert.equal(clicked.closed, true, `${name}: clicked notification closes`)
    assert.equal(displayed.closed, false, `${name}: displayed session B is not cleared`)
  }
})

test('race: focus before click — the click cancels the generic clear', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1'),
      s2: session('s2', { retainedBy: { mainView: 1 } }),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  h.emit('api-session/error', 's2', 'boom')
  const [clicked, displayed] = h.notifications()

  h.focusDocument(true)
  h.fireWindowFocus()
  clicked.onclick()
  h.advance(300)

  assert.equal(clicked.closed, true)
  assert.equal(displayed.closed, false, 'generic clear of the displayed session was cancelled')
})

test('race: click before focus — the trailing focus is suppressed within the window only', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1'),
      s2: session('s2', { retainedBy: { mainView: 1 } }),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  h.emit('api-session/error', 's2', 'boom')
  const [clicked, displayed] = h.notifications()

  h.focusDocument(true)
  clicked.onclick()
  h.fireWindowFocus()
  h.advance(300)
  assert.equal(clicked.closed, true)
  assert.equal(displayed.closed, false, 'trailing focus belongs to the click activation')

  // A genuinely new activation after the window clears the current session.
  h.fireWindowFocus()
  h.advance(100)
  assert.equal(displayed.closed, true)
})

test('missing retainedBy degrades to a no-op without throwing', () => {
  const h = createHarness({ summaries: { s1: session('s1') } })
  h.emit('api-session/error', 's1', 'boom')
  const [notification] = h.notifications()

  h.activateForeground()
  h.advance(200)
  assert.equal(notification.closed, false)
})

test('missing session-list API degrades to a no-op without throwing', () => {
  let h
  const originalWarn = console.warn
  console.warn = () => {}
  try {
    h = createHarness({ listAvailable: false, summaries: { s1: session('s1') } })
  } finally {
    console.warn = originalWarn
  }
  h.emit('api-session/error', 's1', 'boom')
  const [notification] = h.notifications()

  h.activateForeground()
  h.advance(200)
  assert.equal(notification.closed, false)
})

test('a throwing list snapshot degrades to a no-op without throwing', () => {
  let h
  const originalWarn = console.warn
  console.warn = () => {}
  try {
    h = createHarness({ listSnapshotThrows: true, summaries: { s1: session('s1', { retainedBy: { mainView: 1 } }) } })
  } finally {
    console.warn = originalWarn
  }
  h.emit('api-session/error', 's1', 'boom')
  const [notification] = h.notifications()

  h.activateForeground()
  h.advance(200)
  assert.equal(notification.closed, false)
})

test('without a list subscription, focus still reads the snapshot directly', () => {
  const h = createHarness({
    listSubscribeAvailable: false,
    summaries: { s1: session('s1', { retainedBy: { mainView: 1 } }) },
  })
  h.emit('api-session/error', 's1', 'boom')
  const [notification] = h.notifications()

  h.activateForeground()
  h.advance(100)
  assert.equal(notification.closed, true)
})

test('dispose removes every listener and timer; later events do nothing', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1', { retainedBy: { mainView: 1 } }),
      s2: session('s2'),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  h.emit('api-session/error', 's2', 'boom')

  assert.ok(h.windowListenerCount('focus') > 0, 'focus listener registered')
  assert.ok(h.documentListenerCount('visibilitychange') > 0, 'visibility listener registered')
  assert.ok(h.listListenerCount() > 0, 'list listeners registered')
  assert.equal(h.listListenerCount(), 1, 'exactly one shared list subscription exists')

  h.activateForeground()
  assert.ok(h.pendingTimerCount() > 0, 'a merge-window timer is pending before disposal')
  h.dispose()

  assert.equal(h.windowListenerCount('focus'), 0)
  assert.equal(h.documentListenerCount('visibilitychange'), 0)
  assert.equal(h.listListenerCount(), 0)
  assert.equal(h.pendingTimerCount(), 0, 'the pending timer was cancelled, not merely ignored')

  const closedBefore = h.notifications().map((notification) => notification.closed)
  h.fireWindowFocus()
  h.fireVisibilityChange()
  h.setMainRetained({ s2: 1 })
  h.advance(1000)
  assert.equal(h.pendingTimerCount(), 0, 'no timer is scheduled after disposal')
  assert.deepEqual(
    h.notifications().map((notification) => notification.closed),
    closedBefore,
    'no handler or timer survives disposal',
  )
})

test('expiry clears only the root current at that moment (focus A, switch to B)', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1', { retainedBy: { mainView: 1 } }),
      s2: session('s2'),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  h.emit('api-session/error', 's2', 'boom')
  const [first, second] = h.notifications()

  h.focusDocument(true)
  h.fireWindowFocus()
  h.setMainRetained({ s2: 1 })
  h.advance(100)

  assert.equal(first.closed, false, 'the root left within the window is not cleared')
  assert.equal(second.closed, true, 'only the root current at expiry is cleared')
})

test('switching to no session before expiry clears nothing', () => {
  const h = createHarness({
    summaries: {
      s1: session('s1', { retainedBy: { mainView: 1 } }),
      s2: session('s2'),
    },
  })
  h.emit('api-session/error', 's1', 'boom')
  h.emit('api-session/error', 's2', 'boom')
  const [first, second] = h.notifications()

  h.focusDocument(true)
  h.fireWindowFocus()
  h.setMainRetained({})
  h.advance(200)

  assert.equal(first.closed, false, 'no current root at expiry means no clear')
  assert.equal(second.closed, false)
})

test('clicking the test notification claims the activation and spares the current session', () => {
  const h = createHarness({ summaries: { s1: session('s1', { retainedBy: { mainView: 1 } }) } })
  h.emit('api-session/error', 's1', 'boom')
  const testNotification = sendTestNotification(h)
  const [sessionNotification] = h.notifications()

  h.focusDocument(true)
  h.fireWindowFocus()
  testNotification.onclick()
  h.fireWindowFocus()
  h.advance(300)

  assert.equal(testNotification.closed, true, 'the test notification itself closes')
  assert.equal(sessionNotification.closed, false, 'the trailing focus does not clear the current session')

  h.fireWindowFocus()
  h.advance(100)
  assert.equal(sessionNotification.closed, true, 'a later genuine activation still clears it')
})

test('a non-ready list phase makes foreground clearing a no-op until ready again', () => {
  const h = createHarness({ summaries: { s1: session('s1', { retainedBy: { mainView: 1 } }) } })
  h.emit('api-session/error', 's1', 'boom')
  const [notification] = h.notifications()

  h.setListPhase('loading')
  h.activateForeground()
  h.advance(200)
  assert.equal(notification.closed, false, 'stale retention in a non-ready snapshot is not read')

  h.setListPhase('ready')
  h.fireWindowFocus()
  h.advance(100)
  assert.equal(notification.closed, true, 'clearing works again once the snapshot is ready')
})

test('same-root notifications still clear together after the root metadata is removed', () => {
  const h = createHarness({
    summaries: {
      root1: session('root1', { retainedBy: { mainView: 1 } }),
      sideChild: session('sideChild', { origin: 'side', parentId: 'root1' }),
      other: session('other'),
    },
    value: { replaceBySession: false },
  })
  h.emit('api-session/error', 'sideChild', 'boom')
  h.emit('api-session/error', 'root1', 'boom')
  h.emit('api-session/error', 'other', 'boom')
  const [sideNotification, rootNotification, otherNotification] = h.notifications()

  // Removal deletes the root's metadata (and closes its own notification);
  // the side child's parent chain can no longer be walked from metadata.
  h.emit('api-session/removed', 'root1')
  assert.equal(rootNotification.closed, true, 'setup: removal closed the root notification itself')
  assert.equal(sideNotification.closed, false, 'setup: side-child notification still live')

  h.activateForeground()
  h.advance(100)

  assert.equal(sideNotification.closed, true, 'saved root attribution still groups it under root1')
  assert.equal(otherNotification.closed, false)
})

test('a reparented child follows its current root, not the saved creation-time root', () => {
  const h = createHarness({
    summaries: {
      rootA: session('rootA', { retainedBy: { mainView: 1 } }),
      rootB: session('rootB'),
      child: session('child', { origin: 'side', parentId: 'rootA' }),
      other: session('other'),
    },
    value: { replaceBySession: false },
  })
  h.emit('api-session/error', 'child', 'boom')
  h.emit('api-session/error', 'rootA', 'boom')
  h.emit('api-session/error', 'other', 'boom')
  const [childNotification, rootANotification, otherNotification] = h.notifications()

  // The child is reparented from rootA to rootB through the session list;
  // its creation-time saved root is still rootA.
  h.setSummaries({
    rootA: session('rootA', { retainedBy: { mainView: 1 } }),
    rootB: session('rootB'),
    child: session('child', { origin: 'side', parentId: 'rootB' }),
    other: session('other'),
  })

  h.activateForeground()
  h.advance(100)
  assert.equal(rootANotification.closed, true, 'setup: focusing A closed A itself')
  assert.equal(childNotification.closed, false, 'focusing the old root A must not clear the reparented child')
  assert.equal(otherNotification.closed, false)

  h.setMainRetained({ rootB: 1 })
  h.advance(100)
  assert.equal(childNotification.closed, true, 'entering the current root B clears the reparented child')
  assert.equal(otherNotification.closed, false, 'unrelated notifications stay untouched')
})

test('re-running apply does not duplicate foreground listeners', () => {
  const h = createHarness({ summaries: { s1: session('s1', { retainedBy: { mainView: 1 } }) } })
  assert.equal(h.windowListenerCount('focus'), 1)
  assert.equal(h.documentListenerCount('visibilitychange'), 1)

  h.loaded.module.apply(h.ctx)

  assert.equal(h.windowListenerCount('focus'), 1, 're-init tears the old handler down first')
  assert.equal(h.documentListenerCount('visibilitychange'), 1)

  h.emit('api-session/error', 's1', 'boom')
  const [notification] = h.notifications()
  h.activateForeground()
  h.advance(100)
  assert.equal(notification.closed, true, 'foreground clearing still works after re-init')
})
