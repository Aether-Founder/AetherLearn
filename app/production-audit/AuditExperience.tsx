'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowDown, ArrowDownRight, ArrowRight, BookOpen, Check, ChevronDown, AlertCircle,
  ClipboardList, Code2, Database, FileText, GraduationCap, Layers3, Search,
  ShieldAlert, Target, TrendingUp, Users, type LucideIcon,
} from 'lucide-react';

export type AuditDocument = {
  id: string;
  filename: string;
  title: string;
  category: string;
  summary: string;
  content: ReactNode;
};

const navigation = [
  ['overview', 'Overview'], ['readiness', 'Readiness'], ['comparison', 'Comparison'],
  ['blueprint', 'Blueprint'], ['reports', 'Reports'],
] as const;

const areaScores = [
  ['Core learning', 6, '01-readiness'], ['UX & accessibility', 5, '08-journeys'],
  ['Engineering', 5, '07-engineering'], ['Security', 4, '05-security'],
  ['Privacy & compliance', 4, '06-compliance'], ['Monetization', 4, '11-launch-growth'],
  ['AI & content', 3, '10-blueprint'], ['Growth & retention', 3, '11-launch-growth'],
] as const;

const categoryIcons: Record<string, LucideIcon> = {
  Assessment: Target, Engineering: Code2, Experience: Users, Data: Database,
  Security: ShieldAlert, Compliance: ClipboardList, Market: Layers3, Product: GraduationCap,
  Growth: TrendingUp, Reference: BookOpen,
};

const capabilities = ['Cards', 'Spaced review', 'Source AI', 'Practice tests', 'Live study'] as const;
const platforms: { name: string; values: string[] }[] = [
  { name: 'AetherLearn', values: ['Code', 'FSRS code', 'Unverified', 'Code', 'Unverified'] },
  { name: 'Quizlet', values: ['Documented', 'Adaptive', 'Documented', 'Documented', 'Sharing'] },
  { name: 'Anki', values: ['Documented', 'FSRS / SM-2', '—', '—', '—'] },
  { name: 'Knowt', values: ['Documented', 'Documented', 'Documented', 'Documented', '—'] },
  { name: 'Gizmo', values: ['Documented', 'Documented', 'Documented', 'Quizzing', 'Documented'] },
  { name: 'StudyFetch', values: ['Documented', '—', 'Documented', 'Documented', '—'] },
  { name: 'RemNote', values: ['Documented', 'FSRS / SM-2', 'Documented', 'Quizzing', '—'] },
  { name: 'Turbo AI', values: ['Documented', '—', 'Documented', 'Quizzing', 'Shared notes'] },
  { name: 'NotebookLM', values: ['Documented', '—', 'Documented', 'Quizzing', '—'] },
  { name: 'Coconote', values: ['Documented', '—', 'Documented', 'Documented', '—'] },
  { name: 'Mindgrasp', values: ['Documented', '—', 'Documented', 'Documented', '—'] },
  { name: 'Duolingo', values: ['—', 'Practice', '—', 'Lessons', 'Friends'] },
];

const workflow = [
  { title: 'Capture', text: 'Import permitted notes, PDFs or existing decks.', icon: FileText },
  { title: 'Verify', text: 'Review editable questions linked to their sources.', icon: Check },
  { title: 'Practice', text: 'Use focused recall and exam-aware sessions.', icon: Target },
  { title: 'Return', text: 'Resume a manageable daily plan across devices.', icon: TrendingUp },
];

function SectionTitle({ kicker, title, description }: { kicker: string; title: string; description: string }) {
  return <div className="audit-section-title" data-reveal>
    <span className="audit-kicker">{kicker}</span>
    <h2>{title}</h2>
    <p>{description}</p>
  </div>;
}

function ReportCard({ doc, open, onToggle, index }: {
  doc: AuditDocument; open: boolean; onToggle: () => void; index: number;
}) {
  const Icon = categoryIcons[doc.category] ?? FileText;
  return <article className={`audit-report ${open ? 'is-open' : ''}`} id={`report-${doc.id}`}>
    <div className="audit-report-head">
      <div className="audit-report-icon"><Icon size={20} strokeWidth={1.7} /></div>
      <div className="audit-report-copy">
        <div className="audit-report-meta"><span>{String(index + 1).padStart(2, '0')}</span><span>{doc.category}</span></div>
        <h3>{doc.title}</h3>
        <p>{doc.summary}</p>
      </div>
      <button className="audit-expand" type="button" aria-expanded={open} aria-controls={`detail-${doc.id}`} onClick={onToggle}>
        <span>{open ? 'Hide details' : 'View details'}</span><ChevronDown size={16} />
      </button>
    </div>
    <div className="audit-detail" id={`detail-${doc.id}`} aria-hidden={!open}>
      <div className="audit-detail-inner">
        <div className="audit-detail-content">
          <div className="audit-file-label"><FileText size={14} /> {doc.filename}</div>
          {doc.content}
        </div>
      </div>
    </div>
  </article>;
}

export function AuditExperience({ documents, counts }: {
  documents: AuditDocument[]; counts: { apis: number; pages: number; migrations: number };
}) {
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [active, setActive] = useState('overview');
  const [query, setQuery] = useState('');
  const [focusedCapability, setFocusedCapability] = useState('All capabilities');
  const pageRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
      let section = 'overview';
      for (const [id] of navigation) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= 130) section = id;
      }
      setActive(section);
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!pageRef.current || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const elements = Array.from(pageRef.current.querySelectorAll<HTMLElement>('[data-reveal]'));
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.08 });
    elements.forEach((element) => { element.classList.add('reveal-ready'); observer.observe(element); });
    return () => {
      observer.disconnect();
      elements.forEach((element) => element.classList.remove('reveal-ready', 'is-visible'));
    };
  }, []);

  useEffect(() => {
    const revealLinkedReport = () => {
      const id = window.location.hash.match(/^#report-(.+)$/)?.[1];
      if (!id || !documents.some((doc) => doc.id === id)) return;
      setQuery('');
      setOpenIds((previous) => new Set(previous).add(id));
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => document.getElementById(`report-${id}`)?.scrollIntoView());
      });
    };
    revealLinkedReport();
    window.addEventListener('hashchange', revealLinkedReport);
    return () => window.removeEventListener('hashchange', revealLinkedReport);
  }, [documents]);

  const toggle = (id: string) => setOpenIds((previous) => {
    const next = new Set(previous);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const expandAll = () => setOpenIds(new Set(documents.map((doc) => doc.id)));
  const filtered = documents.filter((doc) =>
    `${doc.title} ${doc.category} ${doc.filename} ${doc.summary}`.toLowerCase().includes(query.toLowerCase().trim())
  );
  const capabilityIndex = capabilities.findIndex((item) => item === focusedCapability);
  const visibleCapabilities = capabilities.map((name, index) => ({ name, index }))
    .filter(({ index }) => capabilityIndex < 0 || capabilityIndex === index);

  return <main className="audit-page" ref={pageRef}>
    <header className="audit-header">
      <a className="audit-brand" href="#overview" aria-label="AetherLearn audit overview">
        <span className="audit-brand-mark">A</span><span>Aether<span>Learn</span></span>
      </a>
      <nav aria-label="Audit sections">
        {navigation.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined}>{label}</a>)}
      </nav>
      <span className="audit-header-badge"><i /> Internal review</span>
      <div className="audit-scroll-progress" ref={progressRef} />
    </header>

    <section className="audit-wrap audit-hero" id="overview">
      <div className="audit-hero-copy">
        <span className="audit-eyebrow"><i /> PRODUCTION AUDIT <b>·</b> 30 DEC 2026</span>
        <h1>AetherLearn<br /><em>under review.</em></h1>
        <p>Explore the evidence, release risks and product blueprint in one place. Start with the verdict, then open any report for the full detail.</p>
        <a className="audit-primary" href="#readiness">Explore the assessment <ArrowDownRight size={17} /></a>
      </div>
      <aside className="audit-hero-panel" aria-label="Production readiness score">
        <div className="audit-panel-top"><span>RELEASE READINESS</span><span className="audit-hold"><i /> Launch on hold</span></div>
        <div className="audit-score-display">
          <div className="audit-ring" aria-hidden="true">
            <svg viewBox="0 0 120 120"><circle className="ring-track" cx="60" cy="60" r="50" /><circle className="ring-value" cx="60" cy="60" r="50" pathLength="100" strokeDasharray="40 100" /></svg>
            <strong>4<small>/10</small></strong>
          </div>
          <div><h2>Public launch on hold</h2><p>Provisional assessment. Deployment and isolation still need verification.</p></div>
        </div>
        <div className="audit-metrics">
          <div><strong>{documents.length}</strong><span>Reports</span></div>
          <div><strong>{counts.apis}</strong><span>API routes</span></div>
          <div><strong>{counts.pages}</strong><span>Pages</span></div>
          <div><strong>{counts.migrations}</strong><span>Migrations</span></div>
        </div>
      </aside>
      <div className="audit-hero-foot"><span>AETHERLEARN / AUDIT</span><span>Evidence · Product · Delivery</span></div>
    </section>

    <section className="audit-band" id="readiness">
      <div className="audit-wrap audit-section">
        <SectionTitle kicker="01 / READINESS" title="Where the risks sit." description="Judgment-based scores from the repository review. Each bar uses the same ten-point scale." />
        <div className="audit-readiness-grid">
          <div className="audit-chart" data-reveal>
            <div className="audit-panel-top"><span>AREA SCORES</span><span>OUT OF 10</span></div>
            {areaScores.map(([label, score, report]) => <a className="audit-bar-row" href={`#report-${report}`} key={label}>
              <span>{label}</span><span className="audit-bar-track"><i style={{ width: `${score * 10}%` }} /></span><strong>{score}</strong>
            </a>)}
          </div>
          <div className="audit-priority-list" data-reveal>
            {[
              ['P0', 'Before release', 'Rotate exposed credentials, verify isolation, restore account recovery and pass release checks.'],
              ['P1', 'Before growth', 'Deliver reliable source generation, safe sync, monitoring and accessible study journeys.'],
              ['P2', 'After validation', 'Expand native support, professional workspaces and paid plans when pilots justify them.'],
            ].map(([priority, title, text]) => <div className={`audit-priority priority-${priority.toLowerCase()}`} key={priority}>
              <span>{priority}</span><div><h3>{title}</h3><p>{text}</p></div>
            </div>)}
          </div>
        </div>
      </div>
    </section>

    <section className="audit-wrap audit-section" id="comparison">
      <SectionTitle kicker="02 / MARKET" title="Study platform comparison." description="Compare documented capabilities across the market. A dash means the capability was not established in the review." />
      <div className="audit-matrix-card" data-reveal>
        <div className="audit-matrix-controls">
          <span><Layers3 size={17} /> Capability matrix</span>
          <label>Focus <select value={focusedCapability} onChange={(event) => setFocusedCapability(event.target.value)}>
            <option>All capabilities</option>{capabilities.map((name) => <option key={name}>{name}</option>)}
          </select></label>
        </div>
        <div className="audit-matrix-scroll"><table className="audit-matrix">
          <thead><tr><th>Platform</th>{visibleCapabilities.map(({ name }) => <th key={name}>{name}</th>)}</tr></thead>
          <tbody>{platforms.map((platform, row) => <tr key={platform.name} className={row === 0 ? 'is-aether' : ''}>
            <th scope="row">{platform.name}</th>{visibleCapabilities.map(({ index }) => <td key={index}>
              <span className={`audit-cell ${platform.values[index] === '—' ? 'unknown' : platform.values[index] === 'Unverified' ? 'unverified' : row === 0 ? 'local' : 'documented'}`}>{platform.values[index]}</span>
            </td>)}
          </tr>)}</tbody>
        </table></div>
        <p className="audit-matrix-note">Vendor documentation and local code signals. AetherLearn deployment remains unverified. <a href="#report-09-competition">Read the comparison <ArrowRight size={13} /></a></p>
      </div>
    </section>

    <section className="audit-band" id="blueprint">
      <div className="audit-wrap audit-section">
        <SectionTitle kicker="03 / PRODUCT" title="A blueprint for daily study." description="A focused workflow for students and working professionals, from the first source to the next useful review." />
        <div className="audit-workflow">{workflow.map(({ title, text, icon: Icon }, index) => <article key={title} data-reveal>
          <div className="audit-step-top"><span><Icon size={20} /></span><b>0{index + 1}</b></div>
          <h3>{title}</h3><p>{text}</p>
        </article>)}</div>
        <a className="audit-text-link" href="#report-10-blueprint">Read the full blueprint <ArrowRight size={15} /></a>
      </div>
    </section>

    <section className="audit-wrap audit-section" id="reports">
      <SectionTitle kicker="04 / DOCUMENT LIBRARY" title="The full evidence." description="Every Markdown report is available here. Expand individual reports or open the entire library." />
      <div className="audit-library-tools">
        <label className="audit-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reports" aria-label="Search reports" /></label>
        <div><button type="button" onClick={expandAll}>Expand all</button><button type="button" onClick={() => setOpenIds(new Set())}>Collapse all</button></div>
      </div>
      <p className="audit-results" aria-live="polite">{filtered.length} of {documents.length} reports</p>
      <div className="audit-report-list">
        {filtered.map((doc) => <ReportCard key={doc.id} doc={doc} index={documents.indexOf(doc)} open={openIds.has(doc.id)} onToggle={() => toggle(doc.id)} />)}
        {!filtered.length && <div className="audit-empty"><AlertCircle size={20} /> No matching reports. <button onClick={() => setQuery('')}>Clear search</button></div>}
      </div>
    </section>
    <footer className="audit-footer"><div className="audit-wrap"><span>AetherLearn · Production audit</span><a href="#overview">Back to top <ArrowDown size={15} /></a></div></footer>
  </main>;
}
