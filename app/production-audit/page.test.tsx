// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ProductionAuditPage from './page';

describe('production audit page', () => {
  it('renders the repository reports and their Markdown in one page', async () => {
    const markup = renderToStaticMarkup(await ProductionAuditPage());
    expect(markup).toContain('under review.');
    expect(markup).toContain('Readiness and verdict');
    expect(markup).toContain('Table and RLS declaration index');
    expect(markup).toContain('Source quality signals');
    expect(markup).toContain('audit-table-scroll');
    expect(markup).toContain('report-10-blueprint');
  }, 30000);
});
