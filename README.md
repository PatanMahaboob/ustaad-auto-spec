# Ustaad Auto Spec

Website for the Ustaad Auto Spec car detailing studio: a scroll-driven 3D walk through eight service bays (wash, deep cleaning, PPF, ceramic, coatings, protections, wheel alignment, car decor), a protection guide, the products the studio uses and stocks, and a booking form.

It is a static site with no build step. To run it locally:

```
python3 -m http.server 8000
```

then open http://localhost:8000.

## Credits

- 3D car: "Ferrari 458 Italia" by vicent091036, CC BY 4.0, from the three.js examples.
- three.js r170 (MIT), vendored in `vendor/`.
