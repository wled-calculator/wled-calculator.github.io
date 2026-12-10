import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, beforeAll } from 'vitest';
import { App } from '../../src/app/App';
import { site } from '../../src/app/site';
import de from '../../src/app/locales/de.json';
import en from '../../src/app/locales/en.json';
import { initI18n } from '../../src/shared';

beforeAll(() => {
  history.replaceState(null, '', '/?lang=de');
  window.matchMedia ??= ((q: string) => ({
    matches: false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
  initI18n(site.languages, { de, en });
});

describe('shared shell', () => {
  it('renders the coloured title with an accessible name', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'WLED Power Calculator' })).toBeInTheDocument();
  });

  it('shows the tool switcher with the current tool marked and Wiring included (G-02)', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'Werkzeuge' });
    expect(nav).toHaveTextContent('Verkabelung');
    expect(within(nav).getByRole('link', { name: 'Rechner' })).toHaveAttribute('aria-current', 'page');
  });

  it('renders the shared imprint and the privacy text of the site', () => {
    render(<App />);
    expect(screen.getByText('Impressum', { selector: 'summary' })).toBeInTheDocument();
    expect(screen.getByText('Datenschutzerklärung', { selector: 'summary' })).toBeInTheDocument();
    expect(document.body.innerHTML).toContain('Wasserburger Landstr. 29');
    expect(document.body.innerHTML).toContain('§ 5 DDG');
  });

  it('has no distributor call any more (G-05)', () => {
    render(<App />);
    expect(document.body.textContent).not.toMatch(/distributor/i);
  });

  it('shows the site symbol in front of every tool name without changing the link names (G-40)', () => {
    render(<App />);
    const links = screen.getByRole('navigation', { name: 'Werkzeuge' }).querySelectorAll('a');
    expect(links).toHaveLength(5);
    for (const a of links) {
      const img = a.querySelector('img.wled-tool-icon');
      expect(img, a.textContent ?? '').not.toBeNull();
      expect(img).toHaveAttribute('alt', '');
    }
    expect([...links].map((a) => a.textContent)).toContain('Verkabelung');
  });

  it('shows the flag of the current language and the symbol of the chosen theme (G-40)', () => {
    const { container } = render(<App />);
    expect(container.querySelector('[data-flag="de"]')).not.toBeNull();
    expect(container.querySelector('[data-theme-icon="system"]')).not.toBeNull();
    fireEvent.change(screen.getByLabelText('Darstellung'), { target: { value: 'dark' } });
    expect(container.querySelector('[data-theme-icon="dark"]')).not.toBeNull();
    fireEvent.change(screen.getByLabelText('Darstellung'), { target: { value: 'system' } });
  });
});
