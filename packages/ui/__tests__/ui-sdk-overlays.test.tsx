import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { createPublikitAgent } from '../src/agent';
import { createAgent } from '@ui-sdk/react/agent';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@ui-sdk/react/dialog';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@ui-sdk/react/menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/react/select';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs';
import { Toaster, toast } from '../src/parts/toast';
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/react/tooltip';
import { describe, expect, it, vi } from 'bun:test';

function OverlayStack({ onAction }: { onAction: (value: string) => void }) {
  return (
    <Dialog>
      <DialogTrigger>Edit</DialogTrigger>
      <DialogBackdrop />
      <DialogContent>
        <DialogTitle>Edit item</DialogTitle>
        <Select placeholder="Pick a region">
          <SelectLabel>Region</SelectLabel>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="emea">EMEA</SelectItem>
            <SelectItem value="apac">APAC</SelectItem>
          </SelectContent>
        </Select>
        <Menu onAction={(value) => onAction(String(value))}>
          <MenuTrigger>More</MenuTrigger>
          <MenuContent>
            <MenuItem value="duplicate">Duplicate</MenuItem>
            <MenuItem value="archive">Archive</MenuItem>
          </MenuContent>
        </Menu>
        <Tooltip>
          <TooltipTrigger>
            <svg aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent>Item details</TooltipContent>
        </Tooltip>
        <DialogClose>Done</DialogClose>
      </DialogContent>
    </Dialog>
  );
}

describe('UI SDK overlays in jsdom', () => {
  it('opens a select inside a dialog and keeps the dialog on the first Escape', async () => {
    const user = userEvent.setup();
    render(<OverlayStack onAction={() => undefined} />);

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit item' });

    await user.click(within(dialog).getByRole('combobox', { name: 'Region' }));
    await act(settle);
    await user.click(await screen.findByRole('option', { name: 'APAC' }));
    await act(settle);
    expect(within(dialog).getByRole('combobox', { name: 'Region' })).toHaveTextContent('APAC');

    await user.click(within(dialog).getByRole('combobox', { name: 'Region' }));
    await act(settle);
    await user.keyboard('{Escape}');
    await act(settle);
    expect(screen.getByRole('dialog', { name: 'Edit item' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    await act(settle);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Edit' })).toHaveFocus();
  });

  it('marks an Escape a popup handled as prevented, so page listeners can skip it', async () => {
    const user = userEvent.setup();
    const prevented: boolean[] = [];
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') prevented.push(event.defaultPrevented);
    };
    window.addEventListener('keydown', onKeyDown);
    render(<OverlayStack onAction={() => undefined} />);

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await screen.findByRole('dialog', { name: 'Edit item' });
    await user.keyboard('{Escape}');
    await act(settle);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await user.keyboard('{Escape}');
    window.removeEventListener('keydown', onKeyDown);

    expect(prevented).toEqual([true, false]);
  });

  it('runs a menu action from the keyboard inside a dialog', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<OverlayStack onAction={onAction} />);

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit item' });
    within(dialog).getByRole('button', { name: 'More' }).focus();
    await user.keyboard('{Enter}');
    await act(settle);
    await screen.findByRole('menu');
    await user.keyboard('{ArrowDown}{Enter}');
    await act(settle);

    expect(onAction).toHaveBeenCalledWith('archive');
    expect(screen.getByRole('dialog', { name: 'Edit item' })).toBeInTheDocument();
  });

  it('names an icon-only trigger from its tooltip', async () => {
    const user = userEvent.setup();
    render(<OverlayStack onAction={() => undefined} />);

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await act(settle);
    expect(await screen.findByRole('button', { name: 'Item details' })).toBeInTheDocument();
  });

  it('shows a toast while a modal dialog is open', async () => {
    const user = userEvent.setup();
    render(
      <>
        <OverlayStack onAction={() => toast.success('Archived')} />
        <Toaster />
      </>,
    );

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    await screen.findByRole('dialog', { name: 'Edit item' });
    await user.click(screen.getByRole('button', { name: 'More' }));
    await act(settle);
    await user.click(await screen.findByRole('menuitem', { name: 'Archive' }));
    await act(settle);

    expect(await screen.findByText('Archived')).toBeInTheDocument();
    act(() => {
      toast.dismiss();
    });
  });

  it('follows reading direction for arrow keys in tabs', async () => {
    const user = userEvent.setup();
    render(
      <div dir="rtl">
        <Tabs defaultValue="one">
          <TabsList aria-label="Sections">
            <TabsTab value="one">One</TabsTab>
            <TabsTab value="two">Two</TabsTab>
          </TabsList>
          <TabsPanel value="one">First</TabsPanel>
          <TabsPanel value="two">Second</TabsPanel>
        </Tabs>
      </div>,
    );

    screen.getByRole('tab', { name: 'One' }).focus();
    await user.keyboard('{ArrowLeft}');
    await act(settle);
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveFocus();
  });

  it('lets an agent read and set a select while refusing what the policy does not allow', async () => {
    const agent = createAgent({
      allow: ({ label, action }) => label === 'Region' && action === 'setValue',
    });
    render(
      <>
        <Select placeholder="Pick a region" items={['EMEA', 'APAC']}>
          <SelectLabel>Region</SelectLabel>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent />
        </Select>
        <Select placeholder="Pick a plan" items={['Free', 'Pro']}>
          <SelectLabel>Plan</SelectLabel>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent />
        </Select>
      </>,
    );
    await act(settle);

    const labels = agent.snapshot().map((entry) => ('label' in entry ? entry.label : undefined));
    expect(labels).toEqual(expect.arrayContaining(['Region', 'Plan']));

    const allowed = await act(() =>
      agent.act({ steps: [{ ref: 'Region', action: 'setValue', args: ['APAC'] }] }),
    );
    expect(allowed.ok).toBe(true);
    expect(screen.getByRole('combobox', { name: 'Region' })).toHaveTextContent('APAC');

    const refused = await act(() =>
      agent.act({ steps: [{ ref: 'Plan', action: 'setValue', args: ['Pro'] }] }),
    );
    expect(refused.ok).toBe(false);
    expect(screen.getByRole('combobox', { name: 'Plan' })).not.toHaveTextContent('Pro');
  });
});

it('limits an overlay to the registered select and keeps adjacent fields out of tool output', async () => {
  const host = createPublikitAgent({root:()=>screen.getByTestId('allowed'),locale:'en'});
  render(<>
    <div data-testid="allowed">
      <Select items={['EMEA','APAC']} defaultValue="EMEA">
        <SelectLabel>Region</SelectLabel>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent />
      </Select>
    </div>
    <div data-agent-secret=""><Select items={['private-row']} defaultValue="private-row">
      <SelectLabel>Secret</SelectLabel>
      <SelectTrigger><SelectValue /></SelectTrigger>
      <SelectContent />
    </Select></div>
  </>);
  await act(settle);
  const region=screen.getByRole('combobox',{name:'Region'});
  const remove=host.register({id:'region',label:'Region',kind:'select',sdk:'select',
    element:()=>screen.getByTestId('allowed'),read:()=>({value:region.textContent ?? ''}),
    actions:{setValue:{prepare:(_,args)=>args.length===1 && args[0]==='APAC' ? {expected:{value:'APAC'}}:null}},
  });
  expect(host.client.query({text:'Region'})).toMatchObject([{id:'region',actions:['setValue']}]);
  expect(JSON.stringify(host.client.snapshot())).not.toContain('private-row');
  expect(await host.client.act({id:'region',action:'setValue',args:['outside']})).toEqual({status:'denied'});
  const pending=host.client.act({id:'region',action:'setValue',args:['APAC']});
  await waitFor(()=>expect(region).toHaveTextContent('APAC'));
  expect(await pending).toMatchObject({status:'applied',before:{value:'EMEA'},after:{value:'APAC'}});
  remove();
  expect(host.client.snapshot()).toEqual([]);
  host.dispose();
});
