import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'bun:test';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { WorkItemCard } from '@publikit/ui';
import { ActivityView, ListView, TableView, findViewItemControl } from '../src';

afterEach(() => {
  cleanup();
});

const items = [
  { id: 'a', title: 'Alpha' },
  { id: 'b', title: 'Beta' },
  { id: 'c', title: 'Gamma' },
];

describe('views mark their items', () => {
  it('puts data-view-item on each item wrapper', () => {
    const { container } = render(
      <ListView items={items} renderItem={(item) => <span>{item.title}</span>} />,
    );
    expect(container.querySelectorAll('[data-view-item]')).toHaveLength(3);
    expect(container.querySelector('[data-view-item="b"]')).toHaveTextContent('Beta');
  });

  it('leaves the surface and the selected look to the item', () => {
    const { container } = render(
      <ListView items={items} selectedItemId="a" onItemSelect={() => undefined} renderItem={(item) => <span>{item.title}</span>} />,
    );
    const wrapper = container.querySelector('[data-view-item="a"]');
    expect(wrapper).toHaveAttribute('data-selected');
    expect(wrapper?.className).not.toMatch(/border|ring|bg-/);
  });
});

describe('findViewItemControl', () => {
  it('finds a card\'s select button', () => {
    const { container } = render(
      <ListView items={items} onItemSelect={() => undefined} renderItem={(item, state) => <WorkItemCard {...state} title={item.title} />} />,
    );
    expect(findViewItemControl('b', container)).toBe(screen.getByRole('button', { name: 'Beta' }));
  });

  it('finds a selectable table row itself', () => {
    const { container } = render(
      <TableView items={items} columns={[{ key: 'title', label: 'Title', value: (item) => item.title }]} onItemSelect={() => undefined} />,
    );
    const control = findViewItemControl('c', container);
    expect(control).toHaveAttribute('role', 'gridcell');
    expect(control).toHaveTextContent('Gamma');
    expect(control).toHaveAttribute('tabindex', '-1');
    act(() => control?.focus());
    expect(control).toHaveFocus();
  });

  it('keeps the active column when returning to a row with the grid Tab stop', () => {
    const { container } = render(
      <TableView
        items={items}
        selectedItemId="c"
        columns={[
          { key: 'title', label: 'Title', value: (item) => item.title },
          { key: 'id', label: 'Id', value: (item) => item.id },
        ]}
        onItemSelect={() => undefined}
      />,
    );
    const first = screen.getByRole('gridcell', { name: 'Gamma' });
    act(() => first.focus());
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    const second = screen.getByRole('gridcell', { name: 'c' });
    expect(second).toHaveFocus();
    expect(findViewItemControl('c', container)).toBe(second);
  });

  it('is null for an item that is not on screen', () => {
    const { container } = render(<ListView items={items} renderItem={(item) => <span>{item.title}</span>} />);
    expect(findViewItemControl('z', container)).toBeNull();
  });
});

describe('ActivityView', () => {
  it('leaves the surface and the selected look to the item', () => {
    const { container } = render(
      <ActivityView
        items={items}
        timeline={false}
        showTimestamp={false}
        selectedItemId="a"
        onItemSelect={() => undefined}
        renderItem={(item) => <span>{item.title}</span>}
      />,
    );
    const row = container.querySelector('[data-view-item="a"]');
    expect(row).toHaveAttribute('data-selected');
    expect(row?.className).not.toMatch(/border|ring|bg-/);
  });
});

describe('table cells', () => {
  it('move focus with ArrowUp and ArrowDown', () => {
    render(<TableView items={items} columns={[{ key: 'title', label: 'Title', value: (item) => item.title }]} onItemSelect={() => undefined} />);
    const cell = (name: string) => screen.getByRole('gridcell', { name });
    const header = screen.getByRole('columnheader', { name: 'Title' });
    header.focus();
    fireEvent.keyDown(header, { key: 'ArrowDown' });
    expect(cell('Alpha')).toHaveFocus();
    fireEvent.keyDown(cell('Alpha'), { key: 'ArrowDown' });
    expect(cell('Beta')).toHaveFocus();
    fireEvent.keyDown(cell('Beta'), { key: 'ArrowDown' });
    expect(cell('Gamma')).toHaveFocus();
    fireEvent.keyDown(cell('Gamma'), { key: 'ArrowDown' });
    expect(cell('Gamma')).toHaveFocus();
    fireEvent.keyDown(cell('Gamma'), { key: 'ArrowUp' });
    expect(cell('Beta')).toHaveFocus();
  });
});

describe('table rows as one Tab stop', () => {
  it('give the body a single stop, on the selected row', () => {
    render(<TableView items={items} columns={[{ key: 'title', label: 'Title', value: (item) => item.title }]} selectedItemId="b" onItemSelect={() => undefined} />);
    const stops = [...screen.getAllByRole('gridcell'), ...screen.getAllByRole('columnheader')].filter((cell) => cell.getAttribute('tabindex') === '0');
    expect(stops.map((cell) => cell.textContent)).toEqual(['Beta']);
  });

  it('mark the row the host selects, as soon as it does', () => {
    function Selecting() {
      const [selected, setSelected] = useState<string | null>(null);
      return (
        <TableView
          items={items}
          columns={[{ key: 'title', label: 'Title', value: (item) => item.title }]}
          selectedItemId={selected}
          onItemSelect={(item) => setSelected(item.id)}
        />
      );
    }
    render(<Selecting />);
    const row = (name: string) => screen.getByRole('row', { name });
    const cell = (name: string) => screen.getByRole('gridcell', { name });

    fireEvent.click(cell('Gamma'));
    expect(row('Gamma')).toHaveAttribute('aria-current', 'true');
    cell('Alpha').focus();
    fireEvent.keyDown(cell('Alpha'), { key: ' ' });
    expect(row('Alpha')).toHaveAttribute('aria-current', 'true');
    expect(row('Gamma')).not.toHaveAttribute('aria-current');
  });

  it('leave keys pressed in a control inside a row to that control', () => {
    const onItemSelect = vi.fn();
    render(
      <TableView
        items={items}
        columns={[{ key: 'title', label: 'Title', render: (item) => <button type="button">open {item.title}</button> }]}
        onItemSelect={onItemSelect}
      />,
    );
    const button = screen.getByRole('button', { name: 'open Alpha' });
    button.focus();
    fireEvent.keyDown(button, { key: 'ArrowDown' });
    fireEvent.keyDown(button, { key: 'Enter' });
    expect(button).toHaveFocus();
    expect(onItemSelect).not.toHaveBeenCalled();
  });
});
