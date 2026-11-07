import { PageHeader } from './PageHeader.jsx'
import { BookIcon, DownloadIcon, HelpIcon, SparkleIcon } from './Icons.jsx'

const FAQS = [
  {
    question: 'Where are my tasks and notes stored?',
    answer:
      'Everything is saved in this browser with local storage. There is no account or server, so your tasks cannot sync to another device unless you export a backup and import it there.',
  },
  {
    question: 'How do I install the planner?',
    answer:
      'Use the install button in the header. On Android or desktop Chrome/Edge it opens the browser install prompt. On iPhone or iPad, open the site in Safari, tap Share, then Add to Home Screen.',
  },
  {
    question: 'Does it work without internet?',
    answer:
      'Yes. After the production app has loaded once, its shell is cached and opens offline. Adding, completing and editing tasks still works; everything is stored locally. Development mode does not register the offline worker.',
  },
  {
    question: 'How do I keep my data safe?',
    answer:
      'Open Backup & restore and export a JSON backup regularly. Clearing browser site data, using private mode, or uninstalling the browser can remove local tasks. Import the backup to restore tasks and notes.',
  },
  {
    question: 'Why did my focus timer keep counting while I was away?',
    answer:
      'The timer is based on the real end time rather than a simple tick count. If you switch tabs, the clock catches up when you return. If you close the app entirely, the saved session is reconciled the next time it opens.',
  },
  {
    question: 'Can I change the greeting name?',
    answer:
      'Yes. Open Settings from the menu and enter a display name. It is stored locally and used only in your greeting.',
  },
]

export function HelpView({ onNavigate }) {
  return (
    <div className="help-view">
      <PageHeader
        eyebrow="A little support"
        title="Help & support"
        subtitle="Simple answers for a simple, private planner."
      />

      <section className="help-intro card">
        <span className="heading-icon tone-mint"><HelpIcon size={22} /></span>
        <div>
          <h2>No tickets, no queues.</h2>
          <p>
            The planner runs entirely in your browser. Most questions are about storage, installation
            or backups — and the answers live right here.
          </p>
        </div>
      </section>

      <div className="faq-list">
        {FAQS.map((item, index) => (
          <details className="faq-item card" key={item.question} open={index === 0}>
            <summary>
              <span>{item.question}</span>
              <span className="faq-plus" aria-hidden="true">+</span>
            </summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>

      <section className="help-links">
        <button type="button" className="card help-link" onClick={() => onNavigate('backup')}>
          <DownloadIcon size={20} />
          <span><strong>Make a backup</strong><small>Export your tasks and notes</small></span>
        </button>
        <button type="button" className="card help-link" onClick={() => onNavigate('notes')}>
          <BookIcon size={20} />
          <span><strong>Read your notes</strong><small>Everything you jotted down</small></span>
        </button>
      </section>

      <p className="help-footer">
        <SparkleIcon size={14} />
        My Daily Planner is designed to stay quiet, local and yours.
      </p>
    </div>
  )
}
