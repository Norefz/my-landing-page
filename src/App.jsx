import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { ImPacman } from 'react-icons/im';
import { SiHyprland, SiOpenjdk, SiOpencv, SiUltralytics, SiZsh } from 'react-icons/si';
import {
  ArrowLeft,
  ArrowDownToLine,
  ArrowUpRight,
  CalendarDays,
  Check,
  Code2,
  ExternalLink,
  FileText,
  Globe2,
  Github,
  GitCommitHorizontal,
  ImageOff,
  Linkedin,
  Mail,
  X,
} from 'lucide-react';
import { allProjects, archiveProjects, education, experience, profile, projects, technologies } from './data.js';

const iconForProfileLink = {
  github: Github,
  linkedin: Linkedin,
  email: Mail,
};
const technologyByName = Object.fromEntries(
  [
    ...technologies,
    { name: 'Hyprland', Icon: SiHyprland, color: '#00a4ff' },
    { name: 'Zsh', Icon: SiZsh, color: '#f0f6fc' },
    { name: 'Java', Icon: SiOpenjdk, color: '#e76f00' },
    { name: 'YOLO11', Icon: SiUltralytics, color: '#8b5cf6' },
    { name: 'OpenCV', Icon: SiOpencv, color: '#5c3ee8' },
  ].map(({ name, Icon, color }) => [name, { Icon, color }]),
);

function Dialog({ open, titleId, onClose, initialFocusRef, className = '', preventLenis = false, children }) {
  const dialogRef = useRef(null);
  const returnFocusRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return undefined;

    returnFocusRef.current = document.activeElement;
    dialog.showModal();
    initialFocusRef?.current?.focus({ preventScroll: true });

    return () => {
      if (dialog.open) dialog.close();
      const previousTarget = returnFocusRef.current;
      requestAnimationFrame(() => previousTarget?.focus?.({ preventScroll: true }));
    };
  }, [open, initialFocusRef]);

  function handleCancel(event) {
    event.preventDefault();
    onClose();
  }

  function handleBackdropClick(event) {
    if (event.target === dialogRef.current) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className={`modal ${className}`}
      data-lenis-prevent={preventLenis ? '' : undefined}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      {children}
    </dialog>
  );
}

function Section({ id, title, children, className = '', action = null }) {
  const sectionRef = useRef(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!section || reducedMotion.matches || !('IntersectionObserver' in window)) {
      setRevealed(true);
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setRevealed(true);
        observer.disconnect();
      }
    }, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`section ${className}`}
      aria-labelledby={`${id}-title`}
      data-revealed={revealed ? 'true' : 'false'}
    >
      <div className="section-windowbar" aria-hidden="true">
        <div className="section-terminal-location">
          <PacmanMark />
          <code>~/portfolio/{id}</code>
        </div>
        <WindowControls />
      </div>
      <div className="section-body">
        <div className="section-heading">
          <h2 id={`${id}-title`} className="section-title">{title}</h2>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}

function PacmanMark() {
  return <ImPacman className="pacman-mark" aria-hidden="true" />;
}

function WindowControls() {
  return (
    <div className="window-controls" aria-hidden="true">
      <span className="window-control window-control-close" />
      <span className="window-control window-control-minimize" />
      <span className="window-control window-control-expand" />
    </div>
  );
}

function PortfolioNavigation({ archive = false }) {
  const navRef = useRef(null);
  const links = archive
    ? [
        { label: 'Home', href: '/#profile' },
        { label: 'Experience', href: '/#experience-education' },
        { label: 'Projects', href: '#all-projects' },
        { label: 'Contact Me', href: '/#contact' },
      ]
    : [
        { label: 'Home', href: '#profile' },
        { label: 'Experience', href: '#experience-education' },
        { label: 'Projects', href: '#projects' },
        { label: 'Contact Me', href: '#contact' },
      ];

  function moveIndicator(target) {
    const nav = navRef.current;
    const link = target.closest('a');
    if (!nav || !link || !nav.contains(link)) return;

    const navLeft = nav.getBoundingClientRect().left;
    const linkRect = link.getBoundingClientRect();
    nav.style.setProperty('--nav-indicator-x', `${linkRect.left - navLeft}px`);
    nav.style.setProperty('--nav-indicator-width', `${linkRect.width}px`);
    nav.style.setProperty('--nav-indicator-opacity', '1');
  }

  function hideIndicator() {
    navRef.current?.style.setProperty('--nav-indicator-opacity', '0');
  }

  return (
    <header className="waybar">
      <nav
        ref={navRef}
        className="workspace-nav"
        aria-label="Portfolio section navigation"
        onPointerOver={(event) => moveIndicator(event.target)}
        onPointerLeave={hideIndicator}
        onFocus={(event) => moveIndicator(event.target)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) hideIndicator();
        }}
      >
        {links.map(({ label, href }) => <a key={label} href={href}>{label}</a>)}
      </nav>
    </header>
  );
}

function HeroTerminal() {
  return (
    <aside className="hero-terminal" aria-label="Erlan’s profile summary">
      <div className="terminal-windowbar">
        <code>~/portfolio/overview</code>
      </div>
      <pre className="terminal-output"><code><span className="prompt">$</span> whoami{'\n'}<strong>Erlangga Bintang Pratama</strong>{'\n\n'}<span className="prompt">$</span> role{'\n'}Software Engineer{'\n\n'}<span className="prompt">$</span> location{'\n'}Salatiga, Indonesia</code></pre>
    </aside>
  );
}

function ProjectCard({ project }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article className="project-window">
      <div className="project-windowbar">
        <div className="project-window-title">
          <PacmanMark />
          <code>~/projects/{project.windowLabel}</code>
        </div>
        <WindowControls />
      </div>
      <div className="project-row">
        <div className="project-visual">
          {project.image && !imageFailed ? (
            <img
              src={project.image}
              alt={project.imageAlt}
              width="640"
              height="420"
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="image-pending" role="img" aria-label={`${project.imageAlt}. Screenshot not available yet.`}>
              <Code2 size={28} aria-hidden="true" />
              <span>Screenshot not available yet</span>
            </div>
          )}
        </div>
        <div className="project-copy">
          <div className="project-heading-row"><h3>{project.name}</h3></div>
          <p className="project-description">{project.description}</p>
          <ul className="project-stack" aria-label={`${project.name} technologies`}>
            {project.stack.map((technology) => {
              const stackTechnology = technologyByName[technology];
              const StackIcon = stackTechnology?.Icon ?? Code2;
              return (
                <li key={technology}>
                  <StackIcon style={{ color: stackTechnology?.color ?? '#b8c0cc' }} aria-hidden="true" />
                  <span>{technology}</span>
                </li>
              );
            })}
          </ul>
          <div className="project-actions">
            {project.liveUrl && (
              <a className="project-action" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                <Globe2 size={14} aria-hidden="true" /> Website
              </a>
            )}
            <a
              className="project-action"
              href={project.repository}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${project.name} repository`}
            >
              <Github size={14} aria-hidden="true" /> Source
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

function ArchiveProjectCard({ project }) {
  return (
    <article className="archive-project-card project-window">
      <div className="project-windowbar">
        <div className="project-window-title">
          <PacmanMark />
          <code>~/projects/{project.windowLabel}</code>
        </div>
        <WindowControls />
      </div>
      <div className="archive-project-content">
        <div className="archive-project-heading">
          <span className="archive-project-mark"><Code2 size={21} aria-hidden="true" /></span>
          <h3>{project.name}</h3>
        </div>
        {project.image ? (
          <div className="archive-project-visual">
            <img
              src={project.image}
              alt={project.imageAlt}
              width="1600"
              height="695"
              loading="lazy"
            />
          </div>
        ) : project.imageAlt ? (
          <p className="archive-project-image-status">
            <ImageOff size={14} aria-hidden="true" /> Screenshot not available yet
          </p>
        ) : null}
        <p className="project-description">{project.description}</p>
        <ul className="project-stack" aria-label={`${project.name} technologies and tools`}>
          {project.stack.map((technology) => {
            const stackTechnology = technologyByName[technology];
            const StackIcon = stackTechnology?.Icon ?? Code2;
            return (
              <li key={technology}>
                <StackIcon style={{ color: stackTechnology?.color ?? '#b8c0cc' }} aria-hidden="true" />
                <span>{technology}</span>
              </li>
            );
          })}
        </ul>
        <div className="project-actions">
          {project.liveUrl && (
            <a
              className="project-action"
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${project.name} website`}
            >
              <Globe2 size={14} aria-hidden="true" /> Website
            </a>
          )}
          <a
            className="project-action"
            href={project.repository}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${project.name} repository`}
          >
            <Github size={14} aria-hidden="true" /> Source
          </a>
        </div>
      </div>
    </article>
  );
}

function ProjectsArchivePage() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <PortfolioNavigation archive />
      <main id="main" className="page-shell archive-shell">
        <div className="archive-topbar">
          <a className="text-link" href="/#projects"><ArrowLeft size={15} aria-hidden="true" /> Back to portfolio</a>
        </div>
        <Section id="all-projects" title="All Projects" className="archive-section">
          <p className="section-intro">A collection of applications, tools, and experiments I’ve built.</p>
          <div className="archive-project-grid">
            {allProjects.map((project) => <ArchiveProjectCard key={project.name} project={project} />)}
          </div>
        </Section>
        <footer className="page-footer">
          <p className="footer-credit">© {new Date().getFullYear()} <span aria-hidden="true">·</span> {profile.name}</p>
          <a className="text-link" href="/#projects">Back to portfolio <ArrowLeft size={14} aria-hidden="true" /></a>
        </footer>
      </main>
    </>
  );
}

function CareerSection() {
  const [activeTab, setActiveTab] = useState('experience');
  const tabRefs = useRef({});
  const tabs = ['experience', 'education'];
  const experienceCount = experience ? 1 : 0;

  function handleTabKeyDown(event) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const currentIndex = tabs.indexOf(activeTab);
    const nextTab = tabs[(currentIndex + direction + tabs.length) % tabs.length];
    setActiveTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  }

  return (
    <Section id="experience-education" title="Experience & Education" className="career-section">
      <div className="career-tabs" role="tablist" aria-label="Experience and education" onKeyDown={handleTabKeyDown}>
        <button
          ref={(element) => { tabRefs.current.experience = element; }}
          id="experience-tab"
          className="career-tab"
          type="button"
          role="tab"
          aria-selected={activeTab === 'experience'}
          aria-controls="experience-panel"
          tabIndex={activeTab === 'experience' ? 0 : -1}
          onClick={() => setActiveTab('experience')}
          aria-label={`Experience, ${experienceCount} ${experienceCount === 1 ? 'entry' : 'entries'}`}
        >
          Experience
          <span className="career-tab-count" aria-hidden="true">{experienceCount}</span>
        </button>
        <button
          ref={(element) => { tabRefs.current.education = element; }}
          id="education-tab"
          className="career-tab"
          type="button"
          role="tab"
          aria-selected={activeTab === 'education'}
          aria-controls="education-panel"
          tabIndex={activeTab === 'education' ? 0 : -1}
          onClick={() => setActiveTab('education')}
          aria-label={`Education, ${education.length} ${education.length === 1 ? 'entry' : 'entries'}`}
        >
          Education
          <span className="career-tab-count" aria-hidden="true">{education.length}</span>
        </button>
      </div>

      {activeTab === 'experience' ? (
        <div id="experience-panel" className="career-panel" role="tabpanel" aria-labelledby="experience-tab" tabIndex={0}>
          <article className="career-entry">
            <div className="career-logo-frame">
              <img className="career-logo-image" src="/images/educa-studio.webp" alt="Educa Studio logo" width="64" height="64" />
            </div>
            <div className="career-entry-copy">
              <div className="career-entry-heading">
                <h3>{experience.company}</h3>
                <p className="career-period"><CalendarDays size={14} aria-hidden="true" />{experience.period}</p>
              </div>
              <p className="career-entry-subtitle">{experience.role}</p>
              <p className="career-entry-description">{experience.description}</p>
            </div>
          </article>
        </div>
      ) : (
        <div id="education-panel" className="career-panel career-education-list" role="tabpanel" aria-labelledby="education-tab" tabIndex={0}>
          {education.map((item, index) => (
            <article className="career-entry" key={item.institution}>
              <div className="career-logo-column">
                <div className="career-logo-frame">
                  <img
                    className={`career-logo-image ${item.logoClass ?? ''}`}
                    src={item.logo}
                    alt={`${item.institution} logo`}
                    width="64"
                    height="64"
                    loading="lazy"
                  />
                </div>
                {index < education.length - 1 && <span className="career-entry-connector" aria-hidden="true" />}
              </div>
              <div className="career-entry-copy">
                <div className="career-entry-heading">
                  <h3>{item.institution}</h3>
                  <p className="career-period"><CalendarDays size={14} aria-hidden="true" />{item.period}</p>
                </div>
                <p className="career-entry-subtitle">{item.program}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </Section>
  );
}

const contributionLevelClass = {
  NONE: 'contribution-day--none',
  FIRST_QUARTILE: 'contribution-day--low',
  SECOND_QUARTILE: 'contribution-day--medium',
  THIRD_QUARTILE: 'contribution-day--high',
  FOURTH_QUARTILE: 'contribution-day--highest',
};

function ContributionCalendar({ calendar }) {
  const monthLabels = calendar.weeks.flatMap((week, index) => {
    const firstDay = week.contributionDays.find((day) => day.date.endsWith('-01'))
      ?? (index === 0 ? week.contributionDays[0] : null);
    if (!firstDay) return [];
    return [{ index, label: new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(new Date(`${firstDay.date}T00:00:00Z`)) }];
  });

  return (
    <div className="contribution-calendar">
      <div className="contribution-scroll" role="region" aria-label="GitHub contribution calendar; scroll horizontally to view all months" tabIndex={0}>
        <div className="contribution-chart">
          <div className="contribution-month-row" aria-hidden="true">
            <span className="contribution-axis-spacer" />
            <div className="contribution-months" style={{ gridTemplateColumns: `repeat(${calendar.weeks.length}, var(--contribution-cell))` }}>
              {monthLabels.map(({ index, label }) => (
                <span className="contribution-month" key={`${index}-${label}`} style={{ gridColumnStart: index + 1 }}>{label}</span>
              ))}
            </div>
          </div>
          <div className="contribution-chart-row">
            <div className="contribution-weekdays" aria-hidden="true">
              {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((label, index) => <span key={index}>{label}</span>)}
            </div>
            <div
              className="contribution-weeks"
              role="img"
              aria-label={`${calendar.total} GitHub contributions across all account activity over the last year`}
            >
              {calendar.weeks.map((week, weekIndex) => (
                <div className="contribution-week" key={week.contributionDays[0]?.date ?? weekIndex}>
                  {week.contributionDays.map((day) => {
                    const count = day.contributionCount;
                    const detail = `${count} contribution${count === 1 ? '' : 's'} on ${formatCalendarDate(day.date)}`;
                    return (
                      <span
                        className={`contribution-day ${contributionLevelClass[day.contributionLevel] ?? 'contribution-day--none'}`}
                        key={day.date}
                        title={detail}
                        aria-hidden="true"
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatCalendarDate(date) {
  return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
}

function formatCommitDate(date) {
  return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date));
}

function RecentCommits({ commits, status }) {
  return (
    <section className="recent-commits" aria-labelledby="recent-commits-title">
      <div className="recent-commits-heading">
        <h3 id="recent-commits-title"><GitCommitHorizontal size={16} aria-hidden="true" />Recent Commits</h3>
        <span>Across your repositories</span>
      </div>
      {status === 'error' ? (
        <p className="activity-state">Recent commits are currently unavailable. <ExternalProfileLink /></p>
      ) : commits.length > 0 ? (
        <ul className="recent-commit-list">
          {commits.map((commit) => (
            <li className="recent-commit" key={commit.sha}>
              <div className="recent-commit-main">
                <a className="recent-commit-message" href={commit.url} target="_blank" rel="noopener noreferrer">
                  {commit.message}
                </a>
                <span className="recent-commit-repo">{commit.repository}</span>
              </div>
              <div className="recent-commit-meta">
                <time dateTime={commit.date}>{formatCommitDate(commit.date)}</time>
                {Number.isInteger(commit.additions) && Number.isInteger(commit.deletions) && (
                  <span className="recent-commit-stats" aria-label={`${commit.additions} additions and ${commit.deletions} deletions`}>
                    <span className="recent-commit-additions">+{commit.additions}</span>
                    <span className="recent-commit-deletions">−{commit.deletions}</span>
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="activity-state">No recent commits were found.</p>
      )}
      <div className="recent-commits-footer">
        <a className="recent-commits-link" href="https://github.com/search?q=author%3ANorefz&type=commits" target="_blank" rel="noopener noreferrer">
          View on GitHub <ArrowUpRight size={14} aria-hidden="true" />
        </a>
        <span className="recent-commit-spectrum" aria-hidden="true">
          <span /><span /><span /><span /><span /><span /><span />
        </span>
      </div>
    </section>
  );
}

function CountUpNumber({ value }) {
  const target = Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0;
  const [count, setCount] = useState(0);
  const numberRef = useRef(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) {
      setCount(target);
      return undefined;
    }

    const duration = 2200;
    let frameId;
    let startTime;
    let started = false;
    let observer;
    const animate = (time) => {
      startTime ??= time;
      const progress = Math.min((time - startTime) / duration, 1);
      const easedProgress = 1 - (1 - progress) ** 3;
      setCount(Math.round(target * easedProgress));
      if (progress < 1) frameId = requestAnimationFrame(animate);
    };
    const startAnimation = () => {
      if (started) return;
      started = true;
      frameId = requestAnimationFrame(animate);
    };
    const handleMotionPreference = () => {
      if (reducedMotion.matches) {
        observer?.disconnect();
        cancelAnimationFrame(frameId);
        started = true;
        setCount(target);
      }
    };

    reducedMotion.addEventListener('change', handleMotionPreference);
    if ('IntersectionObserver' in window && numberRef.current) {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          startAnimation();
        }
      }, { threshold: 0.5, rootMargin: '0px 0px -12% 0px' });
      observer.observe(numberRef.current);
    } else {
      startAnimation();
    }

    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frameId);
      reducedMotion.removeEventListener('change', handleMotionPreference);
    };
  }, [target]);

  return <span ref={numberRef} className="commit-number">{count.toLocaleString('en-US')}</span>;
}

function GithubActivity() {
  const [activity, setActivity] = useState({ state: 'loading', data: null, code: '' });

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/github-activity', { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || data.status !== 'ok') {
          const error = new Error(data.message || 'Request failed');
          error.code = data.code ?? '';
          throw error;
        }
        setActivity({ state: 'ready', data });
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setActivity({ state: 'error', data: null, code: error.code ?? '' });
      });
    return () => controller.abort();
  }, []);

  return (
    <Section id="github-activity" title="GitHub Activity">
      <p className="section-intro">Contribution activity across your GitHub account over the last year.</p>
      {activity.state === 'loading' && <p className="activity-state" role="status">Loading GitHub activity…</p>}
      {activity.state === 'error' && (
        <p className="activity-state" role="status">
          {activity.code === 'GITHUB_TOKEN_NOT_CONFIGURED'
            ? 'The GitHub contribution calendar is not configured yet.'
            : 'GitHub activity is currently unavailable.'} <ExternalProfileLink />
        </p>
      )}
      {activity.state === 'ready' && (
        <>
          <p className="commit-total">
            <CountUpNumber value={activity.data.total} />
            <span>contributions in the last year</span>
          </p>
          <ContributionCalendar calendar={activity.data} />
          <RecentCommits commits={activity.data.recentCommits} status={activity.data.recentCommitsStatus} />
          {activity.data.total === 0 && <p className="activity-state">No contributions were recorded during this period. <ExternalProfileLink /></p>}
        </>
      )}
    </Section>
  );
}

function ExternalProfileLink() {
  return <a className="text-link" href="https://github.com/Norefz" target="_blank" rel="noopener noreferrer">View GitHub profile <ArrowUpRight size={14} aria-hidden="true" /></a>;
}

function ContactDialog({ open, onClose }) {
  const closeRef = useRef(null);
  const [isSending, setIsSending] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });

  async function submitMessage(event) {
    event.preventDefault();
    if (isSending) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    setIsSending(true);
    setNotice({ type: '', text: '' });

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'),
          email: formData.get('email'),
          message: formData.get('message'),
          website: formData.get('website'),
        }),
      });
      const result = await response.json();
      if (!response.ok || result.status !== 'ok') throw new Error(result.message || 'Your message could not be sent.');
      setNotice({ type: 'success', text: 'Message sent successfully. Thanks for reaching out.' });
      form.reset();
    } catch (error) {
      setNotice({ type: 'error', text: error.message || 'Your message could not be sent. Please try again.' });
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Dialog open={open} titleId="contact-dialog-title" onClose={onClose} initialFocusRef={closeRef} className="contact-modal" preventLenis>
      <div className="modal-header">
        <div>
          <h2 id="contact-dialog-title">Send a message</h2>
        </div>
        <button ref={closeRef} type="button" className="icon-button" onClick={onClose} aria-label="Close contact form">
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <form className="contact-form" onSubmit={submitMessage}>
        <label htmlFor="contact-name">Name</label>
        <input id="contact-name" name="name" type="text" autoComplete="name" maxLength="100" required />

        <label htmlFor="contact-email">Email</label>
        <input id="contact-email" name="email" type="email" autoComplete="email" spellCheck="false" maxLength="254" required />

        <label htmlFor="contact-message">Message</label>
        <textarea id="contact-message" name="message" rows="5" maxLength="5000" required />

        <label className="honeypot" aria-hidden="true" htmlFor="contact-website">Website</label>
        <input className="honeypot" id="contact-website" name="website" type="text" tabIndex="-1" autoComplete="off" />

        {notice.text && (
          <p className={`form-notice ${notice.type}`} role="status" aria-live="polite">
            {notice.type === 'success' && <Check size={16} aria-hidden="true" />}
            {notice.text}
          </p>
        )}
        <button className="button button-primary send-button" type="submit" disabled={isSending}>
          {isSending ? 'Sending…' : 'Send'}
        </button>
      </form>
      <p className="email-fallback">Or email <a href="mailto:erlanggapratama.dev@gmail.com">erlanggapratama.dev@gmail.com</a></p>
    </Dialog>
  );
}

function CvDialog({ open, onClose }) {
  const closeRef = useRef(null);
  return (
    <Dialog open={open} titleId="cv-dialog-title" onClose={onClose} initialFocusRef={closeRef} className="cv-modal">
      <div className="cv-toolbar">
        <div className="cv-title">
          <button ref={closeRef} type="button" className="icon-button" onClick={onClose} aria-label="Close CV preview">
            <X size={20} aria-hidden="true" />
          </button>
          <h2 id="cv-dialog-title">CV Preview</h2>
        </div>
        <div className="cv-actions">
          <a className="button button-secondary" href={profile.cvPath} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={15} aria-hidden="true" /><span>Open in new tab</span>
          </a>
          <a className="button button-primary" href={profile.cvPath} download="CV-Erlangga-Bintang-Pratama.pdf">
            <ArrowDownToLine size={15} aria-hidden="true" /><span>Download CV</span>
          </a>
        </div>
      </div>
      <div className="cv-preview" data-lenis-prevent>
        <img
          src={profile.cvImagePath}
          alt="One-page CV preview for Erlangga Bintang Pratama"
          width="1055"
          height="1491"
          loading="lazy"
          decoding="async"
        />
      </div>
    </Dialog>
  );
}

export default function App() {
  const [cvOpen, setCvOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [heroVisible, setHeroVisible] = useState(false);
  const isProjectsArchive = new URLSearchParams(window.location.search).get('page') === 'projects';

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) {
      setHeroVisible(true);
      return undefined;
    }

    const frame = requestAnimationFrame(() => setHeroVisible(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis;

    function syncScrollMotion() {
      if (motionPreference.matches) {
        lenis?.destroy();
        lenis = undefined;
        return;
      }

      if (!lenis) {
        lenis = new Lenis({
          autoRaf: true,
          anchors: true,
          lerp: 0.12,
          smoothWheel: true,
          syncTouch: false,
        });
      }
    }

    syncScrollMotion();
    motionPreference.addEventListener('change', syncScrollMotion);

    return () => {
      motionPreference.removeEventListener('change', syncScrollMotion);
      lenis?.destroy();
    };
  }, []);

  if (isProjectsArchive) return <ProjectsArchivePage />;

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>
      <PortfolioNavigation />
      <main id="main" className="page-shell">
        <section
          id="profile"
          className="profile-section"
          aria-labelledby="profile-name"
          data-hero-visible={heroVisible ? 'true' : 'false'}
        >
          <div className="profile-content">
            <h1 id="profile-name">{profile.name}</h1>
            <p className="profile-role">{profile.title} <span aria-hidden="true">·</span> {profile.location}</p>
            <p className="profile-intro">{profile.introduction}</p>
            <div className="profile-actions">
              <button type="button" className="button button-primary cv-open" onClick={() => setCvOpen(true)}>
                <FileText size={16} aria-hidden="true" /> View CV
              </button>
              <div className="profile-secondary-links">
                {profile.links.map((link) => {
                  const Icon = iconForProfileLink[link.kind];
                  return (
                    <a
                      className="profile-link"
                      key={link.kind}
                      href={link.href}
                      {...(link.kind !== 'email' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      <Icon size={16} aria-hidden="true" /> {link.label}
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
          <HeroTerminal />
        </section>

        <CareerSection />

        <Section id="tech-stack" title="Tech Stack">
          <ul className="tech-grid">
            {technologies.map(({ name, Icon, color }) => (
              <li key={name} className="tech-item">
                <Icon className="tech-icon" style={{ color }} aria-hidden="true" />
                <span>{name}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="projects"
          title="Projects"
          className="projects-section"
          action={archiveProjects.length > 0 && (
            <a className="project-more" href="/?page=projects">
              View more projects <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          )}
        >
          <div id="project-list" className="project-list">
            {projects.map((project) => <ProjectCard key={project.name} project={project} />)}
          </div>
        </Section>

        <GithubActivity />

        <Section id="contact" title="Contact Me" className="contact-section">
          <div className="contact-row">
            <div>
              <a className="contact-email" href="mailto:erlanggapratama.dev@gmail.com">erlanggapratama.dev@gmail.com</a>
            </div>
            <button className="button button-primary" type="button" onClick={() => setContactOpen(true)}>
              <Mail size={16} aria-hidden="true" /> Send a message
            </button>
          </div>
        </Section>

        <footer className="page-footer">
          <p className="footer-credit">© {new Date().getFullYear()} <span aria-hidden="true">·</span> {profile.name}</p>
          <nav className="footer-socials" aria-label="Social links">
            {profile.links.map(({ label, href, kind }) => {
              const Icon = iconForProfileLink[kind];
              const isExternal = href.startsWith('https://');
              return (
                <a
                  key={kind}
                  href={href}
                  aria-label={label === 'Email' ? 'Email Erlangga' : `Open ${label} profile`}
                  title={label}
                  {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  <Icon size={18} aria-hidden="true" />
                </a>
              );
            })}
          </nav>
        </footer>
      </main>
      <CvDialog open={cvOpen} onClose={() => setCvOpen(false)} />
      <ContactDialog open={contactOpen} onClose={() => setContactOpen(false)} />
    </>
  );
}
