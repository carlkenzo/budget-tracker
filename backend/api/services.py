"""
Export service for generating payment event reports in various formats.
"""
import csv
import io
from datetime import datetime
from decimal import Decimal

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter


class ExportService:
    """Service class for exporting payment event records to various formats."""
    
    @staticmethod
    def generate_pdf(payment_event, records, user):
        """
        Generate a formatted PDF report for payment event records.
        
        Args:
            payment_event: PaymentEvent instance
            records: QuerySet of PaymentEventRecord instances
            user: User instance who is generating the report
            
        Returns:
            bytes: PDF file content as bytes
        """
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.5*inch, bottomMargin=0.5*inch)
        
        # Container for PDF elements
        elements = []
        styles = getSampleStyleSheet()
        
        # Custom styles
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=18,
            textColor=colors.HexColor('#1a365d'),
            spaceAfter=12,
            alignment=TA_CENTER,
            fontName='Helvetica-Bold'
        )
        
        heading_style = ParagraphStyle(
            'CustomHeading',
            parent=styles['Heading2'],
            fontSize=12,
            textColor=colors.HexColor('#2d3748'),
            spaceAfter=6,
            fontName='Helvetica-Bold'
        )
        
        normal_style = ParagraphStyle(
            'CustomNormal',
            parent=styles['Normal'],
            fontSize=10,
            textColor=colors.HexColor('#4a5568')
        )
        
        # Header Section
        elements.append(Paragraph(f"Payment Event Report", title_style))
        elements.append(Spacer(1, 0.2*inch))
        
        # Event Details
        elements.append(Paragraph(f"<b>Event Name:</b> {payment_event.event_name}", normal_style))
        elements.append(Paragraph(f"<b>Academic Year:</b> {payment_event.academic_year}", normal_style))
        elements.append(Paragraph(f"<b>Due Date:</b> {payment_event.due_date.strftime('%B %d, %Y')}", normal_style))
        elements.append(Paragraph(f"<b>Amount:</b> PHP {payment_event.amount:,.2f}", normal_style))
        elements.append(Spacer(1, 0.3*inch))
        
        # Summary Section
        status_counts = {
            'pending': 0,
            'partially_paid': 0,
            'completed': 0,
            'failed': 0,
            'cancelled': 0
        }
        total_amount_due = Decimal('0.00')
        total_amount_collected = Decimal('0.00')
        
        for record in records:
            status_counts[record.status] = status_counts.get(record.status, 0) + 1
            total_amount_due += record.amount
            total_amount_collected += record.amount_paid
        
        total_outstanding = total_amount_due - total_amount_collected
        collection_rate = (total_amount_collected / total_amount_due * 100) if total_amount_due > 0 else 0
        
        elements.append(Paragraph("<b>Summary</b>", heading_style))
        summary_data = [
            ['Total Students:', str(len(records))],
            ['Pending:', str(status_counts['pending'])],
            ['Partially Paid:', str(status_counts['partially_paid'])],
            ['Completed:', str(status_counts['completed'])],
            ['Failed:', str(status_counts['failed'])],
            ['Cancelled:', str(status_counts['cancelled'])],
            ['Total Amount Due:', f'PHP {total_amount_due:,.2f}'],
            ['Total Collected:', f'PHP {total_amount_collected:,.2f}'],
            ['Total Outstanding:', f'PHP {total_outstanding:,.2f}'],
            ['Collection Rate:', f'{collection_rate:.2f}%'],
        ]
        
        summary_table = Table(summary_data, colWidths=[2*inch, 2*inch])
        summary_table.setStyle(TableStyle([
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 9),
            ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
            ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#2d3748')),
            ('ALIGN', (0, 0), (0, -1), 'LEFT'),
            ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ]))
        
        elements.append(summary_table)
        elements.append(Spacer(1, 0.3*inch))
        
        # Student Records Table
        elements.append(Paragraph("<b>Student Payment Records</b>", heading_style))
        elements.append(Spacer(1, 0.1*inch))
        
        # Table headers
        table_data = [
            ['Student ID', 'Name', 'Year Level', 'Amount Due', 'Amount Paid', 'Balance', 'Status']
        ]
        
        # Table rows
        for record in records:
            table_data.append([
                record.student.student_id,
                record.student.full_name[:25],  # Truncate long names
                record.student.year_level,
                f'PHP {record.amount:,.2f}',
                f'PHP {record.amount_paid:,.2f}',
                f'PHP {record.remaining_balance:,.2f}',
                record.get_status_display()
            ])
        
        # Create table with appropriate column widths
        col_widths = [0.9*inch, 1.8*inch, 0.8*inch, 1*inch, 1*inch, 1*inch, 1*inch]
        records_table = Table(table_data, colWidths=col_widths, repeatRows=1)
        
        # Table styling
        records_table.setStyle(TableStyle([
            # Header row
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#2c5282')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 9),
            ('ALIGN', (0, 0), (-1, 0), 'CENTER'),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            
            # Data rows
            ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 1), (-1, -1), 8),
            ('ALIGN', (0, 1), (0, -1), 'LEFT'),  # Student ID
            ('ALIGN', (1, 1), (1, -1), 'LEFT'),  # Name
            ('ALIGN', (2, 1), (2, -1), 'CENTER'),  # Year Level
            ('ALIGN', (3, 1), (5, -1), 'RIGHT'),  # Amount columns
            ('ALIGN', (6, 1), (6, -1), 'CENTER'),  # Status
            
            # Grid
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f7fafc')]),
            
            # Padding
            ('TOPPADDING', (0, 1), (-1, -1), 4),
            ('BOTTOMPADDING', (0, 1), (-1, -1), 4),
            ('LEFTPADDING', (0, 0), (-1, -1), 4),
            ('RIGHTPADDING', (0, 0), (-1, -1), 4),
        ]))
        
        elements.append(records_table)
        elements.append(Spacer(1, 0.3*inch))
        
        # Footer
        footer_text = f"Generated on {datetime.now().strftime('%B %d, %Y at %I:%M %p')} by {user.get_full_name() or user.username}"
        elements.append(Paragraph(footer_text, ParagraphStyle(
            'Footer',
            parent=styles['Normal'],
            fontSize=8,
            textColor=colors.grey,
            alignment=TA_CENTER
        )))
        
        # Build PDF
        doc.build(elements)
        
        # Get PDF bytes
        pdf_bytes = buffer.getvalue()
        buffer.close()
        
        return pdf_bytes
    
    @staticmethod
    def generate_csv(payment_event, records):
        """
        Generate a CSV export of payment event records.
        
        Args:
            payment_event: PaymentEvent instance
            records: QuerySet of PaymentEventRecord instances
            
        Returns:
            bytes: CSV file content as UTF-8 encoded bytes
        """
        output = io.StringIO()
        writer = csv.writer(output, quoting=csv.QUOTE_MINIMAL)
        
        # Write headers
        writer.writerow([
            'Student ID',
            'Full Name',
            'Year Level',
            'Amount Due',
            'Amount Paid',
            'Remaining Balance',
            'Status',
            'Due Date'
        ])
        
        # Write data rows
        for record in records:
            # Format due_date - handle None case
            due_date_str = ''
            if record.due_date:
                due_date_str = record.due_date.strftime('%m/%d/%Y')  # Excel-friendly format
            
            writer.writerow([
                record.student.student_id,
                record.student.full_name,
                record.student.year_level,
                f'{record.amount:.2f}',
                f'{record.amount_paid:.2f}',
                f'{record.remaining_balance:.2f}',
                record.get_status_display(),
                due_date_str
            ])
        
        # Get CSV content and encode to bytes
        csv_content = output.getvalue()
        output.close()
        
        return csv_content.encode('utf-8')
    
    @staticmethod
    def generate_excel(payment_event, records):
        """
        Generate an Excel export of payment event records with formatting.
        
        Args:
            payment_event: PaymentEvent instance
            records: QuerySet of PaymentEventRecord instances
            
        Returns:
            bytes: Excel file content as bytes
        """
        workbook = Workbook()
        worksheet = workbook.active
        worksheet.title = "Payment Records"
        
        # Define styles
        header_font = Font(name='Calibri', size=11, bold=True, color='FFFFFF')
        header_fill = PatternFill(start_color='2C5282', end_color='2C5282', fill_type='solid')
        header_alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
        
        cell_alignment_left = Alignment(horizontal='left', vertical='center')
        cell_alignment_center = Alignment(horizontal='center', vertical='center')
        cell_alignment_right = Alignment(horizontal='right', vertical='center')
        
        border_style = Border(
            left=Side(style='thin', color='D3D3D3'),
            right=Side(style='thin', color='D3D3D3'),
            top=Side(style='thin', color='D3D3D3'),
            bottom=Side(style='thin', color='D3D3D3')
        )
        
        # Status color fills
        status_fills = {
            'completed': PatternFill(start_color='C6F6D5', end_color='C6F6D5', fill_type='solid'),  # Green
            'partially_paid': PatternFill(start_color='FEF3C7', end_color='FEF3C7', fill_type='solid'),  # Yellow
            'pending': PatternFill(start_color='FED7AA', end_color='FED7AA', fill_type='solid'),  # Orange
            'failed': PatternFill(start_color='FED7D7', end_color='FED7D7', fill_type='solid'),  # Red
            'cancelled': PatternFill(start_color='E2E8F0', end_color='E2E8F0', fill_type='solid'),  # Gray
        }
        
        # Write headers
        headers = ['Student ID', 'Full Name', 'Year Level', 'Amount Due', 'Amount Paid', 'Remaining Balance', 'Status', 'Due Date']
        for col_num, header in enumerate(headers, 1):
            cell = worksheet.cell(row=1, column=col_num)
            cell.value = header
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = header_alignment
            cell.border = border_style
        
        # Write data rows
        for row_num, record in enumerate(records, 2):
            # Student ID
            cell = worksheet.cell(row=row_num, column=1)
            cell.value = record.student.student_id
            cell.alignment = cell_alignment_left
            cell.border = border_style
            
            # Full Name
            cell = worksheet.cell(row=row_num, column=2)
            cell.value = record.student.full_name
            cell.alignment = cell_alignment_left
            cell.border = border_style
            
            # Year Level
            cell = worksheet.cell(row=row_num, column=3)
            cell.value = record.student.year_level
            cell.alignment = cell_alignment_center
            cell.border = border_style
            
            # Amount Due
            cell = worksheet.cell(row=row_num, column=4)
            cell.value = float(record.amount)
            cell.number_format = '#,##0.00'
            cell.alignment = cell_alignment_right
            cell.border = border_style
            
            # Amount Paid
            cell = worksheet.cell(row=row_num, column=5)
            cell.value = float(record.amount_paid)
            cell.number_format = '#,##0.00'
            cell.alignment = cell_alignment_right
            cell.border = border_style
            
            # Remaining Balance
            cell = worksheet.cell(row=row_num, column=6)
            cell.value = float(record.remaining_balance)
            cell.number_format = '#,##0.00'
            cell.alignment = cell_alignment_right
            cell.border = border_style
            
            # Status (with color coding)
            cell = worksheet.cell(row=row_num, column=7)
            cell.value = record.get_status_display()
            cell.alignment = cell_alignment_center
            cell.border = border_style
            if record.status in status_fills:
                cell.fill = status_fills[record.status]
            
            # Due Date
            cell = worksheet.cell(row=row_num, column=8)
            cell.value = record.due_date.strftime('%Y-%m-%d')
            cell.alignment = cell_alignment_center
            cell.border = border_style
        
        # Auto-size columns
        column_widths = {
            'A': 15,  # Student ID
            'B': 30,  # Full Name
            'C': 12,  # Year Level
            'D': 15,  # Amount Due
            'E': 15,  # Amount Paid
            'F': 18,  # Remaining Balance
            'G': 15,  # Status
            'H': 12,  # Due Date
        }
        
        for col_letter, width in column_widths.items():
            worksheet.column_dimensions[col_letter].width = width
        
        # Freeze header row
        worksheet.freeze_panes = 'A2'
        
        # Save to bytes
        output = io.BytesIO()
        workbook.save(output)
        excel_bytes = output.getvalue()
        output.close()
        
        return excel_bytes
