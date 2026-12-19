import {
  BookOpen,
  Brain,
  ChevronLeft,
  ChevronRight,
  Eraser,
  FileText,
  Gamepad2,
  Highlighter,
  Layers,
  Network,
  Palette,
  PenTool,
  Sparkles,
  StickyNote,
  Type,
  Undo2,
  Zap,
} from 'lucide-react';

/**
 * Static, non-interactive mockups of the real app UI shown in the
 * landing page "View in action" demo. Content is hardcoded example
 * data — mirrors the actual pages but is purely visual.
 */

const shell =
  'pointer-events-none select-none h-full w-full bg-background rounded-xl border border-border shadow-sm overflow-hidden flex flex-col';

const muted = 'text-muted-foreground';

function MockFlashcards() {
  return (
    <div className={shell}>
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className={`text-xs font-medium ${muted}`}>Celbiologie</span>
        <span className={`text-xs ${muted}`}>Kaart 3 van 12</span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 p-6">
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <div className={`text-[10px] font-semibold uppercase tracking-[0.2em] ${muted}`}>Term</div>
          <div className="mt-3 font-display text-3xl font-semibold">Mitochondriën</div>
          <div className={`mt-6 text-xs ${muted}`}>Tik om te draaien</div>
        </div>
        <div className="flex items-center gap-2">
          {['Weer', 'Moeilijk', 'Goed', 'Makkelijk'].map((label, i) => (
            <span
              key={label}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                i === 2
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-border text-muted-foreground'
              }`}
            >
              {label}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-center gap-2 border-t border-border px-4 py-2">
        <ChevronLeft className="h-4 w-4 text-muted-foreground" />
        <span className={`text-xs ${muted}`}>Vorige</span>
        <span className="mx-2 text-muted-foreground/40">|</span>
        <span className={`text-xs ${muted}`}>Volgende</span>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </div>
    </div>
  );
}

function MockNotes() {
  return (
    <div className={shell}>
      <div className="flex flex-1 min-h-0">
        <div className="flex w-36 shrink-0 flex-col border-r border-border bg-background p-3">
          <div className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Projecten
          </div>
          {['Biologie', 'Geschiedenis', 'Wiskunde A'].map((p, i) => (
            <div
              key={p}
              className={`mb-1 rounded-md px-2 py-1.5 text-xs ${
                i === 0 ? 'bg-accent font-medium text-foreground' : muted
              }`}
            >
              {p}
            </div>
          ))}
          <div className={`mt-4 mb-2 text-[10px] font-semibold uppercase tracking-widest ${muted}`}>
            Notities
          </div>
          {['Celopbouw', 'Fotosynthese', 'Toetsstof H5'].map((n, i) => (
            <div
              key={n}
              className={`mb-1 truncate rounded-md px-2 py-1.5 text-xs ${
                i === 0 ? 'bg-accent font-medium text-foreground' : muted
              }`}
            >
              {n}
            </div>
          ))}
        </div>
        <div className="flex flex-1 flex-col p-5">
          <div className="font-display text-lg font-semibold">Celopbouw</div>
          <div className="mt-1 text-xs text-muted-foreground">Laatst bewerkt vandaag, 14:32</div>
          <div className="mt-4 space-y-2.5">
            <div className="h-2.5 w-11/12 rounded bg-muted" />
            <div className="h-2.5 w-full rounded bg-muted" />
            <div className="h-2.5 w-4/5 rounded bg-muted" />
            <div className="mt-3 h-2.5 w-2/3 rounded bg-primary/30" />
            <div className="h-2.5 w-full rounded bg-muted" />
            <div className="h-2.5 w-3/5 rounded bg-muted" />
          </div>
          <div className="mt-auto flex items-center gap-2 border-t border-border pt-3">
            <StickyNote className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-[11px] text-muted-foreground">Tekst · Tekening · Mindmap</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function MockMindMap() {
  return (
    <div className={shell}>
      <div className="relative flex-1">
        <svg className="absolute inset-0 h-full w-full" aria-hidden>
          <line x1="50%" y1="50%" x2="22%" y2="30%" stroke="var(--border)" strokeWidth="2" />
          <line x1="50%" y1="50%" x2="78%" y2="32%" stroke="var(--border)" strokeWidth="2" />
          <line x1="50%" y1="50%" x2="70%" y2="72%" stroke="var(--border)" strokeWidth="2" />
          <line x1="50%" y1="50%" x2="28%" y2="74%" stroke="var(--border)" strokeWidth="2" />
        </svg>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2 font-display text-sm font-semibold">
          Biologie
        </div>
        {[
          { label: 'Cel', pos: 'left-[12%] top-[18%]' },
          { label: 'Genetica', pos: 'right-[10%] top-[20%]' },
          { label: 'Ecologie', pos: 'right-[16%] bottom-[16%]' },
          { label: 'Evolution', pos: 'left-[14%] bottom-[18%]' },
        ].map((node) => (
          <div
            key={node.label}
            className={`absolute ${node.pos} rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium shadow-sm`}
          >
            {node.label}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 border-t border-border px-4 py-2">
        <Network className="h-3.5 w-3.5 text-muted-foreground" />
        <span className={`text-[11px] ${muted}`}>Sleep takken, knopen en verbindingen</span>
      </div>
    </div>
  );
}

function MockArtisan() {
  return (
    <div className={shell}>
      <div className="border-b border-border px-4 py-2.5">
        <span className="text-xs font-medium">Artisan</span>
        <span className={`ml-2 text-[11px] ${muted}`}>Bestanden omzetten naar leersets</span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <div className="flex w-full max-w-sm items-center gap-3 rounded-xl border-2 border-dashed border-border p-4">
          <FileText className="h-8 w-8 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">hoofdstuk_3_celbiologie.pdf</div>
            <div className={`text-xs ${muted}`}>2,4 MB · PDF</div>
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-foreground">
            Voltooid
          </span>
        </div>
        <div className="flex w-full max-w-sm items-center gap-3 rounded-xl border border-border bg-card p-4">
          <Layers className="h-8 w-8 shrink-0 text-muted-foreground" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">Celbiologie</div>
            <div className={`text-xs ${muted}`}>24 kaarten · 3 chapters</div>
          </div>
          <Sparkles className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className={`text-xs ${muted}`}>Sleep een PDF, afbeelding of Word-bestand hierheen</div>
      </div>
    </div>
  );
}

function MockLeersets() {
  return (
    <div className={shell}>
      <div className="border-b border-border px-4 py-3">
        <div className="font-display text-base font-semibold">Celbiologie</div>
        <div className={`mt-0.5 text-xs ${muted}`}>24 term-definitie paren · Biologie HAVO 5</div>
      </div>
      <div className="grid grid-cols-5 gap-2 px-4 pt-4">
        {['Learn', 'Kaarten', 'Meerkeuze', 'Schrijven', 'Toets'].map((mode, i) => (
          <div
            key={mode}
            className={`rounded-lg border px-2 py-2.5 text-center text-[11px] font-medium ${
              i === 0
                ? 'border-primary bg-primary/10 text-foreground'
                : 'border-border text-muted-foreground'
            }`}
          >
            {mode}
          </div>
        ))}
      </div>
      <div className="grid flex-1 grid-cols-3 gap-2 px-4 py-4">
        {[
          { label: 'Beheerst', value: '8', tone: 'text-emerald-500' },
          { label: 'Gedeeltelijk', value: '5', tone: 'text-amber-500' },
          { label: 'Niet beheerst', value: '11', tone: 'text-muted-foreground' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border p-3 text-center">
            <div className={`font-display text-2xl font-semibold ${s.tone}`}>{s.value}</div>
            <div className={`mt-1 text-[10px] uppercase tracking-wide ${muted}`}>{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MockDrawings() {
  return (
    <div className={shell}>
      <div className="flex items-center gap-1.5 border-b border-border px-4 py-2">
        {[PenTool, Highlighter, Eraser, Palette, Undo2].map((Icon, i) => (
          <span
            key={i}
            className={`flex h-7 w-7 items-center justify-center rounded-md ${
              i === 0 ? 'bg-accent text-foreground' : muted
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
        ))}
        <span className={`ml-auto text-[11px] ${muted}`}>Celtekening</span>
      </div>
      <div className="relative flex-1">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid meet" aria-hidden>
          <ellipse cx="200" cy="100" rx="90" ry="60" fill="none" stroke="var(--primary)" strokeWidth="2.5" opacity="0.8" />
          <circle cx="200" cy="100" r="28" fill="none" stroke="var(--primary)" strokeWidth="2" opacity="0.6" />
          <circle cx="200" cy="100" r="10" fill="var(--primary)" opacity="0.25" />
          <path d="M290 60 q30 20 0 80" fill="none" stroke="var(--primary)" strokeWidth="2" opacity="0.5" />
          <path d="M110 60 q-30 20 0 80" fill="none" stroke="var(--primary)" strokeWidth="2" opacity="0.5" />
          <text x="200" y="195" textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">Mitochondrium</text>
        </svg>
      </div>
    </div>
  );
}

function MockGames() {
  const games = [
    { icon: Brain, label: 'Memory' },
    { icon: Type, label: 'Type Rush' },
    { icon: Zap, label: 'Quiz Sprint' },
    { icon: Layers, label: 'Blokken' },
    { icon: Gamepad2, label: 'Gravity' },
    { icon: BookOpen, label: 'Blast' },
  ];
  return (
    <div className={shell}>
      <div className="border-b border-border px-4 py-2.5">
        <span className="text-xs font-medium">Spelletjes</span>
        <span className={`ml-2 text-[11px] ${muted}`}>Oefen met spelletjes</span>
      </div>
      <div className="grid flex-1 grid-cols-3 gap-2 p-4">
        {games.map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-3 text-center"
          >
            <Icon className="h-6 w-6 text-muted-foreground" />
            <span className="text-[11px] font-medium">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DemoMockup({ id }: { id: string }) {
  switch (id) {
    case 'flashcards':
      return <MockFlashcards />;
    case 'notities':
      return <MockNotes />;
    case 'mind-maps':
      return <MockMindMap />;
    case 'artisan':
      return <MockArtisan />;
    case 'leersets':
      return <MockLeersets />;
    case 'tekeningen':
      return <MockDrawings />;
    case 'spelletjes':
      return <MockGames />;
    default:
      return null;
  }
}
