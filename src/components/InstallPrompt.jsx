import { useEffect, useState } from 'react'
import { DownloadIcon } from './Icons.jsx'
import { Modal } from './Modal.jsx'

function isStandalone() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    window.navigator.standalone === true
  )
}

function isIOS() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  if (/iPhone|iPad|iPod/.test(ua)) return true
  // iPadOS reports itself as a Mac, but still has a touch screen.
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
}

export function InstallPrompt() {
  const [promptEvent, setPromptEvent] = useState(null)
  const [installed, setInstalled] = useState(isStandalone)
  const [showIOSHelp, setShowIOSHelp] = useState(false)
  const ios = isIOS()

  useEffect(() => {
    if (isStandalone()) setInstalled(true)

    function handleBeforeInstall(event) {
      event.preventDefault()
      if (isStandalone()) return
      setPromptEvent(event)
    }

    function handleInstalled() {
      setPromptEvent(null)
      setInstalled(true)
    }

    function handleDisplayChange() {
      setInstalled(isStandalone())
    }

    const displayMode = window.matchMedia?.('(display-mode: standalone)')
    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleInstalled)
    displayMode?.addEventListener?.('change', handleDisplayChange)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleInstalled)
      displayMode?.removeEventListener?.('change', handleDisplayChange)
    }
  }, [])

  async function handleInstall() {
    if (ios) {
      setShowIOSHelp(true)
      return
    }
    if (!promptEvent) return

    // A deferred prompt is single-use; keep the button from trying it twice.
    const event = promptEvent
    setPromptEvent(null)
    try {
      await event.prompt()
      const choice = await event.userChoice
      if (choice?.outcome === 'accepted') setInstalled(true)
    } catch {
      // The browser can refuse if the install UI is already open.
    }
  }

  if (installed || (!promptEvent && !ios)) return null

  return (
    <>
      <button
        type="button"
        className="install-button"
        onClick={handleInstall}
        aria-label={ios ? 'How to install on iPhone' : 'Install app'}
        title={ios ? 'Install on iPhone' : 'Install app'}
      >
        <DownloadIcon size={15} />
        <span className="install-label">Install</span>
      </button>

      {showIOSHelp ? (
        <Modal
          title="Install on your iPhone"
          subtitle="Add My Daily Planner to your Home Screen."
          labelledBy="install-help-title"
          onClose={() => setShowIOSHelp(false)}
        >
          <ol className="install-steps">
            <li>
              <span className="install-step-number" aria-hidden="true">
                1
              </span>
              <p>
                Open this page in <strong>Safari</strong>. If you are using another browser, switch
                to Safari first.
              </p>
            </li>
            <li>
              <span className="install-step-number" aria-hidden="true">
                2
              </span>
              <p>
                Tap the <strong>Share</strong> button (the square with an arrow pointing up) in
                Safari’s toolbar.
              </p>
            </li>
            <li>
              <span className="install-step-number" aria-hidden="true">
                3
              </span>
              <p>
                Scroll down, choose <strong>Add to Home Screen</strong>, then tap{' '}
                <strong>Add</strong>.
              </p>
            </li>
          </ol>
          <p className="install-note">
            The installed app opens full screen and works offline. iPhone keeps Home Screen app
            data separate from Safari, so if your tasks do not appear after installing, use Export
            data here and Import data in the installed app.
          </p>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowIOSHelp(false)}
            >
              Got it
            </button>
          </div>
        </Modal>
      ) : null}
    </>
  )
}
