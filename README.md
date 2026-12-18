# Ustaad Auto Spec

Website for the Ustaad Auto Spec car detailing studio: a scroll-driven 3D walk through eight service bays (wash, deep cleaning, PPF, ceramic, coatings, protections, wheel alignment, car decor), a protection guide, the products the studio uses and stocks, and a booking form.

It is a static site with no build step. To run it locally:

```
python3 -m http.server 8000
```

then open http://localhost:8000.

## Studio desk (`desk/`)

A staff dashboard for stock audits, job orders, billing with GST, customer records and next-visit vouchers. It also writes the WhatsApp and SMS update for each order status.

This GitHub copy keeps its records in the browser of the computer it is opened on (nothing is sent anywhere), so:

- always use it on the same computer and the same browser;
- take a backup every day from the Today tab: one Excel file, `ustaad-backup-YYYY-MM-DD.xlsx`, with a sheet each for stock, orders, billing, bill items, customers and vouchers; keep it on a pen drive;
- clearing the browser's site data deletes the records, so restore from the latest backup if that happens.

Automatic email updates through Gmail only work in the Claude version of the desk.

## Credits

- 3D car: "Ferrari 458 Italia" by vicent091036, CC BY 4.0, from the three.js examples.
- three.js r170 (MIT), vendored in `vendor/`.
- SheetJS xlsx 0.18.5 (Apache 2.0), vendored in `desk/js/` for Excel export.
