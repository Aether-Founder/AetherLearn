// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AuditExperience, type AuditDocument } from './AuditExperience';

const documents: AuditDocument[] = [
  { id: '01-readiness', filename: '01-readiness.md', title: 'Readiness and verdict', category: 'Assessment', summary: 'Release findings', content: <p>Release evidence</p> },
  { id: '05-security', filename: '05-security.md', title: 'Security and database', category: 'Security', summary: 'Security findings', content: <p>Security evidence</p> },
];

afterEach(cleanup);

describe('AuditExperience', () => {
  it('shows summaries and expands individual reports and the full library', () => {
    render(<AuditExperience documents={documents} counts={{ apis: 65, pages: 95, migrations: 63 }} />);
    const buttons = screen.getAllByRole('button', { name: 'View details' });
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0]);
    expect(screen.getByRole('button', { name: 'Hide details' }).getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    expect(screen.getAllByRole('button', { name: 'Hide details' })).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse all' }));
    expect(screen.getAllByRole('button', { name: 'View details' })).toHaveLength(2);
  });

  it('filters reports and comparison capabilities', () => {
    render(<AuditExperience documents={documents} counts={{ apis: 65, pages: 95, migrations: 63 }} />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Search reports' }), { target: { value: 'security' } });
    expect(screen.getByText('1 of 2 reports')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Search reports' }), { target: { value: 'missing' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByText('2 of 2 reports')).toBeTruthy();
    fireEvent.change(screen.getByRole('combobox', { name: 'Focus' }), { target: { value: 'Source AI' } });
    expect(screen.queryByRole('columnheader', { name: 'Cards' })).toBeNull();
    expect(screen.getByRole('columnheader', { name: 'Source AI' })).toBeTruthy();
  });
});
