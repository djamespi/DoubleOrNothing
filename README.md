# DoubleOrNothing

A gambling survival game where you, are drowning in debt and your only way out is to gamble. Play casino-style minigames, betting your limited money on risky games for a change to pay off your debt. (2D game)

## Development setup

The game runs in a .NET 10 ASP.NET Core Blazor Web App. Blazor WebAssembly runs the C# game rules in the browser. Tailwind CSS v4 styles the host page, and the Canvas and Web Audio modules render the game.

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

The .NET build compiles Tailwind automatically. Run `npm run watch:css` in a second terminal while editing Tailwind classes. The source stylesheet is `Styles/tailwind.css`.

### Project structure

| Path | Responsibility |
| --- | --- |
| `Components/` | ASP.NET Core routes and the host layout |
| `Client/Components/` | Blazor WebAssembly canvas and its lifecycle |
| `Client/Domain/` | Run state, account and night progression, game catalog, random outcomes, and payout rules |
| `Client/Interop/` | Interface between the C# game session and the browser |
| `wwwroot/game/` | Canvas engine, procedural art and audio, input, and individual scenes |

See [DESIGN.md](DESIGN.md) for the design and rules recovered from the Figma Make game.

### Build and publish

```sh
dotnet build
dotnet publish -c Release
```

Both commands compile Tailwind after `npm ci`. The published app includes the generated CSS and runs without Node.js.
