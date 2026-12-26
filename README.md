# Boxwood Movers

**English** | [Русский](README.ru.md)

A website for a fictional company that moves flats and small offices in Dnipro. Customers work out the price step by step and send a request, and the price in it never changes. The staff handle requests and rates in an admin area.

**[Open the site](https://daniilmedvin.github.io/boxwood-movers/)**

![First screen: a turtle carries furniture on its shell, a hare with an estimate walks beside it](docs/images/hero.webp)

- The calculator counts rooms, floors, lifts, distance and packing. Every line of the calculation is visible at once, and the turtle's load grows with the number of rooms.
- The server works out the price. If the rates change while a customer is filling in the form, the site shows the new total and asks them to confirm it.
- A request keeps its own calculation. New rates do not affect it, and tests check this.
- The request number shows the status and the price, but not the name or phone.
- The site and the admin area are in English and Russian. Switching the language keeps the calculation and the filled-in form.

| Calculator | Admin area |
|---|---|
| ![A calculator step with the price](docs/images/calculator.webp) | ![A request in the admin area](docs/images/admin.webp) |

<img src="docs/images/mobile.webp" alt="First screen on a phone" width="260">

The full version is an ASP.NET Core API with PostgreSQL and a React site. It starts with one command and opens at http://localhost:8091; the admin area is at `/admin`, login `staff`, password `boxwood-demo`:

```bash
docker compose up --build
```

The site on GitHub Pages is the same frontend without a server: `web/src/api/demo.ts` replaces the API and keeps the data in your browser, and the admin area opens with one button. The price formula exists in both C# and TypeScript, and both are checked against the same examples in `seed/price-cases.json`. The characters and scenes are built in Blender by the scripts in `tools`.

This is a demo: the company, address and phone numbers are made up, and nobody receives the requests.
