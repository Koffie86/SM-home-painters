# SM Home Painters Costing Tool

Open `index.html` in a browser to use the quotation calculator.

## What It Calculates

- Painting, laminated flooring, PVC ceiling installation, and welding work items.
- Measured quantities from room walls, wall faces, flat areas, or manual quantities.
- Paint litres using coats, coverage per litre, and waste percentage.
- Material add-ons in Extras using required quantity, pack size, and pack cost.
- Labour using quantity, production rate, prep difficulty, and the crew payroll rate.
- Extras such as materials, equipment, subcontractors, and labour adjustments.
- Actual overheads, travel, sundries, contingency, profit, VAT, total quote, deposit, and per-m2 quote rates.

## Work Item Services

Each work row has a service type:

- `Painting` uses litres, coats, coverage, and crew production speed.
- `Laminated flooring` uses square metres and crew production speed.
- `PVC ceiling` uses square metres and crew production speed.
- `Welding` can use manual quantities such as linear metres, each, or lot.

The `Unit/h` production rate is what the full crew can complete together per hour.
For painting, it is normally `m2/h`. For welding, it can be `linear m/h` or `items/h`.

Material pricing is handled in Extras:

- Choose a material source such as `Painting litres`, `Laminate m2`, `PVC ceiling m2`, or `Welding qty`.
- Required material quantity is calculated from the Work Items section.
- The calculator divides it by `Pack size`.
- It rounds up to full packs or tins.
- It multiplies the number of packs by `Pack cost`.

For paint, enter tin litres as `Pack size` and the tin price as `Pack cost`.
For laminate, enter the box coverage as `Pack size` and the box price as `Pack cost`.

The totals panel shows:

- `Direct cost / m2` before contingency, overhead, profit, and VAT.
- `Quote / m2 ex VAT` after contingency, overhead, and profit.
- `Quote / m2 incl VAT` after VAT.

## Payroll Defaults

The default crew payroll is set to two painters at `R550` per day and one painter at `R350` per day.
On an 8-hour day this gives a base crew hourly rate of `R181.25`.

The production rate in each work row should be the speed of the full crew together, not one painter alone.

## Actual Overheads

Use the Actual Overheads section to enter monthly business costs such as rent, vehicle, insurance, phone, tools, and admin.
The calculator divides the monthly overhead by billable days per month, multiplies by job days, and adds any fixed quote overhead.
When `Use actual overheads` is switched on, this replaces the fallback overhead percentage.

When `Calculate job days` is switched on, job days are calculated from the work rows:

`total estimated crew hours / hours per day`

The result is rounded up to the nearest half day for overhead costing.

## Quote Workflow

1. Fill in the job and client details.
2. Add work rows for each room, surface, flooring area, ceiling area, or welding item.
3. Add extra materials, equipment, or subcontractor costs.
4. Check the totals panel.
5. Open the Quote tab and print or save as PDF.
6. Use Save to keep the quote in this browser, or Export to save a JSON file.

Saved quotes are stored in the browser on this computer. Export important quotes as JSON files for backup.
