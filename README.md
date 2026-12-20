# LayerQuote
### LayerBuilt Labs LLC

LayerQuote is a quoting, customer management, inventory, and print-job management system designed for 3D printing businesses.

## Project Goal

Build a reliable, professional application that protects business profitability while simplifying daily 3D printing operations.

## Core Features

- Customer management
- Automated print quoting
- Bambu Studio file analysis
- Filament and hardware inventory
- Print-job tracking
- Payment and deposit tracking
- Invoice generation
- Business reporting
- Data export and backups

## Development Direction

- Frontend: React + TypeScript
- Database: Supabase / PostgreSQL
- Authentication: Secure owner login
- Hosting: Cloudflare
- Mobile: Installable iPhone application (PWA)
- Future: Apple App Store distribution

## Business Rules

- Labor billing rate: $25/hour
- Machine billing rate: $3/print hour
- Monthly overhead: $150
- Spool weights: Net filament weight
- Customer quotes: Display total price
- Administrative overrides: PIN protected
- Setup pricing: Fixed setup fee

Pricing rules must be configurable. Material costs must not be double-counted when included in the machine rate.

## Important Requirements

1. Customer and business records must persist in a cloud database.
2. Data must synchronize across devices.
3. Inventory deductions must be traceable.
4. Cancelled jobs must not silently consume inventory.
5. Business data must be exportable and backed up.
6. The application must not require an AI subscription to perform normal operations.
7. The business owner retains control of the source code and data.

## Repository Structure

```text
LayerQuote/
├── prototype/
│   └── LayerQuote by LayerBuilt Labs.html
├── README.md
└── future/
```

## Project Status

Prototype created. Production implementation pending.

