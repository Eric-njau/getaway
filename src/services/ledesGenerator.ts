import { TimeEntry, Invoice, Tenant } from '../types';

export class LEDESGenerator {
  /**
   * Generates a compliant LEDES 1995 standard pipe-delimited text file.
   */
  public static generateLEDES1995(
    invoice: Invoice,
    timeEntries: TimeEntry[],
    tenant: Tenant
  ): string {
    const lines: string[] = [];

    // Header line as required by LEDES 1995 specification
    lines.push(
      'INVOICE_DATE|INVOICE_NUMBER|CLIENT_ID|LAW_FIRM_MATTER_ID|INVOICE_TOTAL|BILLING_START_DATE|BILLING_END_DATE|INVOICE_DESCRIPTION|LINE_ITEM_NUMBER|EXP/FEE|ACTIVITY_CODE|TASK_CODE|TIMEKEEPER_ID|LINE_ITEM_UNITS|LINE_ITEM_RATE|LINE_ITEM_TOTAL|LINE_ITEM_DATE|LINE_ITEM_DESCRIPTION|LAW_FIRM_ID'
    );

    const invDate = invoice.issueDate.replace(/-/g, '');
    const firmId = tenant.settings.federalTaxId.replace(/[^0-9]/g, '') || '138492019';

    timeEntries.forEach((entry, index) => {
      const lineNum = (index + 1).toString();
      const lineDate = entry.date.replace(/-/g, '');
      const units = entry.billableHours.toFixed(2);
      const rate = entry.hourlyRate.toFixed(2);
      const lineTotal = entry.amount.toFixed(2);
      const timekeeper = entry.userName.replace(/[^a-zA-Z0-9]/g, '_');
      const cleanDesc = entry.description.replace(/\|/g, '-');

      const row = [
        invDate,
        invoice.invoiceNumber,
        invoice.clientName.substring(0, 15).replace(/[^a-zA-Z0-9]/g, ''),
        invoice.matterNumber,
        invoice.totalAmount.toFixed(2),
        invDate,
        invDate,
        'Legal Services Rendered',
        lineNum,
        'F', // Fee (or E for Expense)
        entry.activityCode || 'A103',
        entry.taskCode || 'L110',
        timekeeper,
        units,
        rate,
        lineTotal,
        lineDate,
        cleanDesc,
        firmId,
      ].join('|');

      lines.push(row);
    });

    // Add trailing carriage return as required by LEDES standard
    return lines.join('\n') + '\n';
  }

  /**
   * Generates a sample LEDES 2000 XML format.
   */
  public static generateLEDES2000XML(invoice: Invoice, timeEntries: TimeEntry[], tenant: Tenant): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
<ledes2000 xmlns="http://www.ledes.org/schema/ledes2000/1.0" version="2.0">
  <invoice>
    <firm_name>${tenant.firmName}</firm_name>
    <firm_tax_id>${tenant.settings.federalTaxId}</firm_tax_id>
    <invoice_number>${invoice.invoiceNumber}</invoice_number>
    <invoice_date>${invoice.issueDate}</invoice_date>
    <client_name>${invoice.clientName}</client_name>
    <matter_id>${invoice.matterNumber}</matter_id>
    <total_amount currency="USD">${invoice.totalAmount.toFixed(2)}</total_amount>
    <line_items>
${timeEntries
  .map(
    (item, idx) => `      <line_item seq="${idx + 1}" type="FEE">
        <date>${item.date}</date>
        <timekeeper id="${item.userId}" role="${item.userRole}">${item.userName}</timekeeper>
        <task_code>${item.taskCode}</task_code>
        <activity_code>${item.activityCode}</activity_code>
        <hours>${item.billableHours.toFixed(2)}</hours>
        <rate currency="USD">${item.hourlyRate.toFixed(2)}</rate>
        <charge currency="USD">${item.amount.toFixed(2)}</charge>
        <narrative>${item.description}</narrative>
      </line_item>`
  )
  .join('\n')}
    </line_items>
  </invoice>
</ledes2000>`;
  }
}
