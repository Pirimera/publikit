import { useState } from 'react';
import {
  Badge,
  Checkbox,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@publikit/ui';
import { defineDemo } from '../../kit';

interface Invoice {
  id: string;
  customer: string;
  status: 'Paid' | 'Pending' | 'Overdue';
  method: string;
  amount: number;
}

const INVOICES: readonly Invoice[] = [
  { id: 'INV-1042', customer: 'Northwind Media', status: 'Paid', method: 'Card', amount: 1250 },
  { id: 'INV-1043', customer: 'Harbor Press', status: 'Pending', method: 'Bank transfer', amount: 480 },
  { id: 'INV-1044', customer: 'Atlas Studio', status: 'Overdue', method: 'Card', amount: 2300 },
  { id: 'INV-1045', customer: 'Meridian Daily', status: 'Paid', method: 'Direct debit', amount: 760 },
];

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const total = INVOICES.reduce((sum, invoice) => sum + invoice.amount, 0);

function Basic() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-end">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {INVOICES.map((invoice) => (
          <TableRow key={invoice.id}>
            <TableCell className="font-medium">{invoice.id}</TableCell>
            <TableCell>{invoice.customer}</TableCell>
            <TableCell>{invoice.status}</TableCell>
            <TableCell className="text-end tabular-nums">{money.format(invoice.amount)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function CaptionAndFooter() {
  return (
    <Table>
      <TableCaption>Invoices issued in March.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-end">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {INVOICES.map((invoice) => (
          <TableRow key={invoice.id}>
            <TableCell className="font-medium">{invoice.id}</TableCell>
            <TableCell>{invoice.customer}</TableCell>
            <TableCell>{invoice.method}</TableCell>
            <TableCell className="text-end tabular-nums">{money.format(invoice.amount)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Total</TableCell>
          <TableCell className="text-end tabular-nums">{money.format(total)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

function SelectableRows() {
  const [selected, setSelected] = useState<readonly string[]>(['INV-1043']);
  const allSelected = selected.length === INVOICES.length;
  const toggle = (id: string, checked: boolean) =>
    setSelected((current) => (checked ? [...current, id] : current.filter((item) => item !== id)));

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              aria-label="Select all invoices"
              checked={allSelected ? true : selected.length > 0 ? 'indeterminate' : false}
              onCheckedChange={(checked) => setSelected(checked === true ? INVOICES.map((invoice) => invoice.id) : [])}
            />
          </TableHead>
          <TableHead>Invoice</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {INVOICES.map((invoice) => {
          const isSelected = selected.includes(invoice.id);
          return (
            <TableRow key={invoice.id} selected={isSelected}>
              <TableCell>
                <Checkbox
                  aria-label={`Select ${invoice.id}`}
                  checked={isSelected}
                  onCheckedChange={(checked) => toggle(invoice.id, checked === true)}
                />
              </TableCell>
              <TableCell className="font-medium">{invoice.id}</TableCell>
              <TableCell>{invoice.customer}</TableCell>
              <TableCell>
                <Badge variant={invoice.status === 'Overdue' ? 'destructive' : 'outline'}>{invoice.status}</Badge>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function Empty() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Invoice</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-end">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
            No invoices yet.
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

const WIDE_COLUMNS = ['Invoice', 'Customer', 'Contact', 'Email', 'Country', 'Method', 'Issued', 'Due', 'Amount'] as const;

const WIDE_ROWS: readonly (readonly string[])[] = [
  ['INV-1042', 'Northwind Media', 'Elena Park', 'elena.park@northwind.example', 'Netherlands', 'Card', 'Mar 3', 'Apr 2', '$1,250.00'],
  ['INV-1043', 'Harbor Press', 'Jonas Weber', 'jonas@harborpress.example', 'Germany', 'Bank transfer', 'Mar 9', 'Apr 8', '$480.00'],
  ['INV-1044', 'Atlas Studio', 'Maya Okafor', 'maya.okafor@atlas.example', 'United Kingdom', 'Card', 'Mar 14', 'Apr 13', '$2,300.00'],
];

function WideContent() {
  return (
    <div className="max-w-xl rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            {WIDE_COLUMNS.map((column) => (
              <TableHead key={column} className="whitespace-nowrap">
                {column}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {WIDE_ROWS.map((row) => (
            <TableRow key={row[0]}>
              {row.map((cell, index) => (
                <TableCell key={WIDE_COLUMNS[index]} className="whitespace-nowrap">
                  {cell}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function LongCellText() {
  return (
    <div className="max-w-xl">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Task</TableHead>
            <TableHead>Notes</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">Archive migration</TableCell>
            <TableCell>
              Two thirds of the back catalogue has been imported and verified. Remaining work is concentrated in image
              rights and the correction of legacy bylines, which need a manual pass by the photo desk.
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Newsletter redesign</TableCell>
            <TableCell>Waiting for the final template.</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}

export default defineDemo({
  entry: '@publikit/ui',
  title: 'Table',
  description: 'A styled HTML table inside a scroll area: it grows with its rows and pans sideways when too wide.',
  covers: ['Table', 'TableHeader', 'TableBody', 'TableFooter', 'TableHead', 'TableRow', 'TableCell', 'TableCaption'],
  stories: [
    { name: 'Basic', render: Basic },
    { name: 'Caption and footer', render: CaptionAndFooter },
    {
      name: 'Selectable rows',
      description: 'A row with `selected` is highlighted.',
      render: SelectableRows,
    },
    { name: 'Empty', render: Empty },
    { name: 'Wide content', description: 'Nine columns in a narrow container: the table scrolls horizontally.', render: WideContent },
    { name: 'Long cell text', render: LongCellText },
  ],
});
