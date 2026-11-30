# DoubleOrNothing

A gambling survival game where you, are drowning in debt and your only way out is to gamble. Play casino-style minigames, betting your limited money on risky games for a change to pay off your debt. (2D game)

## Development setup

The game uses C# and Razor components in a .NET 10 ASP.NET Core Blazor Web App. Blazor uses Interactive Server rendering, and Tailwind CSS v4 compiles the styles used in `Components/`.

### Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- [Node.js 24 LTS with npm](https://nodejs.org/download)

### Run locally

From the repository root, install the dependencies and start the app.

```sh
npm ci
dotnet watch --launch-profile http
```

Open [http://localhost:5131](http://localhost:5131). For local HTTPS, run `dotnet dev-certs https --trust` and start the app with `dotnet watch --launch-profile https` at port 7172.

The .NET build compiles Tailwind automatically. While using Blazor Hot Reload, run `npm run watch:css` in a second terminal to regenerate the stylesheet as you add Tailwind classes to Razor components. Tailwind's source stylesheet is `Styles/tailwind.css`.

### Build and publish

```sh
dotnet build
dotnet publish -c Release
```

Both commands compile Tailwind after `npm ci`. The published app includes the generated CSS and runs without Node.js.
